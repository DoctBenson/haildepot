'use client'

import { usePathname, useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { TAB_PAGES } from '../../lib/tabPages'

// For visitors there is no top navigation bar. Tab pages show nothing here
// (the bottom tab bar is the navigation); inner pages get just a back arrow.
export default function PublicHeader() {
  const pathname = usePathname() || '/'
  const router = useRouter()

  if (TAB_PAGES.has(pathname)) return null

  function goBack() {
    if (window.history.length > 1) router.back()
    else router.push('/')
  }

  return (
    <div style={{ padding: '12px 12px 0', maxWidth: 1100, margin: '0 auto' }}>
      <button type="button" className="topbar-back-button" aria-label="Go back" onClick={goBack}>
        <ArrowLeft size={24} aria-hidden="true" />
      </button>
    </div>
  )
}
