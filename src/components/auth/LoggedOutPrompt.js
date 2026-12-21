'use client'

import { usePathname } from 'next/navigation'
import Button from '../ui/Button'
import { loginHref, registerHref } from '../../lib/returnTo'

// What a visitor sees on a tab that needs an account (Jobs, Messages, Saved).
// Logging in or signing up brings them back to the same tab.
export default function LoggedOutPrompt({ icon: Icon, title, heading, text }) {
  const pathname = usePathname() || '/'

  return (
    <div style={{ maxWidth: '560px', margin: '0 auto', padding: '48px 20px' }}>
      <h1 style={{ margin: '0 0 28px', fontSize: '2rem', fontWeight: 800, color: 'var(--hd-ink)' }}>{title}</h1>
      {Icon && (
        <span className="hd-empty-icon" aria-hidden="true">
          <Icon size={24} />
        </span>
      )}
      <h2 style={{ margin: '0 0 8px', fontSize: '1.2rem', color: 'var(--hd-ink)' }}>{heading}</h2>
      <p style={{ margin: '0 0 24px', color: 'var(--hd-muted)', lineHeight: 1.6 }}>{text}</p>
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <Button href={loginHref(pathname)} size="lg">
          Log in
        </Button>
        <Button href={registerHref(pathname)} variant="secondary" size="lg">
          Sign up
        </Button>
      </div>
    </div>
  )
}
