'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Briefcase, CircleQuestionMark, FileText, Heart, LogOut, ShieldUser, UserRound } from 'lucide-react'
import NotificationBell from '../topbar/NotificationBell'
import useCurrentUser from '../../lib/useCurrentUser'
import useIsAdmin from '../../lib/useIsAdmin'
import useConversations from '../../lib/useConversations'
import { tabsFor, isActive } from '../../lib/navTabs'
import { registerHref } from '../../lib/returnTo'
import { signOutToExplore } from '../../lib/session'

// Pages that have their own full-screen layout.
const HIDDEN_PREFIXES = ['/login', '/register', '/onboarding', '/auth', '/forgot-password', '/reset-password']

function AdminItem({ onNavigate }) {
  const { isAdmin } = useIsAdmin()
  if (!isAdmin) return null
  return (
    <Link href="/dashboard/admin" className="hd-menu-item" onClick={onNavigate}>
      <ShieldUser size={18} aria-hidden="true" /> Admin
    </Link>
  )
}

// Top navigation for large screens (phones use the bottom tab bar).
export default function DesktopHeader() {
  const pathname = usePathname() || '/'
  const user = useCurrentUser()
  const isMember = user.status === 'member'
  const { unreadTotal } = useConversations({ enabled: isMember })
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setOpen(false)
    }
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (HIDDEN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) return null

  const tabs = tabsFor(user.role, isMember).filter((tab) => tab.href !== '/account')
  const isTrade = user.role === 'tradesperson'
  const close = () => setOpen(false)

  return (
    <header className="hd-desktop-nav">
      <Link href="/" className="hd-desktop-logo">Hail Depot</Link>

      <nav className="hd-desktop-tabs" aria-label="Main">
        {tabs.map(({ label, icon: Icon, href, badge }) => {
          const active = isActive(pathname, href)
          const count = badge && isMember ? unreadTotal : 0
          return (
            <Link key={label} href={href} className={`hd-desktop-tab${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
              <Icon size={22} aria-hidden="true" />
              {label}
              {count > 0 && <span className="hd-desktop-badge">{count > 9 ? '9+' : count}</span>}
            </Link>
          )
        })}
      </nav>

      <div className="hd-desktop-right">
        {user.status === 'visitor' && (
          <Link href={registerHref('', 'tradesperson')} className="hd-desktop-become">
            Become a tradesperson
          </Link>
        )}
        {isMember && <NotificationBell />}
        <div className="hd-menu-wrap" ref={menuRef}>
          <button
            type="button"
            className="hd-desktop-circle"
            aria-label="Account menu"
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <UserRound size={22} aria-hidden="true" />
          </button>
          {open && (
            <div className="hd-menu" role="menu">
              {isMember ? (
                <>
                  <Link href="/account" className="hd-menu-item" onClick={close}>
                    <UserRound size={18} aria-hidden="true" /> Profile
                  </Link>
                  {isTrade ? (
                    <Link href="/estimates" className="hd-menu-item" onClick={close}>
                      <FileText size={18} aria-hidden="true" /> Estimates
                    </Link>
                  ) : (
                    <>
                      <Link href="/saved" className="hd-menu-item" onClick={close}>
                        <Heart size={18} aria-hidden="true" /> Saved
                      </Link>
                      <Link href="/jobs" className="hd-menu-item" onClick={close}>
                        <Briefcase size={18} aria-hidden="true" /> Jobs
                      </Link>
                    </>
                  )}
                  <AdminItem onNavigate={close} />
                  <div className="hd-menu-sep" />
                  <button type="button" className="hd-menu-item" onClick={signOutToExplore}>
                    <LogOut size={18} aria-hidden="true" /> Log out
                  </button>
                </>
              ) : (
                <>
                  <Link href="/account?login=1" className="hd-menu-item is-strong" onClick={close}>
                    Log in or sign up
                  </Link>
                  <div className="hd-menu-sep" />
                  <span className="hd-menu-item is-soon" aria-disabled="true">
                    <CircleQuestionMark size={18} aria-hidden="true" /> Get help <span className="hd-soon-pill">Soon</span>
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
