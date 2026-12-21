import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import Button from '../ui/Button'

// Simple top bar for visitors who are not signed in.
export default function PublicHeader() {
  return (
    <nav
      style={{
        background: 'white',
        borderBottom: '1px solid var(--hd-border)',
        padding: '0 24px',
        height: '64px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 25,
        boxShadow: 'var(--hd-shadow-sm)',
      }}
    >
      <Link href="/" style={{ textDecoration: 'none' }}>
        <span style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--hd-primary)', letterSpacing: '-0.04em' }}>
          Hail Depot
        </span>
      </Link>
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        <Link
          href="/"
          style={{ color: 'var(--hd-primary)', textDecoration: 'none', fontWeight: 600, fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Home
        </Link>
        <Button href="/login" size="sm" variant="secondary">
          Log in
        </Button>
        <Button href="/register" size="sm">
          Sign up
        </Button>
      </div>
    </nav>
  )
}
