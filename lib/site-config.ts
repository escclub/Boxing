/**
 * Central configuration for the ESCC Football League site.
 * Anything marked "not finalised" must be edited here, never in components.
 */

export const event = {
  /** Provisional working title - change here once the league is named. */
  title: 'The Boxing Day Six',
  titleIsProvisional: true,
  organiser: 'ESCC',
  organiserFull: 'ENSIA Sports & Culture Club',
  seasonLabel: 'January 2027',
  kickoffPeriodLabel: 'First week of January 2027',
  /**
   * ISO date-time of the first match. Leave null until it is announced;
   * a live countdown only renders when this is set.
   */
  kickoffAt: null as string | null,
  /** Not finalised. null = window dates not announced yet. */
  registration: {
    opensAt: null as string | null,
    closesAt: null as string | null,
  },
  squad: { min: 6, max: 10 },
  /** Placeholders - replace with the real ESCC contact details. */
  contactEmail: 'escc@ensia.edu.dz' as string | null,
  socials: [
    { label: 'Instagram', href: 'https://www.instagram.com/ensia.sport.culture.club/' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/ensia-sports-culture-club' },
  ],
} as const

export function isRegistrationOpen(now: Date = new Date()): boolean {
  const { opensAt, closesAt } = event.registration
  if (opensAt && now < new Date(opensAt)) return false
  if (closesAt && now > new Date(closesAt)) return false
  return true
}

/** Placeholder pool: technical schools plus the AI school. Not finalised. */
export const schools = [
  'AI School',
  'Technical School 1',
  'Technical School 2',
  'Technical School 3',
] as const

/** School-email domains accepted for the leader and every player. */
export const allowedEmailDomains = ['ensia.edu.dz'] as const

export const DECLARATION_TEXT =
  'Our team will play all of its matches and will not withdraw from the league for any reason. We understand that a team that withdraws from any match leaves the league and will not take part in further ESCC competitions, such as Olympole.'

export const clubs = [
  {
    id: 'arsenal',
    name: 'Arsenal',
    nickname: 'The Gunners',
    city: 'London',
    color: '#EF0107',
    logo: '/clubs/arsenal.png',
    logoSize: [409, 480],
  },
  {
    id: 'chelsea',
    name: 'Chelsea',
    nickname: 'The Blues',
    city: 'London',
    color: '#1B5FC4',
    logo: '/clubs/chelsea.png',
    logoSize: [480, 480],
  },
  {
    id: 'liverpool',
    name: 'Liverpool',
    nickname: 'The Reds',
    city: 'Liverpool',
    color: '#C8102E',
    logo: '/clubs/liverpool.png',
    logoSize: [352, 480],
  },
  {
    id: 'man-city',
    name: 'Manchester City',
    nickname: 'The Citizens',
    city: 'Manchester',
    color: '#6CABDD',
    logo: '/clubs/man-city.png',
    logoSize: [480, 480],
  },
  {
    id: 'man-united',
    name: 'Manchester United',
    nickname: 'The Red Devils',
    city: 'Manchester',
    color: '#DA291C',
    logo: '/clubs/man-united.png',
    logoSize: [474, 480],
  },
  {
    id: 'tottenham',
    name: 'Tottenham Hotspur',
    nickname: 'Spurs',
    city: 'London',
    color: '#5B7BD6',
    logo: '/clubs/tottenham.png',
    logoSize: [233, 480],
  },
] as const

/** Tottenham's crest is navy-only, so it is shown as its white version on the dark theme. */
export const crestClass = (id: string) => (id === 'tottenham' ? 'brightness-0 invert' : '')

export type Club = (typeof clubs)[number]
export type ClubId = Club['id']
export const clubIds = clubs.map((c) => c.id) as [ClubId, ...ClubId[]]

export type MilestoneStatus = 'completed' | 'current' | 'upcoming'

export interface Milestone {
  id: string
  title: string
  description: string
  /** Display label. Only the kick-off period is confirmed so far. */
  dateLabel?: string
  /** Set to 'completed' / 'current' as the competition progresses. */
  status: MilestoneStatus
}

export const milestones: Milestone[] = [
  {
    id: 'registration-opens',
    title: 'Registration opens',
    description: 'Submit your squad of 6 to 10 players.',
    status: 'upcoming',
  },
  {
    id: 'registration-deadline',
    title: 'Registration deadline',
    description: 'Applications close and squads lock.',
    status: 'upcoming',
  },
  {
    id: 'review',
    title: 'ESCC review and acceptance',
    description: 'ESCC accepts six teams.',
    status: 'upcoming',
  },
  {
    id: 'club-reveal',
    title: 'Club assignment and reveal',
    description: 'Each team gets its club.',
    status: 'upcoming',
  },
  {
    id: 'fixture-draw',
    title: 'Fixture draw',
    description: 'The fixtures are revealed.',
    status: 'upcoming',
  },
  {
    id: 'kickoff',
    title: 'Kick-off',
    description: 'The first matches are played.',
    dateLabel: event.kickoffPeriodLabel,
    status: 'upcoming',
  },
  {
    id: 'competition',
    title: 'Three weeks of competition',
    description: 'Six teams, three weeks.',
    status: 'upcoming',
  },
  {
    id: 'trophy',
    title: 'Trophy and closing',
    description: 'The champions lift the trophy.',
    status: 'upcoming',
  },
]

export const navLinks = [
  { label: 'Home', href: '/#top' },
  { label: 'Clubs', href: '/#clubs' },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Road to kick-off', href: '/#road' },
] as const

export const involvedSteps = [
  {
    title: 'Build your squad',
    text: 'Register 6 to 10 players.',
  },
  {
    title: 'Rank your clubs',
    text: 'Order all six by preference.',
  },
  {
    title: 'Get ready for kick-off',
    text: 'ESCC confirms teams and clubs.',
  },
] as const
