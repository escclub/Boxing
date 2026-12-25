# Implementation plan

Branch: `feature/league-platform`. Written 24 December 2026.

This plan follows the Development Specification and the League Handbook (both dated 30 November 2026). Where they leave something open, the plan uses a default, listed in [Decisions](#decisions). "Admin" here is the spec's word for a league manager.

## Status

Steps 0 and 1 are built and tested on a local database. They are not live yet. Steps 2 to 5 are not started.

**Before registration can open**

1. Apply migrations `0004` and `0005` to the production database, before the new code is deployed. The new code does not work on the old tables.
2. Choose an email provider and set `SMTP_URL` and `EMAIL_FROM` on the host. Without them nobody can verify an account.
3. Set `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` on the host. `.env.example` explains each value.
4. Sign up on the live site, verify the email, then run `npm run make-admin -- your@email` with the production `DATABASE_URL`. This makes the first admin.
5. In Admin, add the schools with their email domains, then set the registration dates. Registration stays closed until then.
6. Have a native speaker read the French and Arabic texts, in `messages/fr.json` and `messages/ar.json`. Start with the declaration, because teams are bound by it.

**Working on the site**

| Command | What it does |
|---|---|
| `npm run db:dev` | Starts a private database on your computer and prints the two lines for `.env.local` |
| `npm run dev` | Starts the site. Emails are saved as files in `.private/outbox` |
| `npm test` | Runs all tests on throwaway local databases, never on production |
| `npm run typecheck` | Checks the types |

**Details the plan below left open**

- An admin switch in the settings decides whether a squad may mix players from several accepted schools. It starts on, because the spec does not forbid mixing. When it is off, every player needs an email from the team's school; teams that are already registered keep their players, and an admin can still mix schools. Admins see which players come from another school.
- A leader's name and email come from their account and cannot be edited in the form. An admin can correct them.
- The club ranking counts only after the leader moves a club or confirms the order shown, so nobody submits the default order by accident.
- The declaration keeps its exact English wording in every language, with a translation underneath.

## Where we started

| Spec phase | On 24 December, before step 0 |
|---|---|
| 1. Accounts, registration, admin table, exports | Registration form only. No accounts, no admin screens |
| 2. Acceptance, club assignment, fixtures, hub | Tables for club assignment. No algorithm, no screens |
| 3. Annotator console, standings, statistics | Not started |
| 4. Prediction Challenge | Not started |
| 5. Statistics dashboard, polish | Not started |

Matches start in the first week of January, so the order below puts what each date needs first.

## Order of work

| Step | What it delivers | Must be live before | Rough build time (Claude) |
|---|---|---|---|
| 0 | Foundations: database for development, tests, three languages | Step 1 | under 1 hour |
| 1 | Accounts, registration, admin table, exports | Registration opens | about 1 hour |
| 2 | Acceptance, club assignment, fixtures, public hub | Club reveal and draw | about 1 hour |
| 3 | Annotator console, standings, team statistics | First match | about 1 hour |
| 4a | Prediction Challenge, Round 1 (fixed scoring) | First match, if possible | under 1 hour |
| 4b | Points allocation, probability engine, leaderboards | Round 2 | about 1 hour |
| 5 | Statistics dashboard, polish, load test | During the season | about 1 hour |

Build time is not what sets the calendar. Your reviews, ESCC's decisions, and setting up email and hosting are.

Splitting step 4 is deliberate. Round 1 uses fixed scoring and needs no probability engine, so the game can start on time even if 4b is not finished.

If time runs short, cut from the bottom. Steps 1 to 3 are the league; steps 4 and 5 are not needed to play a match.

## Rules that apply everywhere

1. **No player statistics.** Players are stored as registered names only. Goals and cards belong to teams.
2. **No team logos.** The assigned club's logo and colours represent the team. They appear in every table, chart and leaderboard where a team is shown. A neutral placeholder is used until clubs are published.
3. **No money and no prizes** linked to the prediction game.
4. **Allowed words only:** Prediction Allocation, Difficulty Multiplier, Potential Score, Challenge Balance. An automated test fails if a forbidden word appears in any of the three languages. The required notice is the only exception.
5. **Notice on every prediction page:** "For fun and strategy only. ESC does not encourage betting. Points have no value and can never be lost."
6. **Phone first,** fast on weak connections, in English, French and Arabic (right to left).
7. **Student IDs, emails and phone numbers are visible to admins only.** A leader sees the details of their own team. Public pages read from separate queries that never load these fields, and a test checks this.
8. **Every admin change is logged:** who, what, when, before and after, and the reason where one is required.
9. **Names are settings.** The league and game names can change without touching pages.
10. **Times are shown in Africa/Algiers.** The server enforces every deadline.

## Step 0: Foundations (done)

- A separate development database, so nobody tests on production. Add `.env.example`.
- Automated tests: Vitest for the calculations, Playwright for the main user journeys.
- Languages: `next-intl`, with English at the current addresses and `/fr` and `/ar` beside it. Add an Arabic font, because Oswald and Inter have no Arabic letters. Translate the existing pages.
- `settings` and `audit_log` tables, used by everything after this.
- Move the registration dates and league name from code into `settings`, so admins can change them without a redeploy.
- Clean-up: one lockfile instead of two that disagree, type errors fail the build again, delete the leftover `index.html` and placeholder images.

**Done when:** tests run with one command and the current site works in all three languages.

## Step 1: Accounts and registration (done)

**Accounts**
- Sign up with full name, display name (used on leaderboards), school email and password. The email is verified by link.
- Passwords are stored hashed. Password reset. Limits on sign-in and sign-up attempts.
- Roles: participant, annotator, admin. A team leader is a participant who owns a team. Only an admin can grant annotator or admin. The first admin is created by a command.

**Team registration** (extends the current form)
- The leader needs a verified account and can own one team.
- Add the team's school. Every player gives full name, school email and student ID, as the spec says. This replaces the current "ENSIA / another school" split and the student card upload (see decision 1).
- Save as draft, submit, then edit until the deadline. After that only an admin can change the squad.
- Confirmation email on submit. "My team" page with the status, and later the team's club and fixtures.
- Keep the existing checks: 6 to 10 players, unique IDs and emails, full club ranking, declaration, open window.

**Admin console**
- Sign-in protected area, usable on a phone.
- Registrations table with search and filters by status and school that apply while typing. Open a team to see its players, ranking and phone number.
- Exports in one click, following the filters on screen: every detail of every player and team as CSV, the same table for Excel, and a plain list of emails. Arabic names open correctly, and text that a spreadsheet could run as a formula is neutralised.
- Edit or remove players, edit any team field, change the registration window.
- Users and roles. Audit log.

**Done when:** a leader can sign up, verify, save a draft, submit and edit; an admin can find, edit and export that team; a visitor or another leader cannot reach any of it.

## Step 2: Acceptance, clubs, fixtures, hub

**Acceptance**
- Accept, waitlist or reject, with an "accepted 4 of 6" counter. A seventh acceptance is refused.
- Optional school check for the allocation model (one team per school, two for the AI school).

**Club assignment**
- There are only 720 ways to give six clubs to six teams, so the tool checks all of them. This always finds the best result, all ties and the next two alternatives, and is easier to test than the Hungarian algorithm the spec gives as an example.
- Order: lowest total rank, then the best worst rank, then the most first choices.
- Each option shows its summary, for example "4 teams got choice 1, 1 got choice 2, 1 got choice 3".
- The admin can drag a club to another team and the summary updates live. Then lock, then publish. Nothing is public before publishing.
- With fewer than six accepted teams the tool is disabled and says why.
- Tests from the spec: everyone wants the same club, no conflicts, full conflict, a cycle of swaps.

**Fixtures**
- Random draw, or letters A to F entered by hand after a public draw. Both use the handbook's five matchdays, which were checked: 15 matches, every pair once.
- Edit date, time, residence and matchday for any match. Changes appear on the site at once.

**Public hub**
- Home: next match, short table, latest results, announcements.
- Teams: name, club logo and colours, school, roster by name only.
- Fixtures by matchday and by team, with date, time, residence and status. Results by matchday. Match page.
- Announcements written by admins.

**Done when:** an admin can go from submitted teams to published clubs and fixtures without touching the database, and the four assignment tests pass.

## Step 3: Match day

**Annotator console** (built for one hand on a phone)
- Today's matches. One annotator holds a match at a time; an admin can take it over.
- Start, half time, second half, full time.
- Tap a team to record a goal, yellow card or red card. The minute is optional.
- Undo the last event, with confirmation. Finalize after a summary, which locks the match.
- If the connection drops, events wait on the phone and are sent when it returns. Each event has its own ID, so nothing is counted twice. The page must already be open.
- Finalizing is logged. After it, only an admin can correct the match, with a reason.
- Forfeit (3-0), postponed and cancelled are admin actions.

**Standings and statistics**
- One tested function computes the table from final matches only: points, goal difference, goals for, head-to-head, fair play, then a draw recorded by the admin.
- Table shows played, won, drawn, lost, goals for and against, difference, points and the last five results.
- Team statistics: goals scored and conceded, wins, yellow and red cards, fair play table, best attack, best defence, most disciplined.
- Match page with score, status and a team-level timeline. No scorers.

**Live scores**
- Open pages ask for updates about every 10 seconds, from a cached answer that is refreshed when an annotator taps. This is simple, needs no extra service and barely touches the database.

**Done when:** a full practice match, including a lost connection and a correction, gives the right table. Do this before the first real match, not at the end of the season.

## Step 4: Prediction Challenge

Built behind a switch that stays off until the rules have been reviewed by a qualified scholar, as the handbook requires.

**4a. Round 1**
- Each verified account predicts the outcome and the score of each match.
- Points = 3 if the outcome is right + 5 × A + a participation score. A = e^(−0.4·d), where d is the distance between predicted and actual score.
- Predictions close 30 minutes before kick-off (30 or 60, with a per-match override). An admin can close early, reopen or move the time, with a reason. Existing predictions stay valid.

**4b. Rounds 2 to 5**
- Players spread their Challenge Balance over the round's three matches. Zero skips a match. One Captain's Armband per round.
- The Potential Score is shown before submitting.
- Formulas exactly as in spec section 09, with every number stored as a setting. The spec's own examples (144.3 and 36.2 points, and both reference tables) become automated tests.
- Probability engine from spec section 10: Elo, cautious attack and defence estimates, expected goals, Poisson scorelines with the Dixon-Coles correction. All teams start equal. Only our own results are used, and cards are not.
- Probabilities are frozen when the prediction window opens. The database refuses later changes, including from admins.
- What other players chose stays hidden until predictions close. The crowd bonus applies only from 8 predictions.
- Points go into a ledger that only accepts new, non-negative entries.
- Late joiners start at the next complete round with fixed scoring and appear in Late Entrants.

**Leaderboards:** Overall, Late Entrants, Round, Weekly, Match, Accuracy (at least 5 predictions), Exact score, Biggest haul. Top 10 plus your own rank, filter by round, shared ranks for ties. Weeks follow the handbook: rounds 1-2, 3-4, then 5. The main championship is for players who joined before Round 1.

**Your statistics:** point growth, outcome and scoreline accuracy, exact-score rate, underdog and draw accuracy, minority success, best round, consistency.

**Done when:** the spec's examples pass as tests, settling a match twice changes nothing, and a late prediction is refused by the server.

## Step 5: Dashboard and polish

- The seven questions in spec section 11: spread of balances, players above a threshold, points by round, points by match, how the crowd did, how close the scores were, who took part.
- Public view shows totals only. Admin view adds date filters, CSV export and unusual-activity flags.
- Load test at 300 users, accessibility check, Arabic and French reviewed by native speakers.
- Lighter landing page: it downloads about 1.5 MB today.
- Suggested: a rules page with the handbook's match rules and conduct.
- Delete or anonymise personal data after the season.

## What admins can control

You asked for a dashboard with complete control. Admins can edit everything below, and every change is logged.

| Area | Controls |
|---|---|
| Registration | Window, any team or player, status, exports |
| Clubs | Suggestion, manual changes, lock, publish, unlock |
| Fixtures and matches | Draw, dates, places, events, scores, forfeits, corrections, annotator |
| People | Accounts, roles, blocking an account |
| Prediction game | On or off, rounds, closing times, all scoring numbers for rounds not yet open, armband value, void a match |
| Content | League name, announcements, schools and email domains |

The spec sets two limits that apply to admins too:
- frozen probabilities cannot be edited;
- points already earned cannot be taken away.

## Technical choices

| Topic | Choice | Why |
|---|---|---|
| App | Next.js 16, Drizzle and Neon, as now | Already in place |
| Accounts | Better Auth inside our app | School-email check, emails in three languages, works with a local test database. Neon's managed version is the alternative, but customising emails there needs extra webhooks |
| Email | Any SMTP provider, set by configuration | Needs a sending domain. Resend's free plan stops at 100 emails a day, too few for opening day |
| Live scores | Cached requests every 10 seconds | No beta service on match day |
| Backups | Daily database export to private storage | On Neon's free plan, history is 6 hours and scheduled backups are not included |
| Files | None, if decision 1 is accepted | Neon file storage does not exist in our database's region (London) |

**New tables:** users, sessions and verification (from Better Auth), schools, settings, audit log, announcements, matches, match events, rounds, probabilities, predictions with their allocation, points ledger.

**Changed tables:** teams (owner, school, draw letter), players (email for everyone, leader flag), club assignment (approved by a user, published date). The unused `managers` table goes away; it is empty in production.

## Decisions

Work continues with the default unless you say otherwise.

**Needed for step 1**

| # | Question | Default |
|---|---|---|
| 1 | Do all players have a school email? The current form also accepts students without one, using a student card. The spec does not | Follow the spec: school email for everyone, no card upload. If cards are needed, move the database to Frankfurt now while it is empty, or use another storage provider |
| 2 | Which schools, and what are their email domains? | Only ENSIA (`ensia.edu.dz`) works until you send the list |
| 3 | When does registration open and close? | Closed until an admin sets the dates |
| 4 | Which email provider and sending address? | None. **Accounts cannot go live without this** |
| 5 | Where will the site be hosted, and on what domain? | Vercel is assumed |

**Needed for steps 2 and 3**

| # | Question | Default |
|---|---|---|
| 6 | One team per school (option A) or best six (option B)? | Option A, shown as a warning and never forced |
| 7 | Venues and schedule | Set per match by the admin |
| 8 | Fair play points | Yellow 1, red 3 |
| 9 | What happens to matches of a team that withdraws? | Remaining matches become 3-0 forfeits, played ones stand |
| 10 | Official club logos and colours | The files already in the project |

**Needed for step 4**

| # | Question | Default |
|---|---|---|
| 11 | Has a scholar reviewed the rules? | The game stays switched off |
| 12 | When are points awarded? The spec says when the annotator finalizes. The handbook says the admin confirms the result | The table updates when the match is finalized. Points are awarded when the admin confirms |
| 13 | If a result is corrected after points are awarded? | Players who gain get the difference. Nobody loses points |
| 14 | Participation score and armband value | 1 point and ×1.5 |
| 15 | Must the whole balance be used? Catch-up points for late joiners? | No, and none |
| 16 | A player who joined before Round 1 but did not play it | Treated as a Late Entrant |
| 17 | Cancelled or forfeited match | Predictions are void and no points are added |

**Two effects of the draft scoring to show ESCC**
- **Leaders run away.** In a quick simulation of 200 players choosing at random, the top balance after Round 5 was about 13 times the median (2,049 against 153). It also means the Round leaderboard does not start "level", because bigger balances earn more.
- **Home advantage would always help letter A.** In the handbook's fixtures, A is listed first in all five matches. The default sets home advantage to zero, since venues are shared.

## Not included

- Anything in the 1xbet style: odds, bet slips, extra markets such as cards or total goals, or losing points. The spec rules out imitating betting sites, and only defines outcome and score predictions.
- Player statistics, a final match, payments.

## Main risks

| Risk | What we do about it |
|---|---|
| Little time before the first match | Steps in date order; step 4 can start after the league does |
| Emails not arriving on opening day | Test with real school inboxes first; admins can verify an account by hand |
| Bad signal beside the pitch | Offline queue, a practice match, and an admin can enter the result later |
| A wrong result settles predictions | Admin confirmation before points are awarded |
| Fake or borrowed identities | Verified leaders. Suggested: email each player when they are added to a team |
