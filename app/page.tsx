import { FootballScene } from '@/components/ball/football-scene'
import { BigSix } from '@/components/site/big-six'
import { FinalCta } from '@/components/site/final-cta'
import { Hero } from '@/components/site/hero'
import { Intro } from '@/components/site/intro'
import { Involved } from '@/components/site/involved'
import { PitchBackdrop } from '@/components/site/pitch-backdrop'
import { SiteFooter } from '@/components/site/site-footer'
import { Timeline } from '@/components/site/timeline'

export default function HomePage() {
  return (
    <div className="ball-page relative">
      <PitchBackdrop />
      <FootballScene />
      {/* Ignores the pointer so drags reach the canvas; controls opt back in. */}
      <main className="pointer-events-none relative z-10">
        <Hero />
        <Intro />
        <BigSix />
        <Involved />
        <Timeline />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  )
}
