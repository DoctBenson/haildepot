'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Search, Wrench, X } from 'lucide-react'
import { supabase } from '../supabaseClient'
import { ensureUserProfile } from '../../lib/onboarding'
import { resolveDestination } from '../../lib/returnTo'
import { signOutToExplore } from '../../lib/session'
import { TRADE_LIST } from '../../lib/trades'
import { WELCOME_KEY } from '../../components/explore/WelcomeSheet'
import Button from '../../components/ui/Button'
import Skeleton from '../../components/ui/Skeleton'

const AREAS = ['Accra', 'Kasoa']

// Latest birth date allowed (18 years ago today), as YYYY-MM-DD.
function latestBirthDate() {
  const date = new Date()
  date.setFullYear(date.getFullYear() - 18)
  return date.toISOString().slice(0, 10)
}

function isAdult(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= '1900-01-01' && value <= latestBirthDate()
}

function splitName(full) {
  const parts = String(full || '').trim().split(/\s+/).filter(Boolean)
  return { first: parts[0] || '', last: parts.slice(1).join(' ') }
}

// Two steps, like the flow people know from other apps:
// 1. "Let's create your account" (details), 2. "Everyone belongs here"
// (community commitment). The profile is only created after step 2.
export default function OnboardingPage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [step, setStep] = useState('details')
  const [firstName, setFirstName] = useState('')
  const [surname, setSurname] = useState('')
  const [dob, setDob] = useState('')
  const [phone, setPhone] = useState('')
  const [location, setLocation] = useState('')
  const [role, setRole] = useState('')
  const [trade, setTrade] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function init() {
      try {
        const {
          data: { user: authUser },
          error: authError,
        } = await supabase.auth.getUser()
        if (authError) throw authError
        if (!authUser) {
          router.replace('/account')
          return
        }
        if (cancelled) return
        setUser(authUser)

        const metadata = authUser.user_metadata || {}
        let oauthRole = ''
        try {
          oauthRole = sessionStorage.getItem('haildepot_oauth_role') || ''
        } catch {
          oauthRole = ''
        }

        const result = await ensureUserProfile(authUser, { role: oauthRole })
        if (result.error) throw new Error(`We could not load your profile: ${result.error}`)
        if (cancelled) return

        if (!result.needsOnboarding) {
          sessionStorage.removeItem('haildepot_oauth_role')
          router.replace(resolveDestination(result.profile?.role))
          return
        }

        const name = splitName(metadata.full_name || metadata.name)
        setFirstName(name.first)
        setSurname(name.last)
        setPhone(String(metadata.phone || '').trim())
        setLocation(String(metadata.location || '').trim())
        const knownRole = [oauthRole, metadata.role].find((value) => value === 'customer' || value === 'tradesperson')
        setRole(knownRole || '')
        setTrade(String(metadata.trade || '').trim())
      } catch (err) {
        if (!cancelled) setError(err.message || 'We could not prepare your profile. Please try again.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    init()
    return () => {
      cancelled = true
    }
  }, [router])

  function onDetails(event) {
    event.preventDefault()
    setError('')
    if (!firstName.trim() || !surname.trim() || !phone.trim() || !location || !role || !dob) {
      setError('Please complete all required fields.')
      return
    }
    if (!isAdult(dob)) {
      setError('You must be 18 or older to use HailDepot.')
      return
    }
    if (role === 'tradesperson' && !TRADE_LIST.some((item) => item.name === trade)) {
      setError('Please select your trade.')
      return
    }
    setStep('commitment')
  }

  async function onAgree() {
    if (saving || !user) return
    setSaving(true)
    setError('')
    try {
      // Date of birth goes to a private table. A duplicate means it was saved
      // on an earlier attempt, which is fine.
      const { error: dobError } = await supabase.from('private_details').insert({ date_of_birth: dob })
      if (dobError && dobError.code !== '23505') {
        throw new Error(
          /age_requirement/.test(dobError.message)
            ? 'You must be 18 or older to use HailDepot.'
            : 'We could not save your date of birth. Please try again.'
        )
      }

      const result = await ensureUserProfile(user, {
        full_name: `${firstName.trim()} ${surname.trim()}`,
        phone: phone.trim(),
        location,
        role,
        trade: role === 'tradesperson' ? trade : '',
      })
      if (result.error) throw new Error(`Profile creation failed: ${result.error}`)
      if (result.needsOnboarding || !result.profile) {
        throw new Error('Your profile is incomplete. Please check your details and try again.')
      }
      try {
        sessionStorage.removeItem('haildepot_oauth_role')
        localStorage.setItem(WELCOME_KEY, result.profile.role)
      } catch {
        // The welcome message is a nicety; ignore storage problems.
      }
      router.replace(resolveDestination(result.profile.role))
    } catch (err) {
      setError(err.message || 'We could not save your profile. Please try again.')
      setStep('details')
      setSaving(false)
    }
  }

  async function cancelSignup() {
    await signOutToExplore()
  }

  if (loading) {
    return (
      <div className="hd-sheet">
        <div className="hd-sheet-body" aria-busy="true">
          <Skeleton height={32} width="70%" style={{ margin: '0 auto 24px' }} />
          <Skeleton height={60} style={{ marginBottom: 12 }} />
          <Skeleton height={60} />
        </div>
      </div>
    )
  }

  if (step === 'commitment') {
    return (
      <div className="hd-sheet">
        <button type="button" className="hd-sheet-back" aria-label="Back" onClick={() => setStep('details')} disabled={saving}>
          <ArrowLeft size={24} aria-hidden="true" />
        </button>
        <div className="hd-sheet-body hd-commit">
          <div className="hd-sheet-logo">Hail Depot</div>
          <h1>Everyone belongs here</h1>
          <p>When you join HailDepot, we ask you to agree to our Community Commitment:</p>
          <p className="hd-commit-quote">
            I will treat everyone in the community with respect and without judgement or bias, and I will be honest in
            everything I do on HailDepot.
          </p>
          {error && <p role="alert" className="hd-sheet-error">{error}</p>}
          <Button size="lg" loading={saving} onClick={onAgree} style={{ width: '100%', marginTop: 24 }}>
            Agree and continue
          </Button>
          <button type="button" className="hd-sheet-decline" onClick={cancelSignup} disabled={saving}>
            Decline
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="hd-sheet">
      <button type="button" className="hd-sheet-back" aria-label="Cancel sign-up" onClick={cancelSignup}>
        <ArrowLeft size={24} aria-hidden="true" />
      </button>
      <button type="button" className="hd-sheet-close" aria-label="Cancel sign-up" onClick={cancelSignup}>
        <X size={24} aria-hidden="true" />
      </button>

      <form className="hd-sheet-body hd-onboard" onSubmit={onDetails} noValidate>
        <h1>Let&apos;s create your account</h1>
        <p className="hd-sheet-sub">We need a few details so tradespeople and customers know who they are dealing with.</p>

        {error && <p role="alert" className="hd-sheet-error" style={{ marginBottom: 12 }}>{error}</p>}

        <h2>Your name</h2>
        <div className="hd-group">
          <label className="hd-group-field">
            <span>First name</span>
            <input value={firstName} onChange={(event) => setFirstName(event.target.value)} autoComplete="given-name" />
          </label>
          <label className="hd-group-field">
            <span>Surname</span>
            <input value={surname} onChange={(event) => setSurname(event.target.value)} autoComplete="family-name" />
          </label>
        </div>

        <h2>Date of birth</h2>
        <div className="hd-group">
          <label className="hd-group-field">
            <span>Date of birth</span>
            <input
              type="date"
              value={dob}
              onChange={(event) => setDob(event.target.value)}
              min="1900-01-01"
              max={latestBirthDate()}
              autoComplete="bday"
            />
          </label>
        </div>
        <p className="hd-hint">You must be 18 or older. Your date of birth is private and is never shown to anyone.</p>

        <h2>Email</h2>
        <div className="hd-group">
          <label className="hd-group-field is-locked">
            <span>Email</span>
            <input value={user?.email || ''} readOnly />
          </label>
        </div>

        <h2>Phone number</h2>
        <div className="hd-group">
          <label className="hd-group-field">
            <span>Phone</span>
            <input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" />
          </label>
        </div>
        <p className="hd-hint">Used so tradespeople and customers can reach each other about a job.</p>

        <h2>Your area</h2>
        <div className="hd-group">
          <label className="hd-group-field">
            <span>Area</span>
            <select value={location} onChange={(event) => setLocation(event.target.value)}>
              <option value="">Select your area</option>
              {AREAS.map((area) => (
                <option key={area} value={area}>{area}</option>
              ))}
            </select>
          </label>
        </div>

        <h2>I want to</h2>
        <div className="hd-role-pick">
          <button type="button" className={role === 'customer' ? 'is-selected' : ''} onClick={() => { setRole('customer'); setTrade('') }}>
            <Search size={22} aria-hidden="true" />
            Find a tradesperson
          </button>
          <button type="button" className={role === 'tradesperson' ? 'is-selected' : ''} onClick={() => setRole('tradesperson')}>
            <Wrench size={22} aria-hidden="true" />
            Offer trade services
          </button>
        </div>

        {role === 'tradesperson' && (
          <>
            <h2>Your trade</h2>
            <div className="hd-group">
              <label className="hd-group-field">
                <span>Trade</span>
                <select value={trade} onChange={(event) => setTrade(event.target.value)}>
                  <option value="">Select your trade</option>
                  {TRADE_LIST.map((item) => (
                    <option key={item.name} value={item.name}>{item.name}</option>
                  ))}
                </select>
              </label>
            </div>
          </>
        )}

        <p className="hd-hint" style={{ marginTop: 20 }}>
          By selecting Agree and continue, you confirm that the details above are true.
        </p>
        <Button type="submit" size="lg" style={{ width: '100%', marginTop: 8 }}>
          Agree and continue
        </Button>
      </form>
    </div>
  )
}
