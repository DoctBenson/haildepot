'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, ArrowLeft, MailCheck } from 'lucide-react'
import { supabase } from '../supabaseClient'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import Field from '../../components/ui/Field'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (loading) return

    const address = email.trim().toLowerCase()
    if (!address) {
      setError('Please enter the email address you signed up with.')
      return
    }

    setLoading(true)
    setError('')

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(address, {
      redirectTo: `${window.location.origin}/reset-password`,
    })

    setLoading(false)

    // Too many requests is the only case worth telling the person about. For
    // everything else we show the same message, so nobody can use this page
    // to find out which email addresses have an account.
    if (resetError && (resetError.status === 429 || /rate limit/i.test(resetError.message || ''))) {
      setError('Too many requests. Please wait a few minutes and try again.')
      return
    }
    if (resetError) console.error('Password reset request failed:', resetError)

    setSent(true)
  }

  return (
    <main style={{ maxWidth: '440px', margin: '80px auto', padding: '20px' }}>
      <h1 style={{ color: 'var(--hd-primary)', margin: '0 0 20px', fontWeight: 900, letterSpacing: '-0.03em' }}>
        Hail Depot
      </h1>

      <Card>
        {sent ? (
          <div role="status">
            <span className="hd-empty-icon" aria-hidden="true">
              <MailCheck size={24} />
            </span>
            <h2 style={{ margin: '0 0 8px', color: 'var(--hd-ink)', fontSize: '1.3rem' }}>Check your email</h2>
            <p style={{ margin: '0 0 12px', color: 'var(--hd-text)', lineHeight: 1.6 }}>
              If an account exists for <strong>{email.trim().toLowerCase()}</strong>, we have sent a link to reset your password.
            </p>
            <p style={{ margin: '0 0 20px', color: 'var(--hd-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
              Open the link on this same phone or computer and browser. Check your spam folder if you
              cannot find the email.
            </p>
            <Button href="/login" variant="secondary" icon={ArrowLeft}>
              Back to login
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <h2 style={{ margin: '0 0 6px', color: 'var(--hd-ink)', fontSize: '1.3rem' }}>Forgot your password?</h2>
            <p style={{ margin: '0 0 20px', color: 'var(--hd-muted)', fontSize: '0.92rem', lineHeight: 1.6 }}>
              Enter the email you signed up with and we will send you a link to choose a new one.
            </p>

            <Field
              id="reset-email"
              label="Email"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={loading}
              required
            />

            {error && (
              <p role="alert" className="hd-field-error" style={{ marginBottom: '14px' }}>
                <AlertTriangle size={15} aria-hidden="true" /> {error}
              </p>
            )}

            <Button type="submit" loading={loading} size="lg" style={{ width: '100%' }}>
              Send reset link
            </Button>

            <p style={{ margin: '18px 0 0', textAlign: 'center' }}>
              <Link href="/login" style={{ color: 'var(--hd-primary)', fontWeight: 600, textDecoration: 'none' }}>
                Back to login
              </Link>
            </p>
          </form>
        )}
      </Card>
    </main>
  )
}
