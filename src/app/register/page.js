'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { ensureUserProfile } from '../../lib/onboarding'
import { loginHref, readNextFromUrl, rememberNext, resolveDestination } from '../../lib/returnTo'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Eye, EyeOff, CheckCircle2, Mail } from 'lucide-react'

export default function RegisterPage() {
  const [step, setStep] = useState(1)
  const [role, setRole] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [location, setLocation] = useState('')
  const [trade, setTrade] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [confirmationSent, setConfirmationSent] = useState(false)

  const [next, setNext] = useState('')

  const router = useRouter()

  // Remember the page the visitor wanted, and pre-select a role when the link
  // says which one (for example from the home page).
  useEffect(() => {
    const timer = setTimeout(() => {
      const wanted = readNextFromUrl()
      if (wanted) {
        rememberNext(wanted)
        setNext(wanted)
      }
      const presetRole = new URLSearchParams(window.location.search).get('role')
      if (presetRole === 'customer' || presetRole === 'tradesperson') {
        setRole(presetRole)
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [])

  async function handleRegister(event) {
    event.preventDefault()

    if (loading) return

    setError('')

    const normalizedName = fullName.trim()
    const normalizedEmail = email.trim().toLowerCase()
    const normalizedPhone = phone.trim()

    if (!role || !normalizedName || !normalizedEmail || !password || !normalizedPhone || !location) {
      setError('Please complete all required fields.')
      return
    }

    if (password.length < 8) {
      setError('Your password must contain at least 8 characters.')
      return
    }

    if (role === 'tradesperson' && !trade) {
      setError('Please select your trade.')
      return
    }

    setLoading(true)

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: normalizedName,
            phone: normalizedPhone,
            location,
            role,
            trade: role === 'tradesperson' ? trade : null,
          },
        },
      })

      if (signUpError) {
        setError(signUpError.message)
        return
      }

      if (!data.user) {
        setError('Account registration could not be completed. Please try again.')
        return
      }

      // Supabase may return an empty identities array for an existing email.
      if (data.user.identities?.length === 0) {
        setError('An account with this email may already exist. Please log in or use another email address.')
        return
      }

      // If email confirmation is disabled, complete onboarding immediately.
      if (data.session) {
        const result = await ensureUserProfile(data.user)

        if (result.error) {
          setError(`Your account was created, but profile setup failed: ${result.error}`)
          return
        }

        if (result.needsOnboarding) {
          router.replace('/onboarding')
          return
        }

        router.replace(resolveDestination(result.profile.role))
        return
      }

      // With email confirmation enabled, wait for the callback.
      setConfirmationSent(true)
    } catch (err) {
      setError(err.message || 'An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (confirmationSent) {
    return (
      <div style={{ maxWidth: '480px', margin: '80px auto', padding: '24px', textAlign: 'center' }}>
        <div style={{ color: '#1F6F8B', marginBottom: '20px' }}>
          <Mail size={52} strokeWidth={1.7} />
        </div>

        <h1 style={{ color: '#1F6F8B', marginBottom: '12px', fontWeight: '800' }}>
          Hail Depot
        </h1>

        <h2 style={{ color: '#0B1F2A', marginBottom: '16px' }}>
          Confirm your email address
        </h2>

        <div style={{ color: '#059669', marginBottom: '16px' }}>
          <CheckCircle2 size={28} />
        </div>

        <p style={{ color: '#4B5563', lineHeight: '1.7', marginBottom: '12px' }}>
          Your registration has been received. We have requested a confirmation email for:
        </p>

        <p style={{ color: '#0B1F2A', fontWeight: '700', marginBottom: '20px' }}>
          {email.trim().toLowerCase()}
        </p>

        <p style={{ color: '#6B7280', lineHeight: '1.7', marginBottom: '24px' }}>
          Open the email and follow the confirmation link to activate your account.
          Check your spam or junk folder if you cannot find the message.
        </p>

        <Link
          href="/login"
          style={{
            display: 'inline-block',
            padding: '13px 24px',
            background: '#1F6F8B',
            color: 'white',
            borderRadius: '10px',
            fontWeight: '700',
            textDecoration: 'none',
          }}
        >
          Go to Login
        </Link>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '480px', margin: '60px auto', padding: '20px' }}>
      <h1 style={{ color: '#1F6F8B', marginBottom: '8px', fontWeight: '800' }}>
        Hail Depot
      </h1>

      <h2 style={{ marginBottom: '24px', color: '#0B1F2A' }}>
        Create an account
      </h2>

      {error && (
        <p role="alert" style={{ color: '#DC2626', marginBottom: '16px' }}>
          {error}
        </p>
      )}

      {step === 1 && (
        <div>
          <p style={{ marginBottom: '20px', color: '#6B7280', fontSize: '0.95rem' }}>
            I am looking to:
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
            <button
              type="button"
              onClick={() => setRole('customer')}
              style={{
                padding: '24px 20px',
                border: `2px solid ${role === 'customer' ? '#1F6F8B' : '#e5e7eb'}`,
                borderRadius: '16px',
                background: role === 'customer' ? '#EAF4F7' : 'white',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s',
                boxShadow: role === 'customer' ? '0 4px 12px rgba(31,111,139,0.15)' : '0 1px 4px rgba(0,0,0,0.06)',
              }}
            >
              <div style={{ fontWeight: '700', fontSize: '1.1rem', color: '#0B1F2A', marginBottom: '6px' }}>
                Find a tradesperson
              </div>

              <div style={{ color: '#6B7280', fontSize: '0.9rem', lineHeight: '1.5' }}>
                Book verified plumbers, electricians and painters in Accra & Kasoa
              </div>

              {role === 'customer' && (
                <div style={{ marginTop: '10px', color: '#1F6F8B', fontWeight: '600', fontSize: '0.85rem' }}>
                  Selected
                </div>
              )}
            </button>

            <button
              type="button"
              onClick={() => setRole('tradesperson')}
              style={{
                padding: '24px 20px',
                border: `2px solid ${role === 'tradesperson' ? '#1F6F8B' : '#e5e7eb'}`,
                borderRadius: '16px',
                background: role === 'tradesperson' ? '#EAF4F7' : 'white',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s',
                boxShadow: role === 'tradesperson' ? '0 4px 12px rgba(31,111,139,0.15)' : '0 1px 4px rgba(0,0,0,0.06)',
              }}
            >
              <div style={{ fontWeight: '700', fontSize: '1.1rem', color: '#0B1F2A', marginBottom: '6px' }}>
                Offer trade services
              </div>

              <div style={{ color: '#6B7280', fontSize: '0.9rem', lineHeight: '1.5' }}>
                Join as a plumber, electrician or painter and grow your client base
              </div>

              {role === 'tradesperson' && (
                <div style={{ marginTop: '10px', color: '#1F6F8B', fontWeight: '600', fontSize: '0.85rem' }}>
                  Selected
                </div>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (role) {
                setError('')
                setStep(2)
              }
            }}
            style={{
              width: '100%',
              padding: '14px',
              background: role ? '#1F6F8B' : '#e5e7eb',
              color: role ? 'white' : '#9ca3af',
              border: 'none',
              borderRadius: '12px',
              fontWeight: '700',
              cursor: role ? 'pointer' : 'not-allowed',
              fontSize: '1rem',
              transition: 'all 0.2s',
            }}
          >
            Continue
          </button>
        </div>
      )}

      {step === 2 && (
        <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <input
            placeholder="Full Name"
            value={fullName}
            onChange={e => setFullName(e.target.value)}
            autoComplete="name"
            required
            style={{ padding: '14px', border: '1.5px solid #e5e7eb', borderRadius: '12px', fontSize: '1rem' }}
          />

          <input
            placeholder="Email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            autoComplete="email"
            required
            style={{ padding: '14px', border: '1.5px solid #e5e7eb', borderRadius: '12px', fontSize: '1rem' }}
          />

          <div style={{ position: 'relative' }}>
            <input
              placeholder="Password (minimum 8 characters)"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
              style={{
                width: '100%',
                padding: '14px',
                paddingRight: '48px',
                border: '1.5px solid #e5e7eb',
                borderRadius: '12px',
                fontSize: '1rem',
                boxSizing: 'border-box',
              }}
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              style={{
                position: 'absolute',
                right: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#6B7280',
              }}
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          <input
            placeholder="Phone number"
            type="tel"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            autoComplete="tel"
            required
            style={{ padding: '14px', border: '1.5px solid #e5e7eb', borderRadius: '12px', fontSize: '1rem' }}
          />

          <select
            value={location}
            onChange={e => setLocation(e.target.value)}
            required
            style={{ padding: '14px', border: '1.5px solid #e5e7eb', borderRadius: '12px', fontSize: '1rem', background: 'white' }}
          >
            <option value="">Select your area</option>
            <option value="Accra">Accra</option>
            <option value="Kasoa">Kasoa</option>
          </select>

          {role === 'tradesperson' && (
            <select
              value={trade}
              onChange={e => setTrade(e.target.value)}
              required
              style={{ padding: '14px', border: '1.5px solid #e5e7eb', borderRadius: '12px', fontSize: '1rem', background: 'white' }}
            >
              <option value="">Select your trade</option>
              <option value="Plumber">Plumber</option>
              <option value="Electrician">Electrician</option>
              <option value="Mason">Mason</option>
              <option value="Carpenter">Carpenter</option>
              <option value="Tiler">Tiler</option>
              <option value="Painter">Painter</option>
              <option value="Welder / Metalworker">Welder / Metalworker</option>
              <option value="Roofer">Roofer</option>
              <option value="POP / Ceiling Installer">POP / Ceiling Installer</option>
              <option value="Aluminium / Glass Fabricator">Aluminium / Glass Fabricator</option>
            </select>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '14px',
              background: loading ? '#6B7280' : '#1F6F8B',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontWeight: '700',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: '1rem',
              marginTop: '8px',
            }}
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>

          <button
            type="button"
            onClick={() => {
              setError('')
              setStep(1)
            }}
            disabled={loading}
            style={{
              padding: '12px',
              background: 'transparent',
              border: '1.5px solid #e5e7eb',
              borderRadius: '12px',
              cursor: loading ? 'not-allowed' : 'pointer',
              color: '#6B7280',
            }}
          >
            Back
          </button>
        </form>
      )}

      <p style={{ marginTop: '24px', textAlign: 'center', color: '#6B7280' }}>
        Already have an account?{' '}
        <Link href={loginHref(next)} style={{ color: '#1F6F8B', fontWeight: '600' }}>
          Login
        </Link>
      </p>
    </div>
  )
}
