'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { X } from 'lucide-react'
import Button from '../ui/Button'
import { supabase } from '../../app/supabaseClient'
import { readNextFromUrl, rememberNext } from '../../lib/returnTo'

function GoogleMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
      <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  )
}

// Full-screen "Log in or sign up" sheet (the Profile tab for visitors).
export default function AuthSheet() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function onContinue(event) {
    event.preventDefault()
    const value = email.trim()
    if (!value || !value.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }
    const next = readNextFromUrl()
    const params = new URLSearchParams({ email: value })
    if (next) params.set('next', next)
    router.push(`/login?${params.toString()}`)
  }

  async function onGoogle() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const next = readNextFromUrl()
      if (next) rememberNext(next)
      // No role is chosen here. New Google accounts pick theirs on the next step.
      sessionStorage.removeItem('haildepot_oauth_role')
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      })
      if (oauthError) throw oauthError
    } catch (err) {
      setError(err.message || 'Google sign-in could not start. Please try again.')
      setBusy(false)
    }
  }

  return (
    <div className="hd-sheet">
      <Link href="/" className="hd-sheet-close" aria-label="Close">
        <X size={24} aria-hidden="true" />
      </Link>

      <div className="hd-sheet-body">
        <div className="hd-sheet-logo" aria-label="Hail Depot">Hail Depot</div>
        <h1>Log in or sign up</h1>

        <form onSubmit={onContinue} noValidate>
          <label htmlFor="sheet-email" className="hd-visually-hidden">Email</label>
          <input
            id="sheet-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="Email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="hd-sheet-input"
            aria-invalid={Boolean(error)}
          />
          {error && <p role="alert" className="hd-sheet-error">{error}</p>}
          <Button type="submit" size="lg" style={{ width: '100%', marginTop: 16 }}>
            Continue
          </Button>
        </form>

        <div className="hd-sheet-or"><span>or</span></div>

        <button type="button" className="hd-sheet-google" onClick={onGoogle} disabled={busy} aria-label="Continue with Google">
          <GoogleMark />
        </button>
      </div>
    </div>
  )
}
