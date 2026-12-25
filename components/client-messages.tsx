import { NextIntlClientProvider } from 'next-intl'
import { getMessages } from 'next-intl/server'
import type { Messages } from '@/i18n/messages'

/** Sends only the named groups of texts to the browser, to keep pages light on slow connections. */
export async function ClientMessages({
  only,
  children,
}: {
  only: (keyof Messages)[]
  children: React.ReactNode
}) {
  const all = await getMessages()
  const messages = Object.fromEntries(only.map((group) => [group, all[group]]))
  return <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
}
