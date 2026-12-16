import { Mail } from 'lucide-react'
import { event } from '@/lib/site-config'

type SocialLabel = (typeof event.socials)[number]['label']

function SocialIcon({ label }: { label: SocialLabel }) {
  if (label === 'Instagram') {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-4.5">
        <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-4.5">
      <path d="M5.2 8.7H2.5V21h2.7V8.7ZM3.9 7.1a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2ZM21.5 13.9c0-3.3-1.8-4.8-4.2-4.8-1.9 0-2.8 1-3.3 1.8V8.7h-2.7V21H14v-6.1c0-1.6.3-3.1 2.2-3.1 1.8 0 1.8 1.7 1.8 3.2V21h3.5v-7.1Z" />
    </svg>
  )
}

const socialIcons = {
  Instagram: () => <SocialIcon label="Instagram" />,
  LinkedIn: () => <SocialIcon label="LinkedIn" />,
} satisfies Record<SocialLabel, () => React.ReactNode>

const isConfiguredUrl = (href: string) => /^https?:\/\//i.test(href)

export function SocialLinks({ className }: { className?: string }) {
  const links = event.socials.filter((social) => isConfiguredUrl(social.href))

  return (
    <div className={className}>
      {links.length > 0 || event.contactEmail ? (
        <ul className="flex flex-wrap items-center gap-2">
          {links.map(({ label, href }) => {
            const Icon = socialIcons[label]
            return (
              <li key={label} className="group/social relative">
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${label} (opens in a new tab)`}
                  aria-describedby={`social-tip-${label.toLowerCase()}`}
                  className="grid size-10 place-items-center rounded-full border border-accent/30 text-accent transition-colors hover:border-accent hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <Icon />
                </a>
                <span
                  role="tooltip"
                  id={`social-tip-${label.toLowerCase()}`}
                  className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs font-medium text-background opacity-0 transition duration-150 ease-out group-focus-within/social:translate-y-0 group-focus-within/social:opacity-100 group-hover/social:translate-y-0 group-hover/social:opacity-100"
                >
                  {label}
                </span>
              </li>
            )
          })}
          {event.contactEmail && (
            <li className="group/social relative">
              <a
                href={`mailto:${event.contactEmail}`}
                aria-label={`Email ${event.organiserFull}`}
                aria-describedby="social-tip-email"
                className="grid size-10 place-items-center rounded-full border border-accent/30 text-accent transition-colors hover:border-accent hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <Mail className="size-4.5" aria-hidden="true" />
              </a>
              <span
                role="tooltip"
                id="social-tip-email"
                className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs font-medium text-background opacity-0 transition duration-150 ease-out group-focus-within/social:translate-y-0 group-focus-within/social:opacity-100 group-hover/social:translate-y-0 group-hover/social:opacity-100"
              >
                Email ESCC
              </span>
            </li>
          )}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Social links coming soon.</p>
      )}
    </div>
  )
}
