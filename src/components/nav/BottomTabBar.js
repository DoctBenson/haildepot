'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import useCurrentUser from '../../lib/useCurrentUser'
import { TAB_PAGES } from '../../lib/tabPages'
import { tabsFor, isActive } from '../../lib/navTabs'
import useConversations from '../../lib/useConversations'

export default function BottomTabBar() {
  const pathname = usePathname() || '/'
  const searchParams = useSearchParams()
  const user = useCurrentUser()
  const isMember = user.status === 'member'
  const { unreadTotal } = useConversations({ enabled: isMember })

  // A chat that is open takes the whole screen so the message box is reachable.
  const chatOpen = pathname === '/dashboard/messages' && Boolean(searchParams.get('booking'))
  const visible = user.status !== 'loading' && TAB_PAGES.has(pathname) && !chatOpen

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
