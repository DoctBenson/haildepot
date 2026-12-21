'use client'

import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, Eye, EyeOff, LinkIcon } from 'lucide-react'
import { supabase } from '../supabaseClient'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import Field from '../../components/ui/Field'

const MIN_LENGTH = 8

export default function ResetPasswordPage() {
  // checking | ready | invalid | done
  const [status, setStatus] = useState('checking')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function check() {
      // The reset link carries a one-time code. The Supabase client exchanges
      // it for a short session when the page loads; getSession waits for that.
      const params = new URLSearchParams(window.location.search)
      if (params.get('error') || params.get('error_code')) {
        if (!cancelled) setStatus('invalid')
        return
      }

      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!cancelled) setStatus(session ? 'ready' : 'invalid')
    }

    check()
    return () => {
      cancelled = true
    }
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return

    if (password.length < MIN_LENGTH) {
      setError(`Your password must be at least ${MIN_LENGTH} characters long.`)
      return
    }
    if (password !== confirm) {
      setError('The two passwords do not match.')
      return
    }

    setSaving(true)
    setError('')

    const { error: updateError } = await supabase.auth.updateUser({ password })

    if (updateError) {
      console.error('Password update failed:', updateError)
      setError(updateError.message || 'We could not change your password. Please try again.')
      setSaving(false)
      return
    }

    // End the short reset session so the person logs in with the new password.
    await supabase.auth.signOut()
    setSaving(false)
    setStatus('done')
  }

  return (
    <main style={{ maxWidth: '440px', margin: '80px auto', padding: '20px' }}>
      <h1 style={{ color: 'var(--hd-primary)', margin: '0 0 20px', fontWeight: 900, letterSpacing: '-0.03em' }}>
        Hail Depot
      </h1>

      <Card>
        {status === 'checking' && <p role="status" style={{ margin: 0, color: 'var(--hd-muted)' }}>Checking your link...</p>}

        {status === 'invalid' && (
          <div role="alert">
            <span className="hd-empty-icon" aria-hidden="true">
              <LinkIcon size={24} />
            </span>
            <h2 style={{ margin: '0 0 8px', color: 'var(--hd-ink)', fontSize: '1.3rem' }}>This link does not work</h2>
            <p style={{ margin: '0 0 20px', color: 'var(--hd-muted)', lineHeight: 1.6 }}>
              It may have expired, already been used, or been opened in a different browser from the
              one you asked for it in. Please request a new link and open it in the same browser.
            </p>
            <Button href="/forgot-password">Request a new link</Button>
          </div>
        )}

        {status === 'ready' && (
          <form onSubmit={handleSubmit} noValidate>
            <h2 style={{ margin: '0 0 6px', color: 'var(--hd-ink)', fontSize: '1.3rem' }}>Choose a new password</h2>
            <p style={{ margin: '0 0 20px', color: 'var(--hd-muted)', fontSize: '0.92rem' }}>
              Use at least {MIN_LENGTH} characters.
            </p>

            <Field
              id="new-password"
              label="New password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={saving}
              required
            />
            <Field
              id="confirm-password"
              label="Confirm new password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              disabled={saving}
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              style={{ background: 'none', border: 'none', padding: 0, margin: '0 0 18px', color: 'var(--hd-primary)', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
              {showPassword ? 'Hide passwords' : 'Show passwords'}
            </button>

            {error && (
              <p role="alert" className="hd-field-error" style={{ marginBottom: '14px' }}>
                <AlertTriangle size={15} aria-hidden="true" /> {error}
              </p>
            )}

            <Button type="submit" loading={saving} size="lg" style={{ width: '100%' }}>
              Save new password
            </Button>
          </form>
        )}

        {status === 'done' && (
          <div role="status">
            <span className="hd-empty-icon" style={{ background: 'var(--hd-success-soft)', color: 'var(--hd-success)' }} aria-hidden="true">
              <CheckCircle2 size={24} />
            </span>
            <h2 style={{ margin: '0 0 8px', color: 'var(--hd-ink)', fontSize: '1.3rem' }}>Password changed</h2>
            <p style={{ margin: '0 0 20px', color: 'var(--hd-muted)', lineHeight: 1.6 }}>
              You can now log in with your new password.
            </p>
            <Button href="/login">Go to login</Button>
          </div>
        )}
      </Card>
    </main>
  )
}
