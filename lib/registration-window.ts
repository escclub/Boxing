export interface RegistrationWindow {
  registrationOpensAt: string | null
  registrationClosesAt: string | null
}

export type RegistrationState = 'unannounced' | 'upcoming' | 'open' | 'closed'

/** Closed until an admin sets an opening date. */
export function registrationState(
  { registrationOpensAt, registrationClosesAt }: RegistrationWindow,
  now: Date = new Date(),
): RegistrationState {
  if (registrationClosesAt && now >= new Date(registrationClosesAt)) return 'closed'
  if (!registrationOpensAt) return 'unannounced'
  return now < new Date(registrationOpensAt) ? 'upcoming' : 'open'
}
