import type { Metadata } from 'next'
import { connection } from 'next/server'
import { RegistrationForm } from '@/components/register/registration-form'
import { PitchBackdrop } from '@/components/site/pitch-backdrop'
import { SiteFooter } from '@/components/site/site-footer'
import { event, isRegistrationOpen } from '@/lib/site-config'

export const metadata: Metadata = {
  title: `Register your team | ${event.title}`,
  description: 'Team leaders register a full squad of 6 to 10 players and rank the six clubs.',
}

export default async function RegisterPage() {
  // Check the registration window on every visit. Without this the page is built once
  // and keeps showing whatever was true at build time.
  await connection()
  const open = isRegistrationOpen()
  return (
    <>
      <PitchBackdrop />
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-32 lg:px-8">
        <p className="font-display text-base font-semibold uppercase tracking-[0.22em] text-accent">
          {event.title} &middot; {event.seasonLabel}
        </p>
        <h1 className="mt-3 font-display text-[clamp(3rem,8vw,5.5rem)] font-extrabold uppercase leading-[0.9] text-balance">
          Register your <span className="text-primary">team</span>
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
          One application from the team leader covers the whole squad.
        </p>

        {open ? (
          <div className="mt-10">
            <RegistrationForm />
          </div>
        ) : (
          <p className="mt-10 rounded-2xl border border-border bg-card p-6">
            Registration is not open right now. Check back soon.
          </p>
        )}
      </main>
      <SiteFooter />
    </>
  )
}
