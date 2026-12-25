import type { Messages } from '@/i18n/messages'
import type { routing } from '@/i18n/routing'

// Lets TypeScript reject a missing or misspelled translation key.
declare module 'next-intl' {
  interface AppConfig {
    Locale: (typeof routing.locales)[number]
    Messages: Messages
  }
}
