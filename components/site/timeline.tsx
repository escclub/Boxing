'use client'

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'motion/react'
import { Check } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { KickoffCountdown } from '@/components/site/kickoff-countdown'
import { directionOf } from '@/i18n/routing'
import { event, milestoneIds, type Milestone } from '@/lib/site-config'
import { cn } from '@/lib/utils'

const N = milestoneIds.length
/** Width reserved for each milestone on the desktop track, in rem. */
const CELL_REM = 15

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

function StatusTag({ status }: { status: Milestone['status'] }) {
  const t = useTranslations('home')
  if (status === 'upcoming') return null
  return (
    <span
      className={cn(
        'mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider',
        status === 'completed' ? 'bg-accent text-accent-foreground' : 'bg-primary text-primary-foreground',
      )}
    >
      {status === 'completed' ? t('completed') : t('inProgress')}
    </span>
  )
}

function Marker({ status, reached, active }: { status: Milestone['status']; reached: boolean; active: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full border-2 bg-background transition-all duration-500',
        status === 'completed' && 'border-foreground bg-foreground text-accent-foreground',
        status === 'current' && 'border-primary bg-primary',
        status === 'upcoming' && (reached ? 'border-accent' : 'border-foreground/25'),
        active && 'scale-125',
      )}
    >
      {status === 'completed' ? (
        <Check className="size-4" />
      ) : (
        <span
          className={cn(
            'size-2.5 rounded-full transition-colors duration-500',
            reached || status === 'current' ? 'bg-foreground' : 'bg-foreground/25',
          )}
        />
      )}
    </span>
  )
}

function DesktopTimeline({
  milestones,
  progress,
}: {
  milestones: Milestone[]
  progress: ReturnType<typeof useScroll>['scrollYProgress']
}) {
  const t = useTranslations()
  // The track runs right to left in Arabic, so it slides the other way.
  const direction = directionOf(useLocale()) === 'rtl' ? 1 : -1
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const maxShift = useMotionValue(0)
  const [active, setActive] = useState(0)

  useEffect(() => {
    const viewport = viewportRef.current
    const track = trackRef.current
    if (!viewport || !track) return
    const measure = () => maxShift.set(Math.max(0, track.scrollWidth - viewport.clientWidth))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(viewport)
    ro.observe(track)
    return () => ro.disconnect()
  }, [maxShift])

  useMotionValueEvent(progress, 'change', (v) => setActive(Math.round(clamp01(v) * (N - 1))))

  const x = useTransform([progress, maxShift], ([p, s]: number[]) => direction * s * clamp01(p))
  const fillWidth = useTransform(progress, (p) => `${((clamp01(p) * (N - 1)) / N) * 100}%`)
  const markerLeft = useTransform(progress, (p) => `${((0.5 + clamp01(p) * (N - 1)) / N) * 100}%`)

  const current = milestones[active]

  return (
    <div className="flex flex-1 flex-col justify-end gap-8">
      <div
        ref={viewportRef}
        className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_3%,#000_97%,transparent)]"
        data-hit
      >
        <motion.div ref={trackRef} style={{ x, minWidth: `${N * CELL_REM}rem` }} className="relative w-full py-4">
          <div
            aria-hidden="true"
            className="absolute top-[34px] h-0.5 rounded-full bg-foreground/15"
            style={{ insetInline: `${50 / N}%` }}
          />
          <motion.div
            aria-hidden="true"
            className="absolute top-[34px] h-0.5 rounded-full bg-gradient-to-r from-accent to-primary rtl:bg-gradient-to-l"
            style={{ insetInlineStart: `${50 / N}%`, width: fillWidth }}
          />
          <motion.div
            aria-hidden="true"
            className="absolute top-[34px] z-20 size-5 -translate-x-1/2 -translate-y-[9px] rtl:translate-x-1/2 rounded-full bg-primary shadow-[0_0_0_6px_rgb(242_155_193/0.25)]"
            style={{ insetInlineStart: markerLeft }}
          />

          <ol className="relative flex">
            {milestones.map((m, i) => {
              const reached = i <= active
              return (
                <li
                  key={m.id}
                  aria-current={i === active ? 'step' : undefined}
                  className="flex flex-1 flex-col items-center px-3 text-center"
                >
                  <Marker status={m.status} reached={reached} active={i === active} />
                  <h3
                    className={cn(
                      'mt-4 font-display text-2xl font-bold uppercase leading-none tracking-wide transition-opacity duration-500',
                      reached ? 'opacity-100' : 'opacity-50',
                    )}
                  >
                    {t(`milestones.${m.id}.title`)}
                  </h3>
                  <p
                    className={cn(
                      'mt-2 text-sm text-muted-foreground transition-opacity duration-500',
                      reached ? 'opacity-100' : 'opacity-60',
                    )}
                  >
                    {m.dateLabel}
                  </p>
                  <StatusTag status={m.status} />
                </li>
              )
            })}
          </ol>
        </motion.div>
      </div>

      <div className="min-h-32 max-w-xl" aria-hidden="true">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35 }}
          >
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">
              {t('home.stage', { current: active + 1, total: N })}
            </p>
            <p className="mt-2 text-lg leading-relaxed text-foreground/90">{t(`milestones.${current.id}.text`)}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

