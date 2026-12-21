'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { supabase } from '../../app/supabaseClient'
import DashboardLayout from '../../app/dashboard/layout'
import AppShellPage from './AppShellPage'
import Button from '../ui/Button'
import Skeleton from '../ui/Skeleton'

// A page that both visitors and signed-in users can open (the tradespeople
// list, a tradesperson's profile). Signed-in users get the app shell (sidebar
// and top bar) so there is always a way back; visitors get a simple public
// header with a way to sign in.
export default function AdaptiveShell({ title, children }) {
  const [mode, setMode] = useState('checking')

  useEffect(() => {
    let cancelled = false
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!cancelled) setMode(session ? 'app' : 'public')
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (mode === 'checking') {
    return (
      <div style={{ padding: '32px 20px', maxWidth: '1100px', margin: '0 auto' }} aria-busy="true">
        <Skeleton width="40%" height={28} style={{ marginBottom: 16 }} />
        <Skeleton width="100%" height={48} style={{ marginBottom: 16 }} />
        <Skeleton width="100%" height={200} />
      </div>
    )
  }

  if (mode === 'app') {
    return (
      <DashboardLayout>
        <AppShellPage title={title}>{children}</AppShellPage>
      </DashboardLayout>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--hd-bg)' }}>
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
          zIndex: 100,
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
      <div style={{ padding: '32px 20px' }}>{children}</div>
    </div>
  )
}
