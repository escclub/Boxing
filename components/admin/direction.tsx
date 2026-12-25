'use client'

import { DirectionProvider } from '@base-ui/react/direction-provider'
import { useLocale } from 'next-intl'
import { directionOf } from '@/i18n/routing'

/** Tells menus and dropdowns to open and move the right way round in Arabic. */
export function Direction({ children }: { children: React.ReactNode }) {
  return <DirectionProvider direction={directionOf(useLocale())}>{children}</DirectionProvider>
}
