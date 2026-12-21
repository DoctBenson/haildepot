
'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { ensureUserProfile } from '../../lib/onboarding'
import { readNextFromUrl, registerHref, rememberNext, resolveDestination } from '../../lib/returnTo'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { UserRound, Wrench, Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [selectedRole, setSelectedRole] = useState('')

  const [next, setNext] = useState('')

  const router = useRouter()

  // Remember the page the visitor wanted, so we can return them to it.
  useEffect(() => {
    const timer = setTimeout(() => {
      const prefill = new URLSearchParams(window.location.search).get('email')
      if (prefill) setEmail(prefill.slice(0, 254))
      const wanted = readNextFromUrl()
      if (wanted) {
        rememberNext(wanted)
        setNext(wanted)
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [])

  async function handleLogin(event) {
    event.preventDefault()

    if (loading) return

    setError('')
    setLoading(true)

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        })

      if (loginError) {
        setError(loginError.message)
        return
      }

      if (!data.user) {
        setError('Login could not be completed. Please try again.')
        return
      }

      const result = await ensureUserProfile(data.user)

      if (result.error) {
        setError(`We could not load your profile: ${result.error}`)
        return
      }

      if (result.needsOnboarding) {
        router.replace('/onboarding')
        return
      }

      const destination = resolveDestination(result.profile?.role)

      if (!destination) {
        setError('Your account has an invalid role. Please contact support.')
        return
      }

      router.replace(destination)
    } catch (err) {
      setError(err.message || 'An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleGoogleLogin() {
    if (loading) return

    setError('')

    if (!selectedRole) {
      setError('Please select whether you are a customer or tradesperson before continuing with Google.')
      return
    }

    setLoading(true)

    try {
      sessionStorage.setItem('haildepot_oauth_role', selectedRole)

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      })

      if (oauthError) {
        sessionStorage.removeItem('haildepot_oauth_role')
        setError(oauthError.message)
      }
    } catch (err) {
      sessionStorage.removeItem('haildepot_oauth_role')
      setError(err.message || 'Google sign-in could not be started. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: '400px', margin: '80px auto', padding: '20px' }}>
      <h1 style={{ color: '#1F6F8B', marginBottom: '8px' }}>
        Hail Depot
      </h1>

      <h2 style={{ marginBottom: '24px' }}>
        Welcome back
      </h2>

      {error && (
        <p role="alert" style={{ color: '#DC2626', marginBottom: '16px' }}>
          {error}
        </p>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '12px',
          marginBottom: '24px',
        }}
      >
        <button
          type="button"
          disabled={loading}
          onClick={() => setSelectedRole('customer')}
          style={{
            padding: '14px',
            borderRadius: '10px',
            border: selectedRole === 'customer'
              ? '2px solid #1F6F8B'
              : '1px solid #E5E7EB',
            background: selectedRole === 'customer' ? '#EAF4F7' : 'white',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontWeight: '700',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <UserRound size={20} strokeWidth={2} />
            Customer
          </span>
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={() => setSelectedRole('tradesperson')}
          style={{
            padding: '14px',
            borderRadius: '10px',
            border: selectedRole === 'tradesperson'
              ? '2px solid #1F6F8B'
              : '1px solid #E5E7EB',
            background: selectedRole === 'tradesperson' ? '#EAF4F7' : 'white',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontWeight: '700',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Wrench size={20} strokeWidth={2} />
            Tradesperson
          </span>
        </button>
      </div>

      <form
        onSubmit={handleLogin}
        style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
      >
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={event => setEmail(event.target.value)}
          autoComplete="email"
          required
          disabled={loading}
          style={{
            padding: '12px',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '1rem',
          }}
        />

        <div style={{ position: 'relative' }}>
          <input
            type={showPassword ? 'text' : 'password'}
            placeholder="Password"
            value={password}
            onChange={event => setPassword(event.target.value)}
            autoComplete="current-password"
            required
            disabled={loading}
            style={{
              width: '100%',
              padding: '12px',
              paddingRight: '48px',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '1rem',
              boxSizing: 'border-box',
            }}
          />

          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            disabled={loading}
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
            {showPassword
              ? <EyeOff size={20} strokeWidth={2} />
              : <Eye size={20} strokeWidth={2} />}
          </button>
        </div>

        <div style={{ textAlign: 'right', marginTop: '-4px' }}>
          <Link
            href="/forgot-password"
            style={{ color: '#1F6F8B', fontSize: '0.9rem', fontWeight: 600, textDecoration: 'none' }}
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '12px',
            background: loading ? '#6B7280' : '#1F6F8B',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontWeight: '600',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '1rem',
          }}
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>

      <div style={{ textAlign: 'center', margin: '16px 0', color: '#6B7280' }}>
        or
      </div>

      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={loading}
        style={{
          width: '100%',
          padding: '12px',
          background: 'white',
          border: '1.5px solid #e5e7eb',
          borderRadius: '8px',
          fontWeight: '600',
          cursor: loading ? 'not-allowed' : 'pointer',
          fontSize: '1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
        }}
      >
        <img
          src="https://www.google.com/favicon.ico"
          width="20"
          height="20"
          alt=""
        />
        {loading ? 'Please wait...' : 'Continue with Google'}
      </button>

      <p style={{ marginTop: '20px', textAlign: 'center', color: '#6B7280' }}>
        Don&apos;t have an account?{' '}
        <Link href={registerHref(next)} style={{ color: '#1F6F8B' }}>
          Sign up
        </Link>
      </p>
    </div>
  )
}
