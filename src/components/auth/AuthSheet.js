'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { X } from 'lucide-react'
import Button from '../ui/Button'
import { supabase } from '../../app/supabaseClient'
import { ensureUserProfile } from '../../lib/onboarding'
import { readNextFromUrl, rememberNext, resolveDestination } from '../../lib/returnTo'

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
export default function AuthSheet({ onClose }) {
  const router = useRouter()
  const [step, setStep] = useState('email') // email | code
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  async function sendCode() {
    const value = email.trim().toLowerCase()
    if (!value || !value.includes('@')) {
      setError('Please enter a valid email address.')
      return false
    }
    setBusy(true)
    setError('')
    const next = readNextFromUrl()
    if (next) rememberNext(next)
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: value,
      options: { shouldCreateUser: true },
    })
    setBusy(false)
    if (otpError) {
      setError(
        /rate|seconds|too many/i.test(otpError.message)
          ? 'Too many attempts. Please wait a minute and try again.'
          : 'We could not send a code. Please check the email and try again.'
      )
      return false
    }
    setEmail(value)
    setCooldown(60)
    return true
  }

  async function onContinue(event) {
    event.preventDefault()
    if (busy) return
    if (await sendCode()) {
      setCode('')
      setNotice('')
      setStep('code')
    }
  }

  async function onResend() {
    if (busy || cooldown > 0) return
    if (await sendCode()) setNotice('A new code is on its way.')
  }

  async function onVerify(event) {
    event.preventDefault()
    if (busy) return
    const token = code.replace(/\s/g, '')
    if (!/^\d{6,10}$/.test(token)) {
      setError('Enter the code from your email.')
      return
    }
    setBusy(true)
    setError('')
    const { data, error: verifyError } = await supabase.auth.verifyOtp({ email, token, type: 'email' })
    if (verifyError || !data?.user) {
      setBusy(false)
      setError('That code is wrong or has expired. Check it or ask for a new one.')
      return
    }
    const result = await ensureUserProfile(data.user)
    if (result.error) {
      setBusy(false)
      setError(`We could not load your profile: ${result.error}`)
      return
    }
    if (result.needsOnboarding) {
      router.replace('/onboarding')
      return
    }
    router.replace(resolveDestination(result.profile?.role))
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
      <button type="button" className="hd-sheet-close" aria-label="Close" onClick={onClose}>
        <X size={24} aria-hidden="true" />
      </button>

      <div className="hd-sheet-body">
        <div className="hd-sheet-logo" aria-label="Hail Depot">Hail Depot</div>
        {step === 'email' ? (
          <>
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
              <Button type="submit" size="lg" loading={busy} style={{ width: '100%', marginTop: 16 }}>
                Continue
              </Button>
            </form>
          </>
        ) : (
          <>
            <h1>Enter your code</h1>
            <p className="hd-sheet-sub">We sent a code to {email}. It can take a minute to arrive, so check your spam folder too.</p>
            <form onSubmit={onVerify} noValidate>
              <label htmlFor="sheet-code" className="hd-visually-hidden">Code</label>
              <input
                id="sheet-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Code"
                value={code}
                maxLength={10}
                onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, ''))}
                className="hd-sheet-input hd-sheet-code"
                aria-invalid={Boolean(error)}
                autoFocus
              />
              {error && <p role="alert" className="hd-sheet-error">{error}</p>}
              {notice && <p className="hd-sheet-notice">{notice}</p>}
              <Button type="submit" size="lg" loading={busy} style={{ width: '100%', marginTop: 16 }}>
                Verify
              </Button>
            </form>
            <div className="hd-sheet-links">
              <button type="button" onClick={onResend} disabled={busy || cooldown > 0}>
                {cooldown > 0 ? `Send a new code in ${cooldown}s` : 'Send a new code'}
              </button>
              <button type="button" onClick={() => { setStep('email'); setError(''); setNotice('') }}>
                Use a different email
              </button>
            </div>
          </>
        )}

        <div className="hd-sheet-or"><span>or</span></div>

        <button type="button" className="hd-sheet-google" onClick={onGoogle} disabled={busy} aria-label="Continue with Google">
          <GoogleMark />
        </button>

        <p className="hd-sheet-password">
          <Link href={`/login${email ? `?email=${encodeURIComponent(email)}` : ''}`}>Log in with a password instead</Link>
        </p>
      </div>
    </div>
  )
}
