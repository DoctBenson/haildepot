'use client'

import { useEffect, useState } from 'react'
import { BadgeCheck, CalendarCheck } from 'lucide-react'
import Button from '../ui/Button'

export const WELCOME_KEY = 'haildepot_welcome'

// A one-time bottom sheet shown right after a new account is created.
export default function WelcomeSheet() {
  const [role, setRole] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const value = localStorage.getItem(WELCOME_KEY)
        if (value === 'customer' || value === 'tradesperson') setRole(value)
      } catch {
        // Storage can be unavailable; skip the welcome.
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [])

  if (!role) return null

  function close() {
    try {
      localStorage.removeItem(WELCOME_KEY)
    } catch {
      // ignore
    }
    setRole('')
  }

  const isTrade = role === 'tradesperson'
  const Icon = isTrade ? CalendarCheck : BadgeCheck

  return (
    <div className="hd-bottom-sheet-backdrop" onClick={close}>
      <div
        className="hd-bottom-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Welcome to HailDepot"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="hd-bottom-sheet-icon" aria-hidden="true">
          <Icon size={44} />
        </span>
        <h2>{isTrade ? 'Welcome. Let customers find you.' : 'Welcome to HailDepot.'}</h2>
        <p>
          {isTrade
            ? 'Open Today to complete your profile and send your ID for verification. Verified tradespeople are shown first.'
            : 'Tradespeople with a Verified badge have had their ID and past work checked. Tap the heart to save the ones you like.'}
        </p>
        <Button size="lg" onClick={close} style={{ width: '100%' }}>
          Got it
        </Button>
      </div>
    </div>
  )
}
