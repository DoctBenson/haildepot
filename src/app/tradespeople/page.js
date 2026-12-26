'use client'

import { useEffect, useMemo, useState, Suspense } from 'react'
import { supabase } from '../supabaseClient'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  BadgeCheck,
  Clock3,
  History,
  MapPin,
  Search,
  SearchX,
  Star,
  Wrench,
  X,
} from 'lucide-react'
import AdaptiveShell from '../../components/dashboard/AdaptiveShell'
import TradespersonCard from '../../components/tradespeople/TradespersonCard'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import EmptyState from '../../components/ui/EmptyState'
import Skeleton from '../../components/ui/Skeleton'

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

const AREAS = ['All areas', 'Accra', 'Kasoa']

const SORTS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'experience', label: 'Most experienced' },
]

const PROFILE_COLUMNS =
  'id, full_name, trade, location, bio, rate, avatar_url, is_verified, years_experience'

function detectTrade(query) {
  const q = query.toLowerCase()

  if (
    q.includes('pipe') || q.includes('leak') || q.includes('plumb') ||
    q.includes('water') || q.includes('tap') || q.includes('toilet') ||
    q.includes('drain') || q.includes('cistern') || q.includes('water heater') ||
    q.includes('faucet') || q.includes('bathroom fitting')
  ) return 'Plumber'

  if (
    q.includes('electric') || q.includes('wire') || q.includes('socket') ||
    q.includes('light') || q.includes('switch') || q.includes('power') ||
    q.includes('fault') || q.includes('bulb') || q.includes('wiring')
  ) return 'Electrician'

  if (
    q.includes('mason') || q.includes('masonry') || q.includes('brick') ||
    q.includes('block work') || q.includes('concrete') || q.includes('cement') ||
    q.includes('foundation') || q.includes('plaster')
  ) return 'Mason'

  if (
    q.includes('carpenter') || q.includes('carpentry') || q.includes('woodwork') ||
    q.includes('cabinet') || q.includes('door frame') || q.includes('wooden door') ||
    q.includes('furniture')
  ) return 'Carpenter'

  if (
    q.includes('tiler') || q.includes('tiling') || q.includes('tile') ||
    q.includes('floor tile') || q.includes('wall tile')
  ) return 'Tiler'

  if (
    q.includes('paint') || q.includes('wall') || q.includes('coat') ||
    q.includes('colour') || q.includes('color') ||
    q.includes('painting') || q.includes('repaint')
  ) return 'Painter'

  if (
    q.includes('welder') || q.includes('welding') || q.includes('metalwork') ||
    q.includes('metal work') || q.includes('wrought iron') ||
    q.includes('metal gate') || q.includes('steel gate')
  ) return 'Welder / Metalworker'

  if (
    q.includes('roof') || q.includes('roofer') || q.includes('roofing') ||
    q.includes('roof leak') || q.includes('ceiling leak') || q.includes('gutter')
  ) return 'Roofer'

  if (
    q.includes('pop') || q.includes('plasterboard') ||
    q.includes('false ceiling') || q.includes('suspended ceiling') ||
    q.includes('ceiling installer') || q.includes('ceiling installation')
  ) return 'POP / Ceiling Installer'

  if (
    q.includes('aluminium') || q.includes('aluminum') ||
    q.includes('glass') || q.includes('window frame') ||
    q.includes('sliding window') || q.includes('glass door')
  ) return 'Aluminium / Glass Fabricator'

  return null
}



function ResultsSkeleton() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }} aria-busy="true" aria-label="Loading tradespeople">
      {[1, 2, 3, 4, 5, 6].map((item) => (
        <Card key={item}>
          <div style={{ display: 'flex', gap: '16px', marginBottom: '18px' }}>
            <Skeleton width={72} height={72} style={{ borderRadius: '50%' }} />
            <div style={{ flex: 1 }}>
              <Skeleton width="60%" height={18} style={{ marginBottom: 10 }} />
              <Skeleton width="40%" height={14} />
            </div>
          </div>
          <Skeleton width="45%" height={14} style={{ marginBottom: 10 }} />
          <Skeleton width="70%" height={14} style={{ marginBottom: 10 }} />
          <Skeleton width="100%" height={14} />
        </Card>
      ))}
    </div>
  )
}

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      style={{
        flex: '0 0 auto',
        padding: '8px 16px',
        borderRadius: '999px',
        border: `1.5px solid ${active ? 'var(--hd-primary)' : 'var(--hd-border-strong)'}`,
        background: active ? 'var(--hd-primary)' : 'var(--hd-surface)',
        color: active ? '#fff' : 'var(--hd-text)',
        fontWeight: 700,
        fontSize: '0.88rem',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </button>
  )
}

