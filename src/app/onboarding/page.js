'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { ensureUserProfile } from '../../lib/onboarding'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const DASHBOARD_ROUTES = {
  customer: '/dashboard/customer',
  tradesperson: '/dashboard/tradesperson',
}

const TRADES = [
  'Plumber',
  'Electrician',
  'Mason',
  'Carpenter',
  'Tiler',
  'Painter',
  'Welder / Metalworker',
  'Roofer',
  'POP / Ceiling Installer',
  'Aluminium / Glass Fabricator',
]

export default function OnboardingPage() {
  const router = useRouter()

  const [user, setUser] = useState(null)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [location, setLocation] = useState('')
  const [role, setRole] = useState('')
  const [trade, setTrade] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function initializeOnboarding() {
      try {
        const {
          data: { user: authenticatedUser },
          error: authError,
        } = await supabase.auth.getUser()

        if (authError) throw authError

        if (!authenticatedUser) {
          router.replace('/login')
          return
        }

        if (cancelled) return

        setUser(authenticatedUser)

        const metadata = authenticatedUser.user_metadata || {}

        let oauthRole = ''

        try {
          oauthRole = sessionStorage.getItem('haildepot_oauth_role') || ''
        } catch {
          oauthRole = ''
        }

        const result = await ensureUserProfile(authenticatedUser, {
          role: oauthRole,
        })

        if (result.error) {
          throw new Error(`We could not load your profile: ${result.error}`)
        }

        if (cancelled) return

        if (!result.needsOnboarding) {
          const destination = DASHBOARD_ROUTES[result.profile?.role]

          if (!destination) {
            throw new Error(
              'Your account has an invalid role. Please contact support.'
            )
          }

          sessionStorage.removeItem('haildepot_oauth_role')
          router.replace(destination)
          return
        }

        setFullName(
          String(metadata.full_name || metadata.name || '').trim()
        )
        setPhone(String(metadata.phone || '').trim())
        setLocation(String(metadata.location || '').trim())
        setRole(
          oauthRole === 'customer' || oauthRole === 'tradesperson'
            ? oauthRole
            : metadata.role === 'customer' || metadata.role === 'tradesperson'
              ? metadata.role
              : ''
        )
        setTrade(String(metadata.trade || '').trim())
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || 'We could not prepare your profile. Please try again.'
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    initializeOnboarding()

    return () => {
      cancelled = true
    }
  }, [router])

  async function handleSubmit(event) {
    event.preventDefault()

    if (saving || !user) return

    setError('')

    const normalizedName = fullName.trim()
    const normalizedPhone = phone.trim()

    if (!normalizedName || !normalizedPhone || !location || !role) {
      setError('Please complete all required fields.')
      return
    }

    if (!['customer', 'tradesperson'].includes(role)) {
      setError('Please select a valid account type.')
      return
    }

    if (role === 'tradesperson' && !TRADES.includes(trade)) {
      setError('Please select your trade.')
      return
    }

    setSaving(true)

    try {
      const result = await ensureUserProfile(user, {
        full_name: normalizedName,
        phone: normalizedPhone,
        location,
        role,
        trade: role === 'tradesperson' ? trade : '',
      })

      if (result.error) {
        throw new Error(`Profile creation failed: ${result.error}`)
      }

      if (result.needsOnboarding || !result.profile) {
        throw new Error(
          'Your profile is incomplete. Please check the information and try again.'
        )
      }

      const destination = DASHBOARD_ROUTES[result.profile.role]

      if (!destination) {
        throw new Error(
          'Your account has an invalid role. Please contact support.'
        )
      }

      sessionStorage.removeItem('haildepot_oauth_role')
      router.replace(destination)
    } catch (err) {
      setError(
        err.message || 'We could not save your profile. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <main style={styles.container}>
        <h1 style={styles.brand}>Hail Depot</h1>
        <p style={styles.muted}>Preparing your profile...</p>
      </main>
    )
  }

  return (
    <main style={styles.container}>
      <h1 style={styles.brand}>Hail Depot</h1>

      <h2 style={styles.heading}>Complete your profile</h2>

      <p style={styles.muted}>
        Just a few more details before you can start using HailDepot.
      </p>

      {error && (
        <p role="alert" style={styles.error}>
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} style={styles.form}>
        <label style={styles.label} htmlFor="fullName">
          Full name
        </label>
        <input
          id="fullName"
          type="text"
          value={fullName}
          onChange={event => setFullName(event.target.value)}
          autoComplete="name"
          required
          disabled={saving}
          style={styles.input}
        />

        <label style={styles.label} htmlFor="phone">
          Phone number
        </label>
        <input
          id="phone"
          type="tel"
          value={phone}
          onChange={event => setPhone(event.target.value)}
          autoComplete="tel"
          required
          disabled={saving}
          style={styles.input}
        />

        <label style={styles.label} htmlFor="location">
          Your area
        </label>
        <select
          id="location"
          value={location}
          onChange={event => setLocation(event.target.value)}
          required
          disabled={saving}
          style={styles.input}
        >
          <option value="">Select your area</option>
          <option value="Accra">Accra</option>
          <option value="Kasoa">Kasoa</option>
        </select>

        <label style={styles.label}>I want to</label>
        <div style={styles.roleOptions}>
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              setRole('customer')
              setTrade('')
            }}
            style={{
              ...styles.roleButton,
              ...(role === 'customer' ? styles.selectedRole : {}),
            }}
          >
            Find a tradesperson
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => setRole('tradesperson')}
            style={{
              ...styles.roleButton,
              ...(role === 'tradesperson' ? styles.selectedRole : {}),
            }}
          >
            Offer trade services
          </button>
        </div>

        {role === 'tradesperson' && (
          <>
            <label style={styles.label} htmlFor="trade">
              Your trade
            </label>
            <select
              id="trade"
              value={trade}
              onChange={event => setTrade(event.target.value)}
              required
              disabled={saving}
              style={styles.input}
            >
              <option value="">Select your trade</option>
              {TRADES.map(item => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </>
        )}

        <button
          type="submit"
          disabled={saving}
          style={{
            ...styles.submitButton,
            opacity: saving ? 0.7 : 1,
            cursor: saving ? 'not-allowed' : 'pointer',
          }}
        >
          {saving ? 'Saving your profile...' : 'Complete profile'}
        </button>
      </form>

      <p style={styles.footer}>
        Having trouble?{' '}
        <Link href="/login" style={styles.link}>
          Return to login
        </Link>
      </p>
    </main>
  )
}

const styles = {
  container: {
    maxWidth: '460px',
    margin: '60px auto',
    padding: '24px',
  },
  brand: {
    color: '#1F6F8B',
    fontWeight: '800',
    marginBottom: '24px',
  },
  heading: {
    color: '#0B1F2A',
    marginBottom: '8px',
  },
  muted: {
    color: '#6B7280',
    lineHeight: '1.6',
    marginBottom: '24px',
  },
  error: {
    color: '#DC2626',
    background: '#FEF2F2',
    padding: '12px',
    borderRadius: '8px',
    marginBottom: '16px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  label: {
    color: '#374151',
    fontWeight: '600',
    fontSize: '0.9rem',
    marginTop: '4px',
  },
  input: {
    width: '100%',
    boxSizing: 'border-box',
    padding: '14px',
    border: '1.5px solid #E5E7EB',
    borderRadius: '10px',
    fontSize: '1rem',
    background: '#FFFFFF',
  },
  roleOptions: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '10px',
  },
  roleButton: {
    padding: '14px 10px',
    border: '1.5px solid #E5E7EB',
    borderRadius: '10px',
    background: '#FFFFFF',
    color: '#374151',
    fontWeight: '600',
    cursor: 'pointer',
  },
  selectedRole: {
    border: '2px solid #1F6F8B',
    background: '#EAF4F7',
    color: '#1F6F8B',
  },
  submitButton: {
    marginTop: '12px',
    padding: '14px',
    border: 'none',
    borderRadius: '10px',
    background: '#1F6F8B',
    color: '#FFFFFF',
    fontSize: '1rem',
    fontWeight: '700',
  },
  footer: {
    textAlign: 'center',
    marginTop: '24px',
    color: '#6B7280',
  },
  link: {
    color: '#1F6F8B',
    fontWeight: '600',
  },
}
