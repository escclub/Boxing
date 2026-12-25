import ar from '@/messages/ar.json'
import en from '@/messages/en.json'
import fr from '@/messages/fr.json'
import type { Locale } from './routing'

export type Messages = typeof en

export const messagesByLocale: Record<Locale, Messages> = { en, fr, ar }