function MobileTimeline({ milestones }: { milestones: Milestone[] }) {
  const t = useTranslations('milestones')
  const listRef = useRef<HTMLOListElement>(null)
  const { scrollYProgress } = useScroll({ target: listRef, offset: ['start 65%', 'end 55%'] })
  const fill = useTransform(scrollYProgress, (p) => clamp01(p))

  return (
    <ol ref={listRef} className="relative mt-8 flex flex-col gap-8 pe-14">
      <span aria-hidden="true" className="absolute bottom-4 start-[17px] top-4 w-0.5 bg-foreground/15" />
      <motion.span
        aria-hidden="true"
        className="absolute bottom-4 start-[17px] top-4 w-0.5 origin-top bg-gradient-to-b from-accent to-primary"
        style={{ scaleY: fill }}
      />
      {milestones.map((m) => (
        <motion.li
          key={m.id}
          className="relative flex gap-4"
          initial={{ opacity: 0.4 }}
          whileInView={{ opacity: 1 }}
          viewport={{ margin: '-35% 0px -35% 0px' }}
          transition={{ duration: 0.4 }}
        >
          <Marker status={m.status} reached active={false} />
          <div>
            <h3 className="font-display text-xl font-bold uppercase leading-none tracking-wide">{t(`${m.id}.title`)}</h3>
            <p className="mt-1 text-sm font-semibold text-accent">{m.dateLabel}</p>
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">{t(`${m.id}.text`)}</p>
            <StatusTag status={m.status} />
          </div>
        </motion.li>
      ))}
    </ol>
  )
}

export function Timeline({ milestones }: { milestones: Milestone[] }) {
  const t = useTranslations('home')
  const sectionRef = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] })

  return (
    <section
      ref={sectionRef}
      id="road"
      data-ball-section="road"
      aria-labelledby="road-title"
      className="relative px-5 py-24 lg:h-[320vh] lg:px-8 lg:py-0"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col lg:sticky lg:top-0 lg:h-svh lg:pb-10 lg:pt-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2
            id="road-title"
            className="scroll-shadow font-display text-[clamp(2.6rem,5.5vw,4.6rem)] font-extrabold uppercase leading-[0.92] text-balance"
          >
            {t('roadTitle')} <span className="text-primary">{t('roadTitleAccent')}</span>
          </h2>
          {event.kickoffAt && <KickoffCountdown target={event.kickoffAt} />}
        </div>

        <div className="hidden flex-1 flex-col lg:flex">
          <DesktopTimeline milestones={milestones} progress={scrollYProgress} />
        </div>
        <div className="lg:hidden">
          <MobileTimeline milestones={milestones} />
        </div>
      </div>
    </section>
  )
}
