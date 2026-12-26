import { z } from 'zod'
import { domainOf, emailSchema, fullNameSchema } from '@/lib/account-schema'
import { clubIds, event } from '@/lib/site-config'

/** The exact wording leaders accept. French and Arabic show it with a translation. */
export const DECLARATION_TEXT =
  'Our team will play all of its matches and will not withdraw from the league for any reason. We understand that a team that withdraws from any match leaves the league and will not take part in further ESCC competitions, such as Olympole.'

/** Arabic keyboards can type ٠-٩; store one spelling. */
const latinDigits = (value: string) =>
  value.replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))

const studentIdSchema = z
  .string()
  // One spelling per ID, so abc-1 and ABC-1 are the same student.
  .transform((value) => latinDigits(value).trim().toUpperCase())
  .pipe(
    z
      .string()
      .min(3, 'studentId')
      .max(32, 'tooLong')
      .regex(/^[A-Z0-9-]+$/, 'studentIdFormat'),
  )

/** What the form holds while it is being filled in. Also the shape of a saved draft. */
export const teamDraftSchema = z.object({
  name: z.string().max(100),
  schoolId: z.string().max(64),
  leaderPhone: z.string().max(40),
  
  /** The first player is the leader. */
  players: z
    .array(
      z.object({
        fullName: z.string().max(200),
        email: z.string().max(255),
        studentId: z.string().max(64),
      }),
    )
    .min(1)
    .max(event.squad.max),
  /** Empty until the leader has actually chosen an order. */
  ranking: z.array(z.enum(clubIds)).max(clubIds.length),
  declaration: z.boolean(),
  achievements: z.string().trim().max(1000).optional().default(''),
})

export type TeamDraft = z.infer<typeof teamDraftSchema>

export interface SchoolOption {
  id: string
  name: string
  domains: string[]
}

export interface TeamRules {
  /** Schools this team may choose, and whose emails its players may use. */
  schools: SchoolOption[]
  /** When false, every player needs an email from the team's own school. */
  mixedSchools: boolean
  /** The team as it is saved now. It keeps its players if the rule above became stricter later. */
  saved?: Pick<TeamDraft, 'schoolId' | 'players'>
}

/** Checks a team against the full rules for submitting. Messages are codes, translated by the form. */
export function checkTeam(raw: unknown, rules: TeamRules) {
  const chosen = z.looseObject({ schoolId: z.string() }).safeParse(raw)
  return teamSchema(rules, chosen.success ? chosen.data.schoolId : '').safeParse(raw)
}

function teamSchema({ schools, mixedSchools, saved }: TeamRules, schoolId: string) {
  const domains = new Set(schools.flatMap((school) => school.domains))
  const schoolIds = new Set(schools.map((school) => school.id))
  // Without a valid choice of school there is nothing to compare with; the school field reports that itself.
  const ownDomains = mixedSchools ? undefined : schools.find((school) => school.id === schoolId)?.domains
  const keeps = new Set(saved?.schoolId === schoolId ? saved.players.map((player) => player.email.toLowerCase()) : [])

  return z.object({
    name: z
      .string()
      .transform((name) => name.trim().replace(/\s+/g, ' '))
      .pipe(z.string().min(2, 'teamName').max(40, 'teamNameLong')),
    schoolId: z.string().refine((id) => schoolIds.has(id), 'school'),
    leaderPhone: z
      .string()
      .transform((phone) => latinDigits(phone).trim())
      .pipe(z.string().regex(/^\+?[0-9][0-9\s-]{6,17}$/, 'phone')),
    players: z
      .array(
        z.object({
          fullName: fullNameSchema,
          email: emailSchema.superRefine((email, ctx) => {
            const domain = domainOf(email)
            if (!domains.has(domain)) ctx.addIssue({ code: 'custom', message: 'emailDomain' })
            else if (ownDomains && !ownDomains.includes(domain) && !keeps.has(email)) {
              ctx.addIssue({ code: 'custom', message: 'emailOtherSchool' })
            }
          }),
          studentId: studentIdSchema,
        }),
      )
      .min(event.squad.min, 'squadSize')
      .max(event.squad.max, 'squadSize')
      // Checked here, not on the whole form, so it is reported together with mistakes elsewhere.
      .superRefine((squad, ctx) => {
        for (const [field, code] of [
          ['studentId', 'studentIdTwice'],
          ['email', 'emailTwice'],
        ] as const) {
          const seen = new Set<string>()
          squad.forEach((player, index) => {
            if (seen.has(player[field])) ctx.addIssue({ code: 'custom', path: [index, field], message: code })
            seen.add(player[field])
          })
        }
      }),
    ranking: z
      .array(z.enum(clubIds))
      .refine((ranking) => new Set(ranking).size === clubIds.length && ranking.length === clubIds.length, 'ranking'),
    declaration: z.literal(true, { error: 'declaration' }),
  })
}

export type TeamInput = z.output<ReturnType<typeof teamSchema>>
