'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  BadgeCheck,
  BookOpen,
  Briefcase,
  ChevronRight,
  CircleQuestionMark,
  FileText,
  Heart,
  LayoutDashboard,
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
  const [sheetOpen, setSheetOpen] = useState(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('login') === '1'
  )
  const [profile, setProfile] = useState(null)
  const userId = user.userId

  useEffect(() => {
    if (user.status !== 'member' || !userId) return undefined
    let cancelled = false
    supabase
      .from('profiles')
      .select('full_name, avatar_url, trade, is_verified')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setProfile(data || null)
      })
    return () => {
      cancelled = true
    }
  }, [user.status, userId])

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

  const isTrade = user.role === 'tradesperson'
  const name = profile?.full_name || user.name || 'Your account'

  return (
    <AdaptiveShell title="Profile">
      <div style={{ maxWidth: 560, margin: '0 auto' }}>
        <h1 style={{ margin: '0 0 16px', fontSize: '2rem', fontWeight: 800, color: 'var(--hd-ink)' }}>Profile</h1>
        <section className="hd-profile-hero">
          <span
            className="hd-profile-avatar"
            aria-hidden="true"
            style={profile?.avatar_url ? { background: `url(${profile.avatar_url}) center / cover` } : undefined}
          >
            {!profile?.avatar_url && name.trim().charAt(0).toUpperCase()}
          </span>
          <h2>{name}</h2>
          <p>
            {isTrade ? profile?.trade || 'Tradesperson' : 'Customer'}
            {isTrade && profile?.is_verified && (
              <span className="hd-profile-verified">
                <BadgeCheck size={14} aria-hidden="true" /> Verified
              </span>
            )}
          </p>
        </section>

        <div className="hd-profile-pair">
          {isTrade ? (
            <>
              <Link href="/estimates" className="hd-profile-tile">
                <span><FileText size={34} aria-hidden="true" /></span>
                Estimates
              </Link>
              <Link href="/dashboard/verification" className="hd-profile-tile">
                <span><ShieldCheck size={34} aria-hidden="true" /></span>
                Verification
              </Link>
            </>
          ) : (
            <>
              <Link href="/jobs" className="hd-profile-tile">
                <span><Briefcase size={34} aria-hidden="true" /></span>
                Jobs
              </Link>
              <Link href="/saved" className="hd-profile-tile">
                <span><Heart size={34} aria-hidden="true" /></span>
                Saved
              </Link>
            </>
          )}
        </div>

        {isTrade ? (
          <Link href={`/tradesperson/${userId}`} className="hd-profile-promo">
            <span><UserRound size={36} aria-hidden="true" /></span>
            <div>
              <strong>Your public profile</strong>
              <small>See what customers see when they find you.</small>
            </div>
          </Link>
        ) : (
          <Link href="/tradespeople" className="hd-profile-promo">
            <span><UserSearch size={36} aria-hidden="true" /></span>
            <div>
              <strong>Find a tradesperson</strong>
              <small>Search by trade, area and rating.</small>
            </div>
          </Link>
        )}

        <div style={{ marginTop: 12 }}>
          <Row icon={LayoutDashboard} label={isTrade ? 'Today' : 'Overview'} href={isTrade ? '/dashboard/tradesperson' : '/dashboard/customer'} />
          <Row icon={Settings} label="Account settings" soon />
          <Row icon={CircleQuestionMark} label="Get help" soon />
          <Row icon={Star} label="Reviews" soon />
          <Row icon={BookOpen} label="Legal" soon />
          {isAdmin && <Row icon={ShieldUser} label="Admin" href="/dashboard/admin" />}
          <Row icon={LogOut} label={signingOut ? 'Logging out...' : 'Log out'} onClick={logOut} danger />
        </div>
      </div>
    </AdaptiveShell>
  )
}
