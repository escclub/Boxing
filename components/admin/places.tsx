import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'

const PLACES = 6

/** The league's six places, filled one by one as teams are accepted. */
export function Places({ accepted }: { accepted: number }) {
  const t = useTranslations('admin')
  return (
    <div>
      <p className="text-sm font-medium">{t('accepted', { count: accepted })}</p>
      <div aria-hidden="true" className="mt-2 flex gap-1">
        {Array.from({ length: PLACES }, (_, index) => (
          <span
            key={index}
            className={cn('h-2 w-8 rounded-full', index < accepted ? 'bg-emerald-400' : 'bg-foreground/12')}
          />
        ))}
      </div>
    </div>
  )
}
