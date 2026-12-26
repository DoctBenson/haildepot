'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, ChevronLeft, ChevronRight, Compass, Search, Wrench } from 'lucide-react'
import { supabase } from './supabaseClient'
import { registerHref } from '../lib/returnTo'
import { TRADE_LIST } from '../lib/trades'
import Button from '../components/ui/Button'
import Skeleton from '../components/ui/Skeleton'
import WelcomeSheet from '../components/explore/WelcomeSheet'
import TradespersonTile from '../components/explore/TradespersonTile'
import './globals.css'

const PROFILE_COLUMNS = 'id, full_name, trade, location, bio, rate, avatar_url, is_verified, years_experience'

function Row({ title, href, people, ratings }) {
  const scrollRef = useRef(null)
  const [edges, setEdges] = useState({ start: true, end: false })

  function update() {
    const el = scrollRef.current
    if (!el) return
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 })
  }

  useEffect(() => {
    const timer = setTimeout(update, 0)
    window.addEventListener('resize', update)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('resize', update)
    }
  }, [people.length])

  function scrollBy(direction) {
    const el = scrollRef.current
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <section className="hd-row">
      <div className="hd-row-head">
        <h2>
          <Link href={href}>{title}</Link>
          <Link href={href} className="hd-row-arrow" aria-label={`See all: ${title}`}>
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </h2>
        <div className="hd-row-nav">
          <button type="button" onClick={() => scrollBy(-1)} disabled={edges.start} aria-label="Scroll left">
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => scrollBy(1)} disabled={edges.end} aria-label="Scroll right">
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="hd-row-scroll" ref={scrollRef} onScroll={update}>
        {people.map((person) => (
          <TradespersonTile key={person.id} person={person} rating={ratings[person.id]} />
        ))}
      </div>
    </section>
  )
}

export default function Home() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [searchArea, setSearchArea] = useState('')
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
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (searchArea) params.set('area', searchArea)
    const qs = params.toString()
    router.push(qs ? `/tradespeople?${qs}` : '/tradespeople')
  }

  return (
    <div className="home hd-explore">
      <WelcomeSheet />
      <div className="hd-explore-inner">
        <form onSubmit={goSearch} className="hd-search-pill" role="search">
          <Search size={20} aria-hidden="true" className="hd-search-icon" />
          <label className="hd-seg hd-seg-what">
            <span className="hd-seg-label">What</span>
            <input
              type="search"
              aria-label="What do you need fixed?"
              placeholder="What do you need fixed?"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <label className="hd-seg hd-seg-where">
            <span className="hd-seg-label">Where</span>
            <select value={searchArea} onChange={(event) => setSearchArea(event.target.value)} aria-label="Area">
              <option value="">All areas</option>
              <option value="Accra">Accra</option>
              <option value="Kasoa">Kasoa</option>
            </select>
          </label>
          <button type="submit" className="hd-search-go" aria-label="Search">
            <Search size={20} aria-hidden="true" />
          </button>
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
