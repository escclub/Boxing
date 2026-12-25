import { useTranslations } from 'next-intl'
import { BallSlot } from '@/components/ball/ball-slot'
import { Reveal } from '@/components/site/reveal'

const involvedSteps = [
  { title: 'step1Title', text: 'step1Text' },
  { title: 'step2Title', text: 'step2Text' },
  { title: 'step3Title', text: 'step3Text' },
] as const

export function Involved() {
  const t = useTranslations('home')
  return (
    <section
      id="how-it-works"
      data-ball-section="how"
      aria-labelledby="how-title"
      className="flex flex-col gap-6 px-5 pb-14 pt-10 lg:min-h-svh lg:flex-row lg:items-center lg:px-8 lg:py-24"
    >
      <BallSlot className="w-[min(46vw,24svh)]" />
      <div className="mx-auto w-full max-w-7xl">
        <div className="max-w-2xl">
          <Reveal>
            <h2
              id="how-title"
              className="scroll-shadow font-display text-[clamp(2.6rem,6vw,5.2rem)] font-extrabold uppercase leading-[0.92] text-balance"
            >
              {t('howTitle')} <span className="text-primary">{t('howTitleAccent')}</span>
            </h2>
          </Reveal>

          <ol className="mt-12 flex flex-col">
            {involvedSteps.map((step, i) => (
              <Reveal as="li" key={step.title} delay={i * 0.1} className="relative flex gap-5 pb-10 last:pb-0">
                {i < involvedSteps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute start-6 top-14 bottom-0 w-px bg-gradient-to-b from-accent/70 to-accent/10"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-accent bg-background font-display text-xl font-bold text-accent"
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="pt-1">
                  <h3 className="font-display text-3xl font-bold uppercase leading-none tracking-wide">
                    <span className="sr-only">{t('step', { number: i + 1 })} </span>
                    {t(step.title)}
                  </h3>
                  <p className="mt-2 max-w-md leading-relaxed text-muted-foreground">{t(step.text)}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
