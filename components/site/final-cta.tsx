import { useTranslations } from 'next-intl'
import { BallSlot } from '@/components/ball/ball-slot'
import { CtaLink } from '@/components/site/cta-link'
import { Reveal } from '@/components/site/reveal'

export function FinalCta() {
  const t = useTranslations()
  return (
    <section
      id="register"
      data-ball-section="register"
      data-ball-dock="off"
      aria-labelledby="cta-title"
      className="flex flex-col gap-8 px-5 pb-14 pt-10 lg:min-h-svh lg:flex-row lg:items-end lg:px-8 lg:pb-20 lg:pt-28"
    >
      <BallSlot className="w-[min(66vw,34svh)]" />
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center text-center">
        <Reveal>
          <h2
            id="cta-title"
            className="scroll-shadow font-display text-[clamp(3rem,9vw,8rem)] font-extrabold uppercase leading-[0.88] text-balance"
          >
            {t('home.ctaTitle')} <span className="text-primary">{t('home.ctaTitleAccent')}</span>
          </h2>
        </Reveal>
        <Reveal delay={0.2} className="mt-8">
          <CtaLink href="/register" className="px-10">
            {t('header.registerLong')}
          </CtaLink>
        </Reveal>
      </div>
    </section>
  )
}