function TradespeopleContent() {
  const searchParams = useSearchParams()
  const [tradespeople, setTradespeople] = useState([])
  const [ratings, setRatings] = useState({})
  const [workedWith, setWorkedWith] = useState(() => new Set())
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  // The starting trade and search text come from the link that brought the
  // user here (?service=... or ?q=...), worked out once.
  const [trade, setTrade] = useState(() => {
    const service = searchParams.get('service')
    const query = searchParams.get('q')
    if (service && TRADES.includes(service)) return service
    if (query) return detectTrade(query) || 'All'
    return 'All'
  })
  const [search, setSearch] = useState(() => {
    const query = searchParams.get('q')
    return query && !detectTrade(query) ? query : ''
  })
  const [area, setArea] = useState(() => {
    const wanted = searchParams.get('area')
    return AREAS.includes(wanted) ? wanted : 'All areas'
  })
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [minRating, setMinRating] = useState('0')
  const [sort, setSort] = useState('recommended')

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setLoadError('')

      const { data, error } = await supabase
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .eq('role', 'tradesperson')
        .eq('is_available', true)
        .limit(200)

      if (cancelled) return

      if (error) {
        console.error('Error fetching tradespeople:', error)
        setLoadError('We could not load tradespeople. Please check your connection and try again.')
        setTradespeople([])
        setLoading(false)
        return
      }

      const people = data || []
      setTradespeople(people)

      if (people.length > 0) {
        const { data: reviewRows, error: reviewError } = await supabase
          .from('reviews')
          .select('tradesperson_id, rating')
          .in('tradesperson_id', people.map((person) => person.id))

        if (!cancelled) {
          if (reviewError) {
            console.error('Error fetching reviews:', reviewError)
          } else {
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
          }
        }
      }

      // For a signed-in customer, remember who they have already worked with.
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user && !cancelled) {
        const { data: past } = await supabase
          .from('bookings')
          .select('tradesperson_id')
          .eq('customer_id', user.id)
          .eq('status', 'completed')
        if (!cancelled) {
          setWorkedWith(new Set((past || []).map((row) => row.tradesperson_id)))
        }
      }

      if (!cancelled) setLoading(false)
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  const results = useMemo(() => {
    const term = search.trim().toLowerCase()
    const minimum = Number(minRating)

    const list = tradespeople.filter((person) => {
      if (trade !== 'All' && person.trade !== trade) return false
      if (verifiedOnly && !person.is_verified) return false
      if (area !== 'All areas' && !(person.location || '').toLowerCase().includes(area.toLowerCase())) {
        return false
      }
      if (minimum > 0 && (ratings[person.id]?.average ?? 0) < minimum) return false
      if (!term) return true
      return [person.full_name, person.trade, person.location, person.bio].some((value) =>
        value?.toLowerCase().includes(term)
      )
    })

    const averageOf = (person) => ratings[person.id]?.average ?? 0
    const countOf = (person) => ratings[person.id]?.count ?? 0

    list.sort((a, b) => {
      if (sort === 'rating') {
        return averageOf(b) - averageOf(a) || countOf(b) - countOf(a)
      }
      if (sort === 'experience') {
        return (parseInt(b.years_experience, 10) || 0) - (parseInt(a.years_experience, 10) || 0)
      }
      // Recommended: people you have worked with, verified, then best rated.
      return (
        Number(workedWith.has(b.id)) - Number(workedWith.has(a.id)) ||
        Number(Boolean(b.is_verified)) - Number(Boolean(a.is_verified)) ||
        averageOf(b) - averageOf(a) ||
        countOf(b) - countOf(a)
      )
    })

    return list
  }, [tradespeople, ratings, workedWith, trade, search, area, verifiedOnly, minRating, sort])

  const filtersActive =
    trade !== 'All' || search.trim() || area !== 'All areas' || verifiedOnly || minRating !== '0'

  function clearFilters() {
    setTrade('All')
    setSearch('')
    setArea('All areas')
    setVerifiedOnly(false)
    setMinRating('0')
  }

  const selectStyle = {
    padding: '9px 12px',
    border: '1px solid var(--hd-border-strong)',
    borderRadius: 'var(--hd-radius-sm)',
    background: 'var(--hd-surface)',
    color: 'var(--hd-text)',
    fontSize: '0.9rem',
  }

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', width: '100%' }}>
      <h1 style={{ margin: '0 0 6px', color: 'var(--hd-ink)', fontSize: '1.8rem', fontWeight: 800 }}>
        Find a tradesperson
      </h1>
      <p style={{ margin: '0 0 22px', color: 'var(--hd-muted)', fontSize: '0.95rem' }}>
        Verified, reviewed tradespeople in Accra and Kasoa.
      </p>

      <div style={{ position: 'relative', marginBottom: '14px' }}>
        <Search
          size={18}
          aria-hidden="true"
          style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--hd-muted)' }}
        />
        <input
          type="search"
          className="hd-input"
          aria-label="Search by name, trade or area"
          placeholder="Search by name, trade or area"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          style={{ padding: '13px 14px 13px 42px', fontSize: '1rem', borderRadius: 'var(--hd-radius)' }}
        />
      </div>

      <div
        role="group"
        aria-label="Filter by trade"
        style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '10px' }}
      >
        <Chip active={trade === 'All'} onClick={() => setTrade('All')}>
          All trades
        </Chip>
        {TRADES.map((name) => (
          <Chip key={name} active={trade === name} onClick={() => setTrade(name)}>
            {name}
          </Chip>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '20px' }}>
        <select aria-label="Area" value={area} onChange={(event) => setArea(event.target.value)} style={selectStyle}>
          {AREAS.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <select aria-label="Minimum rating" value={minRating} onChange={(event) => setMinRating(event.target.value)} style={selectStyle}>
          <option value="0">Any rating</option>
          <option value="4">4.0 and above</option>
          <option value="4.5">4.5 and above</option>
        </select>
        <select aria-label="Sort by" value={sort} onChange={(event) => setSort(event.target.value)} style={selectStyle}>
          {SORTS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <Chip active={verifiedOnly} onClick={() => setVerifiedOnly((value) => !value)}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <BadgeCheck size={15} aria-hidden="true" />
            Verified only
          </span>
        </Chip>
        {filtersActive && (
          <Button variant="ghost" size="sm" icon={X} onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </div>

      {loading ? (
        <ResultsSkeleton />
      ) : loadError ? (
        <EmptyState
          icon={Clock3}
          title="Something went wrong"
          description={loadError}
          action={<Button onClick={() => window.location.reload()}>Try again</Button>}
        />
      ) : results.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No tradespeople found"
          description={
            filtersActive
              ? 'Try removing a filter or searching for something broader.'
              : 'No tradespeople are available right now. Please check back soon.'
          }
          action={filtersActive ? <Button variant="secondary" onClick={clearFilters}>Clear filters</Button> : null}
        />
      ) : (
        <>
          <p aria-live="polite" style={{ margin: '0 0 14px', color: 'var(--hd-muted)', fontSize: '0.88rem' }}>
            {results.length} tradesperson{results.length === 1 ? '' : 's'}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {results.map((person) => (
              <TradespersonCard
                key={person.id}
                person={person}
                rating={ratings[person.id]}
                workedWithBefore={workedWith.has(person.id)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default function TradespeopleListPage() {
  return (
    <AdaptiveShell title="Tradespeople">
      <Suspense fallback={<ResultsSkeleton />}>
        <TradespeopleContent />
      </Suspense>
    </AdaptiveShell>
  )
}
