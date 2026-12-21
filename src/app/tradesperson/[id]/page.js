'use client'

import { use, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  BadgeCheck,
  Camera,
  CircleCheck,
  CircleX,
  Clock3,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  Star,
  UserX,
  Wallet,
  Wrench,
} from 'lucide-react'
import { supabase } from '../../supabaseClient'
import AdaptiveShell from '../../../components/dashboard/AdaptiveShell'
import Badge from '../../../components/ui/Badge'
import Button from '../../../components/ui/Button'
import Card from '../../../components/ui/Card'
import EmptyState from '../../../components/ui/EmptyState'
import Field from '../../../components/ui/Field'
import Skeleton from '../../../components/ui/Skeleton'
import { useToast } from '../../../components/ui/Toast'

const PROFILE_COLUMNS =
  'id, role, full_name, trade, location, bio, rate, avatar_url, is_verified, is_available, years_experience, response_time, warranty, jobs_completed, phone'

function Stat({ icon: Icon, value, label }) {
  return (
    <div style={{ background: 'var(--hd-bg)', borderRadius: 'var(--hd-radius)', padding: '14px', textAlign: 'center' }}>
      <p style={{ margin: '0 0 4px', fontSize: '1.25rem', fontWeight: 800, color: 'var(--hd-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
        {Icon && <Icon size={18} aria-hidden="true" />}
        {value}
      </p>
      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--hd-muted)' }}>{label}</p>
    </div>
  )
}

function ProfileSkeleton() {
  return (
    <div style={{ maxWidth: '760px', margin: '0 auto' }} aria-busy="true" aria-label="Loading profile">
      <Card>
        <div style={{ display: 'flex', gap: '20px', marginBottom: '24px' }}>
          <Skeleton width={104} height={104} style={{ borderRadius: '50%' }} />
          <div style={{ flex: 1 }}>
            <Skeleton width="50%" height={24} style={{ marginBottom: 12 }} />
            <Skeleton width="30%" height={16} style={{ marginBottom: 10 }} />
            <Skeleton width="40%" height={16} />
          </div>
        </div>
        <Skeleton width="100%" height={90} />
      </Card>
    </div>
  )
}

function ProfileContent({ id }) {
  const toast = useToast()
  const [tradesperson, setTradesperson] = useState(null)
  const [state, setState] = useState('loading') // loading | ready | missing
  const [reviews, setReviews] = useState([])
  const [currentUser, setCurrentUser] = useState(null)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [uploading, setUploading] = useState(false)

  const [bio, setBio] = useState('')
  const [rate, setRate] = useState('')
  const [yearsExperience, setYearsExperience] = useState('')
  const [responseTime, setResponseTime] = useState('')
  const [warranty, setWarranty] = useState('')

  const fillForm = useCallback((profile) => {
    setBio(profile?.bio || '')
    setRate(profile?.rate || '')
    setYearsExperience(profile?.years_experience || '')
    setResponseTime(profile?.response_time || '')
    setWarranty(profile?.warranty || '')
  }, [])

  useEffect(() => {
    let cancelled = false

    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      const { data: profile, error } = await supabase
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .eq('id', id)
        .maybeSingle()

      if (cancelled) return

      setCurrentUser(user)

      if (error || !profile || profile.role !== 'tradesperson') {
        if (error) console.error('Failed to load profile:', error)
        setState('missing')
        return
      }

      setTradesperson(profile)
      fillForm(profile)
      setState('ready')

      const { data: reviewData } = await supabase
        .from('reviews')
        .select('rating, comment, created_at')
        .eq('tradesperson_id', id)
        .order('created_at', { ascending: false })

      if (!cancelled) setReviews(reviewData || [])
    }

    load()
    return () => {
      cancelled = true
    }
  }, [id, fillForm])

  const isOwner = currentUser?.id === id

  async function handleSaveProfile() {
    if (saving) return
    setSaving(true)
    setSaveError('')

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          bio,
          rate,
          years_experience: yearsExperience,
          response_time: responseTime,
          warranty,
        })
        .eq('id', id)
        .select(PROFILE_COLUMNS)
        .single()

      if (error) throw error

      setTradesperson(data)
      fillForm(data)
      setEditing(false)
      toast.success('Profile updated.')
    } catch (error) {
      console.error('Failed to save profile:', error)
      setSaveError('Could not save your changes. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  async function handlePhotoUpload(event) {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      toast.error('Please choose an image smaller than 5 MB.')
      return
    }

    setUploading(true)
    const fileExt = file.name.split('.').pop()
    const fileName = `${id}/${id}.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('profiles')
      .upload(fileName, file, { upsert: true })

    if (uploadError) {
      console.error('Photo upload failed:', uploadError)
      toast.error('Your photo could not be uploaded. Please try again.')
      setUploading(false)
      return
    }

    const { data } = supabase.storage.from('profiles').getPublicUrl(fileName)
    // A changing query string makes browsers show the new photo straight away.
    const url = `${data.publicUrl}?v=${Date.now()}`
    const { error: updateError } = await supabase.from('profiles').update({ avatar_url: url }).eq('id', id)

    if (updateError) {
      console.error('Saving photo link failed:', updateError)
      toast.error('Your photo was uploaded but could not be saved. Please try again.')
    } else {
      setTradesperson((current) => ({ ...current, avatar_url: url }))
      toast.success('Photo updated.')
    }
    setUploading(false)
  }

  if (state === 'loading') return <ProfileSkeleton />

  if (state === 'missing') {
    return (
      <div style={{ maxWidth: '560px', margin: '40px auto' }}>
        <EmptyState
          icon={UserX}
          title="Tradesperson not found"
          description="This profile does not exist or is no longer available."
          action={<Button href="/tradespeople">Browse tradespeople</Button>}
        />
      </div>
    )
  }

  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
    : null

  return (
    <div style={{ maxWidth: '760px', margin: '0 auto', width: '100%' }}>
      <Card style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '22px', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '0 0 auto' }}>
            {tradesperson.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={tradesperson.avatar_url}
                alt={tradesperson.full_name}
                style={{ width: '104px', height: '104px', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--hd-primary-soft)' }}
              />
            ) : (
              <div
                aria-hidden="true"
                style={{
                  width: '104px',
                  height: '104px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, var(--hd-primary), var(--hd-ink))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '2.6rem',
                  fontWeight: 800,
                  color: 'white',
                }}
              >
                {tradesperson.full_name?.charAt(0)}
              </div>
            )}
            {isOwner && (
              <label
                title="Change photo"
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 0,
                  background: 'var(--hd-primary)',
                  borderRadius: '50%',
                  width: '34px',
                  height: '34px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: uploading ? 'wait' : 'pointer',
                  color: 'white',
                  border: '2px solid white',
                }}
              >
                <Camera size={16} aria-hidden="true" />
                <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
                  Change photo
                </span>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} disabled={uploading} style={{ display: 'none' }} />
              </label>
            )}
          </div>

          <div style={{ flex: 1, minWidth: '220px' }}>
            <h1 style={{ margin: '0 0 8px', color: 'var(--hd-ink)', fontSize: '1.7rem', fontWeight: 800, overflowWrap: 'anywhere' }}>
              {tradesperson.full_name}
            </h1>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
              <Badge tone="primary">{tradesperson.trade}</Badge>
              {tradesperson.is_verified && (
                <Badge tone="success" icon={BadgeCheck}>
                  Verified
                </Badge>
              )}
              <Badge tone={tradesperson.is_available ? 'success' : 'danger'} icon={tradesperson.is_available ? CircleCheck : CircleX}>
                {tradesperson.is_available ? 'Available' : 'Busy'}
              </Badge>
            </div>

            {tradesperson.location && (
              <p style={{ margin: '0 0 6px', display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--hd-muted)', fontSize: '0.92rem' }}>
                <MapPin size={15} aria-hidden="true" />
                {tradesperson.location}
              </p>
            )}

            {avgRating ? (
              <p style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--hd-ink)', fontWeight: 700 }}>
                <Star size={16} fill="#F59E0B" color="#F59E0B" aria-hidden="true" />
                {avgRating}
                <span style={{ color: 'var(--hd-muted)', fontWeight: 400 }}>
                  ({reviews.length} review{reviews.length === 1 ? '' : 's'})
                </span>
              </p>
            ) : (
              <p style={{ margin: 0, color: 'var(--hd-muted)', fontSize: '0.92rem' }}>No reviews yet</p>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '12px', marginBottom: '24px' }}>
          {tradesperson.years_experience && <Stat icon={Wrench} value={tradesperson.years_experience} label="Years experience" />}
          {tradesperson.jobs_completed > 0 && <Stat icon={CircleCheck} value={tradesperson.jobs_completed} label="Jobs done" />}
          {tradesperson.response_time && <Stat icon={Clock3} value={tradesperson.response_time} label="Response time" />}
        </div>

        <div style={{ background: 'var(--hd-primary-soft)', borderRadius: 'var(--hd-radius)', padding: '16px', marginBottom: '22px' }}>
          {editing ? (
            <Field id="profile-rate" label="Your rate" placeholder="For example: GHS 150/hr" value={rate} onChange={(event) => setRate(event.target.value)} />
          ) : (
            <p style={{ margin: 0, fontWeight: 800, color: 'var(--hd-ink)', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Wallet size={18} aria-hidden="true" />
              {tradesperson.rate || 'Rate not set'}
            </p>
          )}
        </div>

        <div style={{ marginBottom: '22px' }}>
          <h2 style={{ margin: '0 0 10px', color: 'var(--hd-ink)', fontSize: '1.1rem' }}>About</h2>
          {editing ? (
            <Field
              id="profile-bio"
              as="textarea"
              label="About you"
              placeholder="Tell customers about yourself and the work you do"
              rows={4}
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              style={{ resize: 'vertical', fontFamily: 'inherit' }}
            />
          ) : (
            <p style={{ margin: 0, color: 'var(--hd-text)', lineHeight: 1.7 }}>
              {tradesperson.bio || 'No bio added yet.'}
            </p>
          )}
        </div>

        {(tradesperson.warranty || editing) && (
          <div style={{ marginBottom: '22px' }}>
            {editing ? (
              <Field id="profile-warranty" label="Warranty" placeholder="For example: 3 months warranty on all work" value={warranty} onChange={(event) => setWarranty(event.target.value)} />
            ) : (
              <>
                <h2 style={{ margin: '0 0 10px', color: 'var(--hd-ink)', fontSize: '1.1rem' }}>Warranty</h2>
                <p style={{ margin: 0, color: 'var(--hd-text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldCheck size={16} aria-hidden="true" />
                  {tradesperson.warranty}
                </p>
              </>
            )}
          </div>
        )}

        {editing && (
          <>
            <Field id="profile-years" label="Years of experience" placeholder="For example: 8" value={yearsExperience} onChange={(event) => setYearsExperience(event.target.value)} />
            <Field id="profile-response" label="Response time" placeholder="For example: Within 1 hour" value={responseTime} onChange={(event) => setResponseTime(event.target.value)} />
          </>
        )}

        {saveError && (
          <p role="alert" className="hd-field-error" style={{ marginBottom: '14px' }}>
            <AlertTriangle size={15} aria-hidden="true" /> {saveError}
          </p>
        )}

        {isOwner ? (
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {editing ? (
              <>
                <Button onClick={handleSaveProfile} loading={saving} style={{ flex: 1 }}>
                  Save changes
                </Button>
                <Button
                  variant="secondary"
                  disabled={saving}
                  onClick={() => {
                    fillForm(tradesperson)
                    setSaveError('')
                    setEditing(false)
                  }}
                >
                  Cancel
                </Button>
              </>
            ) : (
              <>
                <Button icon={Pencil} onClick={() => setEditing(true)}>
                  Edit profile
                </Button>
                {!tradesperson.is_verified && (
                  <Button href="/dashboard/verification" variant="secondary" icon={BadgeCheck}>
                    Get verified
                  </Button>
                )}
              </>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <Button href={`/book/${id}`} size="lg">
              Book now
            </Button>

            {tradesperson.phone && (
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <Button href={`tel:${tradesperson.phone}`} variant="secondary" icon={Phone} style={{ flex: 1 }}>
                  Call
                </Button>
                <a
                  href={`https://wa.me/${tradesperson.phone.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hd-btn hd-btn-md"
                  style={{ flex: 1, background: '#25D366', color: 'white' }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M20.52 3.48A11.8 11.8 0 0 0 12.05 0C5.5 0 .17 5.33.17 11.88c0 2.09.55 4.13 1.59 5.93L.07 24l6.34-1.66a11.9 11.9 0 0 0 5.64 1.43h.01c6.55 0 11.88-5.33 11.88-11.88 0-3.17-1.23-6.15-3.42-8.41ZM12.06 21.7a9.8 9.8 0 0 1-4.99-1.37l-.36-.21-3.76.99 1-3.66-.24-.38a9.79 9.79 0 1 1 8.35 4.63Zm5.37-7.33c-.29-.15-1.72-.85-1.99-.95-.27-.1-.46-.15-.65.15-.19.29-.75.95-.92 1.14-.17.19-.34.22-.63.07-.29-.15-1.22-.45-2.32-1.43-.86-.77-1.44-1.72-1.61-2.01-.17-.29-.02-.45.13-.6.13-.13.29-.34.44-.51.15-.17.19-.29.29-.49.1-.19.05-.37-.02-.51-.07-.15-.65-1.57-.89-2.15-.23-.56-.47-.49-.65-.5h-.56c-.19 0-.51.07-.78.37-.27.29-1.02 1-1.02 2.43s1.05 2.82 1.19 3.02c.15.19 2.06 3.15 4.99 4.41.7.3 1.25.48 1.68.61.71.23 1.36.2 1.87.12.57-.08 1.72-.7 1.96-1.38.24-.68.24-1.26.17-1.38-.07-.12-.27-.19-.56-.34Z" />
                  </svg>
                  WhatsApp
                </a>
              </div>
            )}
          </div>
        )}
      </Card>

      <Card>
        <h2 style={{ margin: '0 0 16px', color: 'var(--hd-ink)', fontSize: '1.1rem' }}>
          Reviews {reviews.length > 0 && `(${reviews.length})`}
        </h2>
        {reviews.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--hd-muted)' }}>
            No reviews yet. Reviews come from customers who completed a job with this tradesperson.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {reviews.map((review, index) => (
              <div key={index} style={{ background: 'var(--hd-bg)', borderRadius: 'var(--hd-radius)', padding: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', alignItems: 'center', marginBottom: '6px' }}>
                  <p style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '3px' }} aria-label={`${review.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={16}
                        fill={star <= review.rating ? '#F59E0B' : 'none'}
                        color={star <= review.rating ? '#F59E0B' : '#D1D5DB'}
                        aria-hidden="true"
                      />
                    ))}
                  </p>
                  {review.created_at && (
                    <span style={{ color: 'var(--hd-muted)', fontSize: '0.8rem' }}>
                      {new Date(review.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  )}
                </div>
                {review.comment && (
                  <p style={{ margin: 0, color: 'var(--hd-text)', fontSize: '0.92rem' }}>{review.comment}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

export default function TradespersonProfile({ params }) {
  const { id } = use(params)

  return (
    <AdaptiveShell title="Profile">
      <ProfileContent id={id} />
    </AdaptiveShell>
  )
}
