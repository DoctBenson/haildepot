
'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'
import { ensureUserProfile } from '../../../lib/onboarding'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const DASHBOARD_ROUTES = {
  customer: '/dashboard/customer',
  tradesperson: '/dashboard/tradesperson',
}

export default function AuthCallback() {
  const router = useRouter()
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function handleCallback() {
      try {
        const params = new URLSearchParams(window.location.search)

        const authError =
          params.get('error_description') ||
          params.get('error') ||
          params.get('error_code')

        if (authError) {
          sessionStorage.removeItem('haildepot_oauth_role')

          if (!cancelled) {
            setError(authError)
          }
          return
        }

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser()

        if (userError) {
          throw userError
        }

        if (!user) {
          throw new Error(
            'We could not verify your account. Please try signing in again.'
          )
        }

        const isGoogleOAuth =
          user.app_metadata?.provider === 'google' ||
          user.identities?.some(
            identity => identity.provider === 'google'
          )

        let overrides = {}

        if (isGoogleOAuth) {
          const selectedRole = sessionStorage.getItem(
            'haildepot_oauth_role'
          )

          if (
            selectedRole === 'customer' ||
            selectedRole === 'tradesperson'
          ) {
            overrides.role = selectedRole
          }
        } else {
          sessionStorage.removeItem('haildepot_oauth_role')
        }

        const result = await ensureUserProfile(user, overrides)

        if (result.error) {
          throw new Error(
            `We could not complete your profile setup: ${result.error}`
          )
        }

        if (cancelled) return

        if (result.needsOnboarding) {
          router.replace('/onboarding')
          return
        }

        const destination = DASHBOARD_ROUTES[result.profile?.role]

        if (!destination) {
          throw new Error(
            'Your account has an invalid role. Please contact support.'
          )
        }

        sessionStorage.removeItem('haildepot_oauth_role')
        router.replace(destination)
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message ||
            'Authentication could not be completed. Please try again.'
          )
        }
      }
    }

    handleCallback()

    return () => {
      cancelled = true
    }
  }, [router])

  return (
    <main
      style={{
        maxWidth: '440px',
        margin: '100px auto',
        padding: '24px',
        textAlign: 'center',
      }}
    >
      <h1 style={{ color: '#1F6F8B', marginBottom: '16px' }}>
        Hail Depot
      </h1>

      {error ? (
        <>
          <p role="alert" style={{ color: '#DC2626', marginBottom: '20px' }}>
            {error}
          </p>

          <Link
            href="/login"
            style={{
              display: 'inline-block',
              padding: '12px 20px',
              background: '#1F6F8B',
              color: '#FFFFFF',
              borderRadius: '8px',
              textDecoration: 'none',
              fontWeight: '600',
            }}
          >
            Return to login
          </Link>
        </>
      ) : (
        <p>Verifying your account and preparing your HailDepot profile...</p>
      )}
    </main>
  )
}