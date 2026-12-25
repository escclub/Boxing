'use client'

import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BallSlot } from '@/components/ball/ball-slot'
import { directionOf } from '@/i18n/routing'
import { clubs, crestClass } from '@/lib/site-config'
import { cn } from '@/lib/utils'

const AUTOPLAY_MS = 5600
const EASE = [0.22, 1, 0.36, 1] as const

export function BigSix() {
  const t = useTranslations()
  // Arabic reads right to left, so "next" is on the left.
  const forward = directionOf(useLocale()) === 'rtl' ? -1 : 1
  const reduceMotion = useReducedMotion()
  const stageRef = useRef<HTMLDivElement>(null)
  // A small share is enough: on short phone screens the stage is never half visible.
  const inView = useInView(stageRef, { amount: 0.15 })
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [playing, setPlaying] = useState(false)

  const club = clubs[index]
  const running = playing && inView

  useEffect(() => {
    setPlaying(!reduceMotion)
  }, [reduceMotion])

  const go = useCallback((delta: number) => {
    setDirection(delta)
    setIndex((i) => (i + delta + clubs.length) % clubs.length)
  }, [])

  const select = (next: number) => {
    setDirection(next >= index ? 1 : -1)
    setIndex(next)
  }

  useEffect(() => {
    if (!running) return
    const id = setTimeout(() => go(1), AUTOPLAY_MS)
    return () => clearTimeout(id)
  }, [running, index, go])

  const onTabKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? forward : e.key === 'ArrowLeft' ? -forward : 0
    if (!step) return
    e.preventDefault()
    const next = (index + step + clubs.length) % clubs.length
    select(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <section
      id="clubs"
      data-ball-section="clubs"
      aria-labelledby="clubs-title"
      className="flex flex-col gap-6 px-5 pb-14 pt-10 lg:min-h-svh lg:flex-row lg:items-center lg:px-8 lg:py-24"
    >
      <BallSlot className="w-[min(50vw,26svh)]" />
      <div className="mx-auto grid w-full max-w-7xl gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col gap-8 lg:col-start-2">
          <h2
            id="clubs-title"
            className="scroll-shadow font-display text-[clamp(2.6rem,6vw,5rem)] font-extrabold uppercase leading-[0.92] text-balance"
          >
            {t('home.clubsTitle')} <span className="text-accent">{t('home.clubsTitleAccent')}</span>
          </h2>

          <div
            ref={stageRef}
            data-hit
            className="flex flex-col gap-4"
          >
            <motion.div
              role="tabpanel"
              id="club-panel"
              aria-labelledby={`club-tab-${club.id}`}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragEnd={(_, info) => {
                if (info.offset.x * forward < -60) go(1)
                else if (info.offset.x * forward > 60) go(-1)
              }}
              className="relative overflow-hidden rounded-3xl border border-border bg-card/85 p-6 backdrop-blur-sm sm:p-8 lg:p-10"
            >
              <motion.div
                aria-hidden="true"
                className="absolute -end-16 -top-16 size-72 rounded-full opacity-35 blur-3xl"
                animate={{ backgroundColor: club.color }}
                transition={{ duration: 0.8 }}
              />
              <p
                aria-hidden="true"
                className="text-outline pointer-events-none absolute -bottom-6 end-4 font-display text-[9rem] font-extrabold leading-none sm:text-[12rem]"
              >
                {String(index + 1).padStart(2, '0')}
              </p>

              <div className="relative flex items-center justify-between text-sm font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:tracking-[0.2em]">
                <span className="whitespace-nowrap">
                  {t('home.clubCount', { current: index + 1, total: clubs.length })}
                </span>
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  aria-pressed={playing}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 hover:text-foreground"
                >
                  {playing ? (
                    <Pause className="size-4" aria-hidden="true" />
                  ) : (
                    <Play className="size-4" aria-hidden="true" />
                  )}
                  {playing ? t('home.pause') : t('home.play')}
                  <span className="sr-only"> {t('home.autoReveal')}</span>
                </button>
              </div>

              <div className="relative mt-4 min-h-64 sm:min-h-72" aria-live="polite">
                <AnimatePresence mode="wait" custom={direction * forward} initial={false}>
                  <motion.div
                    key={club.id}
                    custom={direction * forward}
                    className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10"
                  >
                    <motion.div
                      custom={direction * forward}
                      variants={{
                        enter: (d: number) => ({ opacity: 0, x: d * 90, scale: 0.8, rotate: d * 8 }),
                        center: { opacity: 1, x: 0, scale: 1, rotate: 0 },
                        exit: (d: number) => ({ opacity: 0, x: d * -90, scale: 0.85 }),
                      }}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.55, ease: EASE }}
                      className="flex h-40 w-40 shrink-0 items-center justify-center sm:h-52 sm:w-44"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={club.logo}
                        alt={t('home.crest', { club: t(`clubs.${club.id}.name`) })}
                        width={club.logoSize[0]}
                        height={club.logoSize[1]}
                        draggable={false}
                        className={cn(
                          'max-h-full max-w-full object-contain drop-shadow-[0_12px_30px_rgb(0_0_0/0.5)]',
                          crestClass(club.id),
                        )}
                      />
                    </motion.div>

                    <div>
                      <div className="overflow-hidden pb-1">
                        <motion.h3
                          initial={{ y: '105%' }}
                          animate={{ y: 0 }}
                          exit={{ y: '-105%' }}
                          transition={{ duration: 0.5, ease: EASE, delay: 0.05 }}
                          className="font-display text-5xl font-extrabold uppercase leading-[0.9] sm:text-6xl lg:text-7xl"
                        >
                          {t(`clubs.${club.id}.name`)}
                        </motion.h3>
                      </div>
                      <motion.p
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.4, delay: 0.2 }}
                        className="mt-3 flex items-center gap-3 text-base text-muted-foreground"
                      >
                        <span
                          aria-hidden="true"
                          className="h-1 w-10 rounded-full"
                          style={{ backgroundColor: club.color }}
                        />
                        {t(`clubs.${club.id}.nickname`)} &middot; {t(`clubs.${club.id}.city`)}
                      </motion.p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-1 bg-foreground/10"
              >
                <motion.div
                  key={club.id}
                  className="h-full origin-left rtl:origin-right"
                  style={{ backgroundColor: club.color }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: running ? 1 : 0 }}
                  transition={{ duration: running ? AUTOPLAY_MS / 1000 : 0.2, ease: 'linear' }}
                />
              </div>
            </motion.div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label={t('home.previousClub')}
                className="hidden size-12 shrink-0 items-center justify-center rounded-full border border-border hover:border-accent hover:text-accent sm:inline-flex"
              >
                <ChevronLeft className="size-5 rtl:rotate-180" />
              </button>

              <div
                role="tablist"
                aria-label={t('home.chooseClub')}
                onKeyDown={onTabKeyDown}
                className="grid flex-1 grid-cols-6 gap-1 sm:gap-2"
              >
                {clubs.map((c, i) => {
                  const selected = i === index
                  return (
                    <button
                      key={c.id}
                      ref={(el) => {
                        tabRefs.current[i] = el
                      }}
                      type="button"
                      role="tab"
                      id={`club-tab-${c.id}`}
                      aria-selected={selected}
                      aria-controls="club-panel"
                      aria-label={t(`clubs.${c.id}.name`)}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => select(i)}
                      className={cn(
                        'relative flex h-14 items-center justify-center rounded-xl border transition-all sm:h-16',
                        selected
                          ? 'border-foreground/40 bg-card'
                          : 'border-transparent opacity-55 hover:opacity-100',
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={c.logo}
                        alt=""
                        width={c.logoSize[0]}
                        height={c.logoSize[1]}
                        draggable={false}
                        className={cn('h-8 w-auto max-w-[80%] object-contain sm:h-10', crestClass(c.id))}
                      />
                      {selected && (
                        <motion.span
                          layoutId="club-underline"
                          className="absolute inset-x-3 -bottom-px h-0.5 rounded-full"
                          style={{ backgroundColor: c.color }}
                        />
                      )}
                    </button>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={() => go(1)}
                aria-label={t('home.nextClub')}
                className="hidden size-12 shrink-0 items-center justify-center rounded-full border border-border hover:border-accent hover:text-accent sm:inline-flex"
              >
                <ChevronRight className="size-5 rtl:rotate-180" />
              </button>
            </div>

          </div>
        </div>
      </div>
    </section>
  )
}
