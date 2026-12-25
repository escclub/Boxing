import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { Cairo, Inter, Oswald } from 'next/font/google'
import { ClientMessages } from '@/components/client-messages'
import { MotionProvider } from '@/components/site/motion-provider'
import { SiteHeader } from '@/components/site/site-header'
import { directionOf } from '@/i18n/routing'
import { getCurrentUser } from '@/lib/session'
import { getSettings } from '@/lib/settings'
import { event } from '@/lib/site-config'
import '../globals.css'

const display = Oswald({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-oswald',
})
const sans = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})
// Only downloaded by pages that contain Arabic letters.
const arabic = Cairo({
  subsets: ['arabic'],
  variable: '--font-arabic',
  preload: false,
})

export async function generateMetadata(): Promise<Metadata> {
  const [t, { leagueName }] = await Promise.all([getTranslations('meta'), getSettings()])
  return {
    title: { default: t('home', { league: leagueName }), template: `%s | ${leagueName}` },
    description: `${event.slogan} ${t('description')}`,
  }
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#040A18',
  width: 'device-width',
  initialScale: 1,
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, user, { leagueName }] = await Promise.all([getLocale(), getCurrentUser(), getSettings()])
  return (
    <html
      lang={locale}
      dir={directionOf(locale)}
      className={`${display.variable} ${sans.variable} ${arabic.variable} bg-background`}
    >
      <body>
        <ClientMessages only={['header', 'common', 'errors']}>
          <MotionProvider>
            <SiteHeader leagueName={leagueName} user={user && { isAdmin: user.role === 'admin' }} />
            {children}
          </MotionProvider>
        </ClientMessages>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
