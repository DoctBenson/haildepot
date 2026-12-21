'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'
import { useRouter, useSearchParams } from 'next/navigation'
import { use, Suspense } from 'react'
import { Star, AlertTriangle } from 'lucide-react'
import { useToast } from '../../../components/ui/Toast'

function ReviewContent({ params }) {
  const { id } = use(params)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(false)
  const [user, setUser] = useState(null)
  const router = useRouter()
  const toast = useToast()
  const searchParams = useSearchParams()
  const tradespersonId = searchParams.get('tradesperson')
  const [alreadyReviewed, setAlreadyReviewed] = useState(false)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    async function getUser() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
      } else {
        setUser(user)

        const { data: existingReview } = await supabase
          .from('reviews')
          .select('id')
          .eq('booking_id', parseInt(id))
          .maybeSingle()

        if (existingReview) {
          setAlreadyReviewed(true)
        }
      }
    }
    getUser()
  }, [])

  async function handleSubmit() {
    try {
      setLoading(true)

      const { data: existingReview } = await supabase
        .from('reviews')
        .select('id')
        .eq('booking_id', parseInt(id))
        .maybeSingle()

      if (existingReview) {
        setAlreadyReviewed(true)
        return
      }

      setSubmitError('')

      const { error: insertError } = await supabase.from('reviews').insert({
        booking_id: parseInt(id),
        customer_id: user.id,
        tradesperson_id: tradespersonId,
        rating,
        comment
      })

      if (insertError) {
        console.error('Failed to save review:', insertError)
        setSubmitError(
          insertError.code === '23505'
            ? 'You have already reviewed this booking.'
            : `Your review could not be saved: ${insertError.message}`
        )
        return
      }

      toast.success('Thank you! Your review has been submitted.')

      router.push('/dashboard/customer')
    } catch (error) {
      console.error(error)
      toast.error('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (alreadyReviewed) {
    return (
      <div
        style={{
          maxWidth: '500px',
          margin: '80px auto',
          padding: '30px',
          background: 'white',
          border: '1px solid #E5E7EB',
          borderRadius: '16px',
          textAlign: 'center',
        }}
      >
        <h2
          style={{
            color: '#10B981',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          <Star size={20} aria-hidden="true" />
          Review Already Submitted
        </h2>

        <p style={{ color: '#6B7280', marginBottom: '24px' }}>
          You have already reviewed this completed job.
          Thank you for your feedback!
        </p>

        <button
          onClick={() => router.push('/dashboard/customer')}
          style={{
            background: '#1F6F8B',
            color: 'white',
            border: 'none',
            borderRadius: '10px',
            padding: '12px 24px',
            cursor: 'pointer',
            fontWeight: '700',
          }}
        >
          Back to Dashboard
        </button>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '500px', margin: '60px auto', padding: '20px' }}>
      <h1 style={{ color: '#1F6F8B', marginBottom: '8px', fontWeight: '800' }}>Hail Depot</h1>
      <h2 style={{ marginBottom: '24px' }}>Leave a Review</h2>

      <div style={{ marginBottom: '24px' }}>
        <p style={{ fontWeight: '600', marginBottom: '12px', color: '#0B1F2A' }}>Rating</p>
        <div style={{ display: 'flex', gap: '8px' }}>
          {[1, 2, 3, 4, 5].map(star => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
              aria-pressed={rating === star}
              style={{
                background: 'none',
                border: 'none',
                padding: '4px',
                cursor: 'pointer',
                color: star <= rating ? '#F59E0B' : '#D1D5DB',
                transition: 'color 0.2s',
              }}
            >
              <Star
                size={32}
                fill={star <= rating ? '#F59E0B' : 'none'}
                color={star <= rating ? '#F59E0B' : '#D1D5DB'}
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <p style={{ fontWeight: '600', marginBottom: '12px', color: '#0B1F2A' }}>Comment</p>
        <textarea
          placeholder="How was the service? What did they do well?"
          value={comment}
          onChange={e => setComment(e.target.value)}
          rows={4}
          style={{ width: '100%', padding: '12px', border: '1.5px solid #e5e7eb', borderRadius: '12px', fontSize: '0.95rem', resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box' }}
        />
      </div>

      {submitError && (
        <p
          role="alert"
          style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#B91C1C', background: '#FEE2E2', borderRadius: '8px', padding: '12px', marginBottom: '16px', fontSize: '0.9rem' }}
        >
          <AlertTriangle size={16} aria-hidden="true" />
          {submitError}
        </p>
      )}

      <button
        onClick={handleSubmit}
        disabled={loading}
        style={{ width: '100%', padding: '14px', background: '#1F6F8B', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '700', cursor: 'pointer', fontSize: '1rem' }}
      >
        {loading ? 'Submitting...' : 'Submit Review'}
      </button>
    </div>
  )
}

export default function ReviewPage({ params }) {
  return (
    <Suspense fallback={<p style={{ padding: '40px' }}>Loading...</p>}>
      <ReviewContent params={params} />
    </Suspense>
  )
}