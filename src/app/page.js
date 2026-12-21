'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  BadgeCheck,
  BrickWall,
  DoorOpen,
  Grid2X2,
  Hammer,
  House,
  LayoutDashboard,
  MessageCircle,
  PaintRoller,
  PanelsTopLeft,
  Search,
  ShieldCheck,
  Star,
  UserRound,
  Wrench,
  Zap,
} from 'lucide-react'
import { supabase } from './supabaseClient'
import { registerHref, dashboardFor } from '../lib/returnTo'
import Button from '../components/ui/Button'
import Skeleton from '../components/ui/Skeleton'
import TradespersonCard from '../components/tradespeople/TradespersonCard'
import './globals.css'

const FEATURED_COUNT = 6

function FeaturedTradespeople() {
  const [people, setPeople] = useState([])
  const [ratings, setRatings] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function load() {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, trade, location, bio, rate, avatar_url, is_verified, years_experience')
        .eq('role', 'tradesperson')
        .eq('is_available', true)
        .order('is_verified', { ascending: false })
        .limit(FEATURED_COUNT)

      if (cancelled) return

      if (error) {
        console.error('Failed to load featured tradespeople:', error)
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

  return (
    <section style={{ padding: '64px 20px', background: 'var(--hd-bg)' }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', flexWrap: 'wrap', marginBottom: '28px' }}>
          <div>
            <h2 style={{ margin: '0 0 8px', fontSize: '2rem', fontWeight: 800, color: 'var(--hd-ink)' }}>
              Available now
            </h2>
            <p style={{ margin: 0, color: 'var(--hd-muted)' }}>
              Verified tradespeople ready to take your job in Accra and Kasoa.
            </p>
          </div>
          {people.length > 0 && (
            <Button href="/tradespeople" variant="secondary" icon={ArrowRight}>
              See all tradespeople
            </Button>
          )}
        </div>

        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }} aria-busy="true">
            {[1, 2, 3].map((item) => (
              <Skeleton key={item} height={230} style={{ borderRadius: 'var(--hd-radius-lg)' }} />
            ))}
          </div>
        ) : people.length === 0 ? (
          <div className="hd-empty">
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {people.map((person) => (
              <TradespersonCard key={person.id} person={person} rating={ratings[person.id]} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default function Home() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  // null = still checking, false = visitor, object = signed in
  const [member, setMember] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function checkSession() {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session) {
        if (!cancelled) setMember(false)
        return
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, role')
        .eq('id', session.user.id)
        .maybeSingle()

      if (!cancelled) {
        setMember(profile ? { name: profile.full_name, role: profile.role } : false)
      }
    }

    checkSession()
    return () => {
      cancelled = true
    }
  }, [])

  function goSearch(text) {
    const term = text.trim()
    router.push(term ? `/tradespeople?q=${encodeURIComponent(term)}` : '/tradespeople')
  }

  const dashboard = member ? dashboardFor(member.role) : ''

  return (
    <div className="home">
      <nav className="navbar">
        <Link href="/" style={{ textDecoration: 'none' }}>
          <span className="logo">Hail Depot</span>
        </Link>

        <div className="nav-center">
          <Link href="/tradespeople?service=Plumber" className="nav-link">Plumbers</Link>
          <Link href="/tradespeople?service=Electrician" className="nav-link">Electricians</Link>
          <Link href="/tradespeople?service=Painter" className="nav-link">Painters</Link>
        </div>

        <div className="nav-right">
          {member && dashboard ? (
            <Link href={dashboard} className="nav-cta" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <LayoutDashboard size={16} aria-hidden="true" />
              My dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="nav-link">Log in</Link>
              <Link href="/register" className="nav-cta">Sign up</Link>
            </>
          )}
        </div>
      </nav>

      {member && dashboard && (
        <div
          style={{
            background: 'var(--hd-primary-soft)',
            borderBottom: '1px solid var(--hd-border)',
            padding: '12px 20px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '14px',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ color: 'var(--hd-ink)', fontWeight: 600 }}>
            Welcome back{member.name ? `, ${member.name.split(' ')[0]}` : ''}.
          </span>
          <Button href={dashboard} size="sm" icon={ArrowRight}>
            {member.role === 'tradesperson' ? 'See your requests' : 'Continue to your dashboard'}
          </Button>
        </div>
      )}

      <section
        className="hero"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=1600&q=80)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          position: 'relative',
          padding: '120px 20px',
        }}
      >
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(11, 31, 42, 0.7)' }} />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h1
            style={{
              fontSize: '2.8rem',
              fontWeight: 800,
              color: 'white',
              marginBottom: '16px',
              maxWidth: '640px',
              marginLeft: 'auto',
              marginRight: 'auto',
              textAlign: 'center',
              lineHeight: 1.15,
            }}
          >
            What do you need done?
          </h1>
          <p style={{ fontSize: '1.15rem', color: '#EAF4F7', marginBottom: '32px', textAlign: 'center' }}>
            Describe the problem and we will find the right, verified person.
          </p>

          <form
            onSubmit={(event) => {
              event.preventDefault()
              goSearch(query)
            }}
            style={{ maxWidth: '600px', margin: '0 auto', display: 'flex', gap: '12px', flexWrap: 'wrap' }}
          >
            <div style={{ position: 'relative', flex: '1 1 260px' }}>
              <Search
                size={18}
                aria-hidden="true"
                style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--hd-muted)' }}
              />
              <input
                type="search"
                aria-label="Describe what you need done"
                placeholder="For example: fix a leaking pipe, paint my house"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                style={{
                  width: '100%',
                  padding: '16px 18px 16px 44px',
                  borderRadius: '12px',
                  border: 'none',
                  fontSize: '1rem',
                  outline: 'none',
                }}
              />
            </div>
            <Button type="submit" size="lg">
              Find now
            </Button>
          </form>

          <div style={{ marginTop: '20px', display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            {['Fix leaking pipe', 'Install water heater', 'Paint my house', 'Fix electrical fault'].map((suggestion) => (
              <Link
                key={suggestion}
                href={`/tradespeople?q=${encodeURIComponent(suggestion)}`}
                style={{
                  padding: '8px 16px',
                  background: 'rgba(255,255,255,0.15)',
                  color: 'white',
                  border: '1px solid rgba(255,255,255,0.3)',
                  borderRadius: '24px',
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  textDecoration: 'none',
                }}
              >
                {suggestion}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '36px 20px', background: 'var(--hd-surface)', borderBottom: '1px solid var(--hd-border)' }}>
        <div
          style={{
            maxWidth: '1100px',
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '24px',
          }}
        >
          {[
            { icon: BadgeCheck, title: 'Verified tradespeople', text: 'ID and past work are checked by our team before a Verified badge is given.' },
            { icon: Star, title: 'Real reviews', text: 'Only customers who completed a job with someone can review them.' },
            { icon: MessageCircle, title: 'Stay in one place', text: 'Message, track the job and confirm the work inside HailDepot.' },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
              <span className="hd-empty-icon" style={{ margin: 0, flex: '0 0 44px', width: '44px', height: '44px' }} aria-hidden="true">
                <Icon size={22} />
              </span>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '1rem', color: 'var(--hd-ink)' }}>{title}</h3>
                <p style={{ margin: 0, color: 'var(--hd-muted)', fontSize: '0.9rem' }}>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <FeaturedTradespeople />

      <section style={{ padding: '64px 20px', background: '#FFFFFF' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '36px' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--hd-ink)', marginBottom: '12px' }}>
              Explore services
            </h2>
            <p style={{ color: 'var(--hd-muted)', fontSize: '1rem', maxWidth: '620px', margin: '0 auto', lineHeight: 1.6 }}>
              Find the right professional for your home improvement and repair needs.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
              gap: '16px',
            }}
          >
            {[
              { name: 'Plumber', icon: Wrench },
              { name: 'Electrician', icon: Zap },
              { name: 'Mason', icon: BrickWall },
              { name: 'Carpenter', icon: Hammer },
              { name: 'Tiler', icon: Grid2X2 },
              { name: 'Painter', icon: PaintRoller },
              { name: 'Welder / Metalworker', icon: Wrench },
              { name: 'Roofer', icon: House },
              { name: 'POP / Ceiling Installer', icon: PanelsTopLeft },
              { name: 'Aluminium / Glass Fabricator', icon: DoorOpen },
            ].map(({ name, icon: Icon }) => (
              <Link
                key={name}
                href={`/tradespeople?service=${encodeURIComponent(name)}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  padding: '20px 16px',
                  border: '1px solid var(--hd-border)',
                  borderRadius: '14px',
                  background: '#FFFFFF',
                  color: 'var(--hd-ink)',
                  textDecoration: 'none',
                  minWidth: 0,
                }}
              >
                <span
                  style={{
                    width: '44px',
                    height: '44px',
                    flexShrink: 0,
                    borderRadius: '12px',
                    background: 'var(--hd-primary-soft)',
                    color: 'var(--hd-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span style={{ fontSize: '0.95rem', fontWeight: 600, lineHeight: 1.4, overflowWrap: 'anywhere' }}>
                  {name}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {!member && (
        <section style={{ padding: '80px 20px', background: '#F8FAFC' }}>
          <div style={{ maxWidth: '1100px', margin: '0 auto', textAlign: 'center' }}>
            <h2 style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--hd-ink)', marginBottom: '12px' }}>
              Choose your experience
            </h2>
            <p style={{ color: 'var(--hd-muted)', fontSize: '1.05rem', maxWidth: '650px', margin: '0 auto 50px' }}>
              Whether you are looking for a trusted professional or growing your trade business,
              HailDepot is built for you.
            </p>

            <div
              className="home-role-grid"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}
            >
              {[
                {
                  icon: UserRound,
                  title: 'I am looking for a tradesperson',
                  text: 'Find trusted plumbers, electricians, painters and other skilled professionals near you.',
                  cta: 'Continue as customer',
                  href: registerHref('', 'customer'),
                },
                {
                  icon: Wrench,
                  title: 'I provide trade services',
                  text: 'Join HailDepot, receive verified bookings, build your reputation and grow your business.',
                  cta: 'Continue as tradesperson',
                  href: registerHref('', 'tradesperson'),
                },
              ].map(({ icon: Icon, title, text, cta, href }) => (
                <div
                  key={title}
                  style={{
                    background: 'white',
                    borderRadius: '18px',
                    padding: '36px',
                    border: '1px solid var(--hd-border)',
                    boxShadow: 'var(--hd-shadow)',
                    textAlign: 'left',
                  }}
                >
                  <span className="hd-empty-icon" aria-hidden="true">
                    <Icon size={26} />
                  </span>
                  <h3 style={{ color: 'var(--hd-ink)', fontWeight: 700, marginBottom: '12px' }}>{title}</h3>
                  <p style={{ color: 'var(--hd-muted)', marginBottom: '28px' }}>{text}</p>
                  <Button href={href} icon={ArrowRight}>
                    {cta}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="how-it-works">
        <h3>How it works</h3>
        <div className="steps">
          <div className="step">
            <span className="step-number">1</span>
            <h4>Describe</h4>
            <p>Tell us what needs fixing or doing</p>
          </div>
          <div className="step">
            <span className="step-number">2</span>
            <h4>Match</h4>
            <p>We find the right tradesperson for your job</p>
          </div>
          <div className="step">
            <span className="step-number">3</span>
            <h4>Get it done</h4>
            <p>Your tradesperson arrives and completes the job</p>
          </div>
        </div>
      </section>

      <footer style={{ padding: '28px 20px', textAlign: 'center', color: 'var(--hd-muted)', fontSize: '0.88rem', borderTop: '1px solid var(--hd-border)', background: 'white' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <ShieldCheck size={15} aria-hidden="true" />
          HailDepot: trusted tradespeople in Accra and Kasoa
        </span>
      </footer>
    </div>
  )
}
