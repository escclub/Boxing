/**
 * Central configuration for the ESCC Football League site.
 * Anything marked "not finalised" must be edited here, never in components.
 */

export const event = {
  /** Admins can change the name in the console; this is only the starting value. */
  title: 'Campus League',
  /** Official wording, shown the same in every language. */
  slogan: "It's more than a League, It's Campus!",
  /**
   * ISO date-time of the first match. Leave null until it is announced;
   * a live countdown only renders when this is set.
   */
  kickoffAt: null as string | null,
  squad: { min: 6, max: 10 },
  /** Placeholders - replace with the real ESCC contact details. */
  contactEmail: 'escc@ensia.edu.dz' as string | null,
  socials: [
    { label: 'Instagram', href: 'https://www.instagram.com/ensia.sport.culture.club/' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/ensia-sports-culture-club' },
  ],
} as const

/** Names, nicknames and cities are in the `clubs` messages, in each language. */
export const clubs = [
  {
    id: 'arsenal',
    color: '#EF0107',
    logo: '/clubs/arsenal.png',
    logoSize: [409, 480],
  },
  {
    id: 'chelsea',
    color: '#1B5FC4',
    logo: '/clubs/chelsea.png',
    logoSize: [480, 480],
  },
  {
    id: 'liverpool',
    color: '#C8102E',
    logo: '/clubs/liverpool.png',
    logoSize: [352, 480],
  },
  {
    id: 'man-city',
    color: '#6CABDD',
    logo: '/clubs/man-city.png',
    logoSize: [480, 480],
  },
  {
    id: 'man-united',
    color: '#DA291C',
    logo: '/clubs/man-united.png',
    logoSize: [474, 480],
  },
  {
    id: 'tottenham',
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

/** Titles and descriptions are in the `milestones` messages. */
export const milestoneIds = [
  'registration-opens',
  'registration-deadline',
  'review',
  'club-reveal',
  'fixture-draw',
  'kickoff',
  'competition',
  'trophy',
] as const

export interface Milestone {
  id: (typeof milestoneIds)[number]
  status: 'completed' | 'current' | 'upcoming'
  dateLabel?: string
}
