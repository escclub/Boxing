import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Barlow_Condensed, DM_Sans } from 'next/font/google'
import { MotionProvider } from '@/components/site/motion-provider'
import { SiteHeader } from '@/components/site/site-header'
import { event } from '@/lib/site-config'
import './globals.css'

const display = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-barlow-condensed',
})
const sans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
})

export const metadata: Metadata = {
  title: `${event.title} | ESCC Football League ${event.seasonLabel}`,
  description:
    'Six student teams. Six iconic clubs. Three weeks and one trophy. The ENSIA Sports & Culture Club football league kicks off in January 2027.',
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#07150F',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} bg-background`}>
      <body>
        <MotionProvider>
          <SiteHeader />
          {children}
        </MotionProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
