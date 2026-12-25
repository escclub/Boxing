import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'

const PHRASES = ['marqueeTeams', 'marqueeClubs', 'marqueeWeeks', 'marqueeTrophy'] as const

function Row({ reverse, outline }: { reverse?: boolean; outline?: boolean }) {
  const t = useTranslations('home')
  // The list is rendered twice so the -50% loop is seamless.
  const items = [...PHRASES, ...PHRASES]
  return (
    <div className="overflow-hidden">
      <div className={cn('marquee-track', reverse && 'marquee-reverse')}>
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center">
            {items.map((text, i) => (
              <li
                key={`${text}-${i}`}
                className={cn(
                  'flex items-center gap-6 pe-6 font-display font-extrabold uppercase leading-none',
                  outline
                    ? 'text-outline text-[clamp(3rem,8vw,6.5rem)]'
                    : 'text-[clamp(1.5rem,3.4vw,2.75rem)] text-accent',
                )}
              >
                <span>{t(text)}</span>
                <span aria-hidden="true" className="size-3 shrink-0 rounded-full bg-primary" />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  )
}

/** Decorative scrolling ticker. Stops moving when reduced motion is requested. */
export function Marquee() {
  return (
    <div className="flex flex-col gap-3 py-2" role="presentation">
      <Row outline />
      <Row reverse />
    </div>
  )
}
