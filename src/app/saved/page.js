'use client'

import { useEffect, useState } from 'react'
import { Heart, Search } from 'lucide-react'
import AdaptiveShell from '../../components/dashboard/AdaptiveShell'
import LoggedOutPrompt from '../../components/auth/LoggedOutPrompt'
import TradespersonCard from '../../components/tradespeople/TradespersonCard'
import EmptyState from '../../components/ui/EmptyState'
import Button from '../../components/ui/Button'
import Skeleton from '../../components/ui/Skeleton'
import useCurrentUser from '../../lib/useCurrentUser'
import useSaved from '../../components/saved/SavedProvider'
import { supabase } from '../supabaseClient'

const PROFILE_COLUMNS =
  'id, full_name, trade, location, bio, rate, avatar_url, is_verified, years_experience'

function SavedList() {
  const user = useCurrentUser()
  const { savedIds } = useSaved()
  const [people, setPeople] = useState([])
  const [ratings, setRatings] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const idsKey = Array.from(savedIds).sort().join(',')

  useEffect(() => {
    let cancelled = false
    async function load() {
      const ids = idsKey ? idsKey.split(',') : []
      if (ids.length === 0) {
        setPeople([])
        setLoading(false)
        return
      }
      const { data, error: profileError } = await supabase
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .in('id', ids)
      if (cancelled) return
      if (profileError) {
        console.error('Error fetching saved tradespeople:', profileError)
        setError('We could not load your saved tradespeople. Please try again.')
        setLoading(false)
        return
      }
      setError('')
      setPeople(data || [])
      const { data: reviewRows } = await supabase
        .from('reviews')
        .select('tradesperson_id, rating')
        .in('tradesperson_id', ids)
      if (cancelled) return
      const grouped = {}
      for (const row of reviewRows || []) {
        const entry = grouped[row.tradesperson_id] || { total: 0, count: 0 }
        entry.total += row.rating
        entry.count += 1
        grouped[row.tradesperson_id] = entry
      }
      const averages = {}
      for (const [id, { total, count }] of Object.entries(grouped)) {
        averages[id] = { average: total / count, count }
      }
      setRatings(averages)
      setLoading(false)
    }
    if (user.status === 'member') load()
    return () => {
      cancelled = true
    }
  }, [idsKey, user.status])

  if (loading) {
    return (
      <div style={{ display: 'grid', gap: 16 }} aria-busy="true">
        <Skeleton height={160} />
        <Skeleton height={160} />
      </div>
    )
  }

  if (error) return <p role="alert" style={{ color: 'var(--hd-danger)' }}>{error}</p>

  if (people.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="Nothing saved yet"
        description="Tap the heart on a tradesperson to keep them here for later."
        action={
          <Button href="/tradespeople" icon={Search}>
            Find a tradesperson
          </Button>
        }
      />
    )
  }

  return (
    <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
      {people.map((person) => (
        <TradespersonCard key={person.id} person={person} rating={ratings[person.id]} />
      ))}
    </div>
  )
}

export default function SavedPage() {
  const user = useCurrentUser()

  return (
    <AdaptiveShell title="Saved">
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        {user.status === 'visitor' ? (
          <LoggedOutPrompt
            icon={Heart}
            title="Saved"
            heading="Log in to view your saved tradespeople"
            text="You can save tradespeople you like and find them here whenever you need them."
          />
        ) : (
          <>
            <h1 style={{ margin: '0 0 24px', fontSize: '2rem', fontWeight: 800, color: 'var(--hd-ink)' }}>Saved</h1>
            {user.status === 'loading' ? <Skeleton height={160} /> : <SavedList />}
          </>
        )}
      </div>
    </AdaptiveShell>
  )
}
