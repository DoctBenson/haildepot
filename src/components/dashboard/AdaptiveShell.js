'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../../app/supabaseClient'
import DashboardLayout from '../../app/dashboard/layout'
import AppShellPage from './AppShellPage'
import PublicHeader from './PublicHeader'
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
      <PublicHeader />
      <div style={{ padding: '16px 20px 32px' }}>{children}</div>
    </div>
  )
}
