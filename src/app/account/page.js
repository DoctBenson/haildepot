'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  BookOpen,
  ChevronRight,
  CircleQuestionMark,
  FileText,
  LogOut,
  Settings,
  ShieldCheck,
  ShieldUser,
  Star,
  UserRound,
  UserSearch,
} from 'lucide-react'
import AdaptiveShell from '../../components/dashboard/AdaptiveShell'
import AuthSheet from '../../components/auth/AuthSheet'
import Skeleton from '../../components/ui/Skeleton'
import useCurrentUser from '../../lib/useCurrentUser'
import useIsAdmin from '../../lib/useIsAdmin'
import { supabase } from '../supabaseClient'
import { signOutToExplore } from '../../lib/session';

function Row({ icon: Icon, label, href, onClick, soon, danger }) {
  const content = (
    <>
      <Icon size={22} aria-hidden="true" />
      <span style={{ flex: 1, fontWeight: 600 }}>{label}</span>
      {soon ? <span className="hd-soon-pill">Soon</span> : <ChevronRight size={18} aria-hidden="true" />}
    </>
  )
  const style = {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    width: '100%',
    padding: '18px 4px',
    background: 'none',
    border: 0,
    borderBottom: '1px solid var(--hd-border)',
    color: danger ? 'var(--hd-danger)' : soon ? 'var(--hd-muted)' : 'var(--hd-ink)',
    fontSize: '1rem',
    textAlign: 'left',
    textDecoration: 'none',
    cursor: soon ? 'default' : 'pointer',
  }
  if (soon) return <div style={style} aria-disabled="true">{content}</div>
  if (href) return <Link href={href} style={style}>{content}</Link>
  return <button type="button" onClick={onClick} style={style}>{content}</button>
}

export default function AccountPage() {
  const user = useCurrentUser()
  const { isAdmin } = useIsAdmin()
  const router = useRouter()
  const [signingOut, setSigningOut] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)

  async function logOut() {
    setSigningOut(true)
    await signOutToExplore();
  }

  if (user.status === 'visitor') {
    return (
      <div style={{ maxWidth: 560, margin: '0 auto', padding: '72px 20px 24px' }}>
        <h1 style={{ margin: '0 0 8px', fontSize: '2.4rem', fontWeight: 800, color: 'var(--hd-ink)' }}>Profile</h1>
        <p style={{ margin: '0 0 28px', fontSize: '1.15rem', color: 'var(--hd-muted)', lineHeight: 1.5 }}>
          Log in and start finding trusted tradespeople.
        </p>
        <button type="button" className="hd-profile-login" onClick={() => setSheetOpen(true)}>
          Log in or sign up
        </button>
        <div style={{ marginTop: 28, borderTop: '1px solid var(--hd-border)' }}>
          <Row icon={Settings} label="Account settings" onClick={() => setSheetOpen(true)} />
          <Row icon={CircleQuestionMark} label="Get help" soon />
          <Row icon={BookOpen} label="Legal" soon />
        </div>
        {sheetOpen && <AuthSheet onClose={() => setSheetOpen(false)} />}
      </div>
    )
  }

  if (user.status === 'loading') {
    return (
      <div style={{ padding: '48px 20px', maxWidth: 560, margin: '0 auto' }} aria-busy="true">
        <Skeleton height={32} width="40%" style={{ marginBottom: 24 }} />
        <Skeleton height={120} />
      </div>
    )
  }

  return (
    <AdaptiveShell title="Profile">
      <div style={{ maxWidth: 560, margin: '0 auto' }}>
        <h1 style={{ margin: '0 0 24px', fontSize: '2rem', fontWeight: 800, color: 'var(--hd-ink)' }}>Profile</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 12 }}>
          <span
            aria-hidden="true"
            style={{
              width: 64, height: 64, borderRadius: '50%', color: '#fff', fontSize: '1.6rem', fontWeight: 800,
              background: 'linear-gradient(135deg, var(--hd-primary), var(--hd-ink))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            {(user.name || '?').trim().charAt(0).toUpperCase()}
          </span>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--hd-ink)' }}>{user.name || 'Your account'}</div>
            <div style={{ color: 'var(--hd-muted)' }}>{user.role === 'tradesperson' ? 'Tradesperson' : 'Customer'}</div>
          </div>
        </div>
        <Row icon={UserRound} label={user.role === 'tradesperson' ? 'My profile' : 'My dashboard'} href={user.role === 'tradesperson' ? `/tradesperson/${user.userId}` : '/dashboard/customer'} />
        {user.role === 'tradesperson' && <Row icon={ShieldCheck} label="Verification" href="/dashboard/verification" />}
        <Row icon={FileText} label="Estimates" href="/estimates" />
        <Row icon={UserSearch} label="Tradespeople" href="/tradespeople" />
        <Row icon={Star} label="Reviews" soon />
        <Row icon={Settings} label="Settings" soon />
        {isAdmin && <Row icon={ShieldUser} label="Admin" href="/dashboard/admin" />}
        <Row icon={LogOut} label={signingOut ? 'Logging out...' : 'Log out'} onClick={logOut} danger />
      </div>
    </AdaptiveShell>
  )
}
