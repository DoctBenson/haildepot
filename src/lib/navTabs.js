import { Briefcase, CalendarCheck, FileText, Heart, MessageCircle, Search, UserRound } from 'lucide-react'

// The main destinations, shared by the phone tab bar and the desktop header.
export function tabsFor(role, isMember) {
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

export function isActive(pathname, href) {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}
