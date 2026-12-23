'use client'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Compass, LayoutDashboard, Search, Wrench } from 'lucide-react'
import { supabase } from './supabaseClient'
import { registerHref, dashboardFor } from '../lib/returnTo'
import { TRADE_LIST } from '../lib/trades'
import useCurrentUser from '../lib/useCurrentUser'
import Button from '../components/ui/Button'
import Skeleton from '../components/ui/Skeleton'
import WelcomeSheet from '../components/explore/WelcomeSheet'
import TradespersonTile from '../components/explore/TradespersonTile'
import './globals.css'

const PROFILE_COLUMNS = 'id, full_name, trade, location, bio, rate, avatar_url, is_verified, years_experience'

function Row({ title, href, people, ratings }) {
  return (
    <section className="hd-row">
      <div className="hd-row-head">
        <h2>{title}</h2>
        <Link href={href} className="hd-row-arrow" aria-label={`See all: ${title}`}>
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
      <div className="hd-row-scroll">
        {people.map((person) => (
          <TradespersonTile key={person.id} person={person} rating={ratings[person.id]} />
        ))}
      </div>
    </section>
  )
}

export default function Home() {
  const router = useRouter()
  const user = useCurrentUser()
  const [query, setQuery] = useState('')
  const [people, setPeople] = useState([])
  const [ratings, setRatings] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function load() {
      const { data, error } = await supabase
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .eq('role', 'tradesperson')
        .eq('is_available', true)
        .order('is_verified', { ascending: false })
        .limit(60)

      if (cancelled) return

      if (error) {
        console.error('Failed to load tradespeople:', error)
        setLoading(false)
        return
      }

      const list = data || []
      setPeople(list)

      if (list.length > 0) {
        const { data: reviewRows } = await supabase
          .from('reviews')
          .select('tradesperson_id, rating')
          .in('tradesperson_id', list.map((person) => person.id))

        if (!cancelled) {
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

      if (!cancelled) setLoading(false)
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  // One row per trade that has people, plus an "Available now" row on top.
  const rows = useMemo(() => {
    const result = []
    if (people.length > 0) {
      result.push({ key: 'now', title: 'Available now', href: '/tradespeople', people: people.slice(0, 12) })
    }
    for (const trade of TRADE_LIST) {
      const match = people.filter((person) => person.trade === trade.name)
      if (match.length > 0) {
        result.push({
          key: trade.name,
          title: trade.plural,
          href: `/tradespeople?service=${encodeURIComponent(trade.name)}`,
          people: match,
        })
      }
    }
    return result
  }, [people])

  function goSearch(event) {
    event.preventDefault()
    const term = query.trim()
    router.push(term ? `/tradespeople?q=${encodeURIComponent(term)}` : '/tradespeople')
  }

  const dashboard = user.status === 'member' ? dashboardFor(user.role) : ''

  return (
    <div className="home hd-explore">
      <WelcomeSheet />
      {/* Only on large screens, where there is no bottom tab bar. */}
      <header className="hd-desktop-header">
        <Link href="/" className="logo" style={{ textDecoration: 'none' }}>
          Hail Depot
        </Link>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {dashboard ? (
            <Button href={dashboard} size="sm" icon={LayoutDashboard}>
              My dashboard
            </Button>
          ) : user.status === 'visitor' ? (
            <>
              <Link href="/login" className="nav-link">Log in</Link>
              <Link href="/register" className="nav-cta">Sign up</Link>
            </>
          ) : null}
        </div>
      </header>

      <div className="hd-explore-inner">
        <form onSubmit={goSearch} className="hd-search-pill" role="search">
          <Search size={20} aria-hidden="true" />
          <input
            type="search"
            aria-label="What do you need fixed?"
            placeholder="What do you need fixed?"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </form>

        <nav className="hd-chip-row" aria-label="Trades">
          <Link href="/tradespeople" className="hd-trade-chip is-active">
            <Compass size={22} aria-hidden="true" />
            All
          </Link>
          {TRADE_LIST.map(({ name, plural, icon: Icon }) => (
            <Link key={name} href={`/tradespeople?service=${encodeURIComponent(name)}`} className="hd-trade-chip">
              <Icon size={22} aria-hidden="true" />
              {plural}
            </Link>
          ))}
        </nav>

        {loading ? (
          <div aria-busy="true">
            <Skeleton width="55%" height={28} style={{ margin: '24px 0 16px' }} />
            <div style={{ display: 'flex', gap: 16, overflow: 'hidden' }}>
              {[1, 2, 3].map((item) => (
                <Skeleton key={item} width={200} height={260} style={{ flex: '0 0 200px', borderRadius: 20 }} />
              ))}
            </div>
          </div>
        ) : rows.length === 0 ? (
          <div className="hd-empty" style={{ marginTop: 24 }}>
            <span className="hd-empty-icon" aria-hidden="true">
              <Wrench size={24} />
            </span>
            <h3>We are growing in your area</h3>
            <p>Verified tradespeople are joining HailDepot every week. Are you a tradesperson? Join and get found first.</p>
            <div className="hd-empty-action">
              <Button href={registerHref('', 'tradesperson')}>Join as a tradesperson</Button>
            </div>
          </div>
        ) : (
          rows.map((row) => <Row key={row.key} {...row} ratings={ratings} />)
        )}
      </div>
    </div>
  )
}
