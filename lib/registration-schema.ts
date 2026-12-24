import { z } from 'zod'
import { allowedEmailDomains, clubIds, event } from '@/lib/site-config'

export const DECLARATION_TEXT =
  'Our team will play all of its matches and will not withdraw from the league for any reason. We understand that a team that withdraws from any match leaves the league and will not take part in further ESCC competitions, such as Olympole.'

const domainOf = (email: string) => email.split('@')[1]?.toLowerCase() ?? ''
const isAllowedDomain = (email: string) =>
  (allowedEmailDomains as readonly string[]).includes(domainOf(email))

export const schoolEmail = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address.'))
  .refine(isAllowedDomain, {
    message: `Use your school email (${allowedEmailDomains.map((d) => `@${d}`).join(', ')}).`,
  })

const studentIdSchema = z
  .string()
  .trim()
  .min(3, 'Enter the student ID.')
  .max(32)
  .regex(/^[A-Za-z0-9-]+$/, 'Use letters, numbers and dashes only.')
  // One spelling per ID, so abc-1 and ABC-1 are the same student.
  .toUpperCase()

const ensiaPlayerSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter the full name.').max(100),
  category: z.literal('ensia'),
  ensiaEmail: schoolEmail,
  studentId: studentIdSchema,
})

const externalPlayerSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter the full name.').max(100),
  category: z.literal('external'),
  institutionName: z.string().trim().min(2, 'Enter the university or school name.').max(150),
  studentId: studentIdSchema,
})

export const playerSchema = z.discriminatedUnion('category', [ensiaPlayerSchema, externalPlayerSchema])

export const registrationSchema = z
  .object({
    leader: z.object({
      fullName: z.string().trim().min(2, 'Enter your full name.').max(100),
      category: z.enum(['ensia', 'external']),
      ensiaEmail: z.string().trim().toLowerCase().optional(),
      institutionName: z.string().trim().optional(),
    }),
    team: z.object({
      name: z
        .string()
        .transform((name) => name.trim().replace(/\s+/g, ' '))
        .pipe(z.string().min(2, 'Enter a team name.').max(40, 'Use 40 characters or fewer.')),
      leaderPhone: z
        .string()
        .trim()
        .regex(/^\+?[0-9][0-9\s-]{6,17}$/, 'Enter a valid phone number.'),
    }),
    players: z
      .array(playerSchema)
      .min(event.squad.min, `A squad needs at least ${event.squad.min} players.`)
      .max(event.squad.max, `A squad can have at most ${event.squad.max} players.`),
    ranking: z.array(z.enum(clubIds)).length(clubIds.length, 'Rank all six clubs.'),
    declaration: z.literal(true, { error: 'You must accept the declaration to submit.' }),
  })
  .superRefine((value, ctx) => {
    const seenIds = new Map<string, number>()
    const seenEmails = new Map<string, number>()

    value.players.forEach((player, index) => {
      const studentId = player.studentId.toLowerCase()
      if (seenIds.has(studentId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['players', index, 'studentId'],
          message: 'This student ID is already in the squad.',
        })
      }
      seenIds.set(studentId, index)

      if (player.category === 'ensia') {
        const email = player.ensiaEmail.toLowerCase()
        if (seenEmails.has(email)) {
          ctx.addIssue({
            code: 'custom',
            path: ['players', index, 'ensiaEmail'],
            message: 'This ENSIA email is already in the squad.',
          })
        }
        seenEmails.set(email, index)
      }
    })

    if (value.leader.category === 'ensia') {
      if (!value.leader.ensiaEmail || !schoolEmail.safeParse(value.leader.ensiaEmail).success) {
        ctx.addIssue({
          code: 'custom',
          path: ['leader', 'ensiaEmail'],
          message: 'Enter a valid ENSIA school email.',
        })
      }
    } else if (!value.leader.institutionName || value.leader.institutionName.length < 2) {
      ctx.addIssue({
        code: 'custom',
        path: ['leader', 'institutionName'],
        message: 'Enter the university or school name.',
      })
    }

    const leaderPlayer = value.players[0]
    if (leaderPlayer) {
      if (leaderPlayer.fullName.toLowerCase() !== value.leader.fullName.toLowerCase()) {
        ctx.addIssue({ code: 'custom', path: ['players', 0, 'fullName'], message: 'The leader must be the first player.' })
      }
      if (leaderPlayer.category !== value.leader.category) {
        ctx.addIssue({ code: 'custom', path: ['players', 0, 'category'], message: 'The first player must use the leader category.' })
      }
      if (
        leaderPlayer.category === 'ensia' &&
        value.leader.category === 'ensia' &&
        leaderPlayer.ensiaEmail.toLowerCase() !== value.leader.ensiaEmail?.toLowerCase()
      ) {
        ctx.addIssue({ code: 'custom', path: ['players', 0, 'ensiaEmail'], message: 'The leader email must match the first player.' })
      }
      if (
        leaderPlayer.category === 'external' &&
        value.leader.category === 'external' &&
        leaderPlayer.institutionName.toLowerCase() !== value.leader.institutionName?.toLowerCase()
      ) {
        ctx.addIssue({ code: 'custom', path: ['players', 0, 'institutionName'], message: 'The leader institution must match the first player.' })
      }
    }

    if (new Set(value.ranking).size !== value.ranking.length) {
      ctx.addIssue({ code: 'custom', path: ['ranking'], message: 'Every club must have a unique rank.' })
    }
  })

export type RegistrationInput = z.input<typeof registrationSchema>

export function issuesToErrors(issues: readonly z.core.$ZodIssue[]): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const issue of issues) {
    const key = issue.path.join('.')
    if (!(key in errors)) errors[key] = issue.message
  }
  return errors
}
