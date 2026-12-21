'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import {
  Briefcase,
  CalendarCheck,
  FileText,
  Heart,
  MessageCircle,
  Search,
  UserRound,
} from 'lucide-react'
import useCurrentUser from '../../lib/useCurrentUser'
import useConversations from '../../lib/useConversations'

// Pages that are a "tab" in themselves. Detail and form pages (a booking, a
// review, a single job) hide the bar so they have the full screen, as in
// Airbnb.
const TAB_PAGES = new Set([
  '/',
  '/saved',
  '/jobs',
  '/estimates',
  '/account',
  '/tradespeople',
  '/dashboard/messages',
  '/dashboard/customer',
  '/dashboard/tradesperson',
])

function tabsFor(role, isMember) {
  if (role === 'tradesperson') {
    return [
      { label: 'Today', icon: CalendarCheck, href: '/dashboard/tradesperson' },
      { label: 'Jobs', icon: Briefcase, href: '/jobs' },
      { label: 'Messages', icon: MessageCircle, href: '/dashboard/messages', badge: true },
      { label: 'Estimates', icon: FileText, href: '/estimates' },
      { label: 'Profile', icon: UserRound, href: '/account' },
    ]
  }

  return [
    { label: 'Explore', icon: Search, href: '/' },
    { label: 'Saved', icon: Heart, href: '/saved' },
    { label: 'Jobs', icon: Briefcase, href: '/jobs' },
    { label: 'Messages', icon: MessageCircle, href: '/dashboard/messages', badge: true },
    { label: isMember ? 'Profile' : 'Log in', icon: UserRound, href: '/account' },
  ]
}

function isActive(pathname, href) {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

export default function BottomTabBar() {
  const pathname = usePathname() || '/'
  const searchParams = useSearchParams()
  const user = useCurrentUser()
  const isMember = user.status === 'member'
  const { unreadTotal } = useConversations({ enabled: isMember })

  // A chat that is open takes the whole screen so the message box is reachable.
  const chatOpen = pathname === '/dashboard/messages' && Boolean(searchParams.get('booking'))
  const loginSheetOpen = pathname === '/account' && user.status === 'visitor'
  const visible = user.status !== 'loading' && TAB_PAGES.has(pathname) && !chatOpen && !loginSheetOpen

  useEffect(() => {
    document.body.classList.toggle('has-tabbar', visible)
    return () => document.body.classList.remove('has-tabbar')
  }, [visible])

  if (!visible) return null

  const tabs = tabsFor(user.role, isMember)

  return (
    <nav className="hd-tabbar" aria-label="Main">
      {tabs.map(({ label, icon: Icon, href, badge }) => {
        const active = isActive(pathname, href)
        const count = badge && isMember ? unreadTotal : 0
        return (
          <Link
            key={label}
            href={href}
            className={`hd-tab${active ? ' is-active' : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            <span className="hd-tab-icon">
              <Icon size={24} strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
              {count > 0 && (
                <span className="hd-tab-badge" aria-label={`${count} unread`}>
                  {count > 9 ? '9+' : count}
                </span>
              )}
            </span>
            <span className="hd-tab-label">{label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
