'use client'
import StatsCard from '../../../components/dashboard/StatsCard'
import RecentActivity from '../../../components/dashboard/RecentActivity'
import DashboardPage from '../../../components/dashboard/DashboardPage'
import { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Wrench,
  Zap,
  Paintbrush,
  Calendar,
  CheckCircle,
  Clock3,
  Star,
  MapPin,
  CalendarDays,
  Search,
} from 'lucide-react'
import BookingStatusActions from '../../../components/booking/BookingStatusActions'
import MessageLink from '../../../components/booking/MessageLink'
import useConversations from '../../../lib/useConversations'
import Button from '../../../components/ui/Button'
import BookAgain from '../../../components/dashboard/BookAgain'
import { signOutToExplore } from '../../../lib/session';

export default function CustomerDashboard() {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [bookings, setBookings] = useState([])
  const router = useRouter()
  const [filter, setFilter] = useState('all')
  const [need, setNeed] = useState('')
  const { unreadByBooking } = useConversations()

  const recentActivities = [
    {
      type: 'booking',
      title: 'Booking submitted',
      time: 'Today',
    },
    {
      type: 'booking',
      title: 'Tradesperson accepted your request',
      time: 'Yesterday',
    },
    {
      type: 'completed',
      title: 'Job completed',
      time: '3 days ago',
    },
  ]

  useEffect(() => {
    async function getData() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }
      setUser(user)

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      setProfile(profileData)

      const { data: bookingsData, error: bookingsError } = await supabase
        .from('bookings')
        .select(`
    *,
    tradesperson:profiles!bookings_tradesperson_id_fkey (
      full_name,
      trade
    )
  `)
        .eq('customer_id', user.id)

      if (bookingsError) {
        console.error('Failed to load customer bookings:', bookingsError)
      } else {
        setBookings(bookingsData || [])
      }
    }
    getData()
  }, [])

  async function handleLogout() {
    await signOutToExplore();
  }


  function handleBookingStatusChange(bookingId, newStatus) {
    setBookings((currentBookings) =>
      currentBookings.map((booking) =>
        booking.id === bookingId ? { ...booking, status: newStatus } : booking
      )
    )
  }


  const filteredBookings = bookings.filter((booking) => {
    if (filter === 'active') {
      return booking.status !== 'completed'
    }

    if (filter === 'completed') {
      return booking.status === 'completed'
    }

    if (filter === 'pending') {
      return booking.status === 'pending'
    }

    return true
  })

  if (!user) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
      <p style={{ color: '#6B7280' }}>Loading...</p>
    </div>
  )

  return (
    <DashboardPage
      title="Customer Dashboard"
      userName={profile?.full_name}
      onLogout={handleLogout}
    >

      <div className="dashboard-content" style={{ padding: '32px 20px' }}>

        {/* Welcome */}
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: '1.8rem', fontWeight: '800', color: '#0B1F2A', marginBottom: '4px' }}>
            Welcome back{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}
          </h1>
          <p style={{ color: '#6B7280', fontSize: '0.95rem' }}>Find and book trusted tradespeople in Accra & Kasoa</p>
        </div>

        {/* Dashboard Statistics */}
        <div className="dashboard-stats-grid">
          <StatsCard
            title="Active Bookings"
            value={bookings.filter(b => b.status !== 'completed').length}
            icon={<Calendar size={24} color="white" />}
            color="#1F6F8B"
            onClick={() => setFilter('active')}
          />

          <StatsCard
            title="Completed Jobs"
            value={bookings.filter(b => b.status === 'completed').length}
            icon={<CheckCircle size={24} color="white" />}
            color="#10B981"
            onClick={() => setFilter('completed')}
          />

          <StatsCard
            title="Pending Requests"
            value={bookings.filter(b => b.status === 'pending').length}
            icon={<Clock3 size={24} color="white" />}
            color="#F59E0B"
            onClick={() => setFilter('pending')}
          />

          <StatsCard
            title="Reviews Given"
            value={0}
            icon={<Star size={24} color="white" />}
            color="#8B5CF6"
            onClick={() => setFilter('all')}
          />
        </div>

        {/* Service Cards */}
        <div style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#0B1F2A', marginBottom: '16px' }}>
            What do you need fixed?
          </h2>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const text = need.trim()
              router.push(text ? `/tradespeople?q=${encodeURIComponent(text)}` : '/tradespeople')
            }}
            style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}
          >
            <div style={{ position: 'relative', flex: '1 1 260px' }}>
              <Search
                size={18}
                aria-hidden="true"
                style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--hd-muted)' }}
              />
              <input
                type="search"
                className="hd-input"
                aria-label="Describe what you need fixed"
                placeholder="For example: leaking tap, socket not working, painting"
                value={need}
                onChange={(event) => setNeed(event.target.value)}
                style={{ padding: '13px 14px 13px 42px', fontSize: '1rem', borderRadius: 'var(--hd-radius)' }}
              />
            </div>
            <Button type="submit" size="lg">
              Find a tradesperson
            </Button>
          </form>

          <BookAgain bookings={bookings} />
          <div className="dashboard-service-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '16px' }}>
            {[




              {
                label: 'Plumber',
                service: 'Plumber',
                bg: '#EAF4F7',
                icon: <Wrench size={28} />,
              },
              {
                label: 'Electrician',
                service: 'Electrician',
                bg: '#FEF3C7',
                icon: <Zap size={28} />,
              },
              {
                label: 'Painter',
                service: 'Painter',
                bg: '#FCE7F3',
                icon: <Paintbrush size={28} />,
              },
            ].map(item => (
              <Link key={item.service} href={`/tradespeople?service=${item.service}`} style={{ textDecoration: 'none' }}>
                <div style={{
                  background: item.bg,
                  borderRadius: '16px',
                  padding: '24px 16px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'transform 0.2s',
                  border: '1px solid transparent'
                }}
                  onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                  onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                >

                  <div
                    style={{
                      marginBottom: '12px',
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    {item.icon}
                  </div>
                  <p style={{ margin: '0', fontWeight: '700', color: '#0B1F2A', fontSize: '0.95rem' }}>{item.label}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>






        {/* Bookings */}
        <div>



          <h2 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#0B1F2A', marginBottom: '16px' }}>
            My Bookings
          </h2>
          {filteredBookings.length === 0 ? (
            <div style={{
              background: 'white', borderRadius: '16px', padding: '40px',
              textAlign: 'center', border: '1px solid #e5e7eb'
            }}>
              <p style={{ color: '#6B7280', marginBottom: '16px' }}>No bookings yet</p>
              <Link href="/tradespeople" style={{
                padding: '12px 24px', background: '#1F6F8B', color: 'white',
                borderRadius: '8px', textDecoration: 'none', fontWeight: '600'
              }}>
                Find a Tradesperson
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {filteredBookings.map((booking) => (
                <div key={booking.id} className="dashboard-booking-card" style={{
                  background: 'white', borderRadius: '16px', padding: '20px',
                  border: '1px solid #e5e7eb',
                  display: 'flex', justifyContent: 'space-between',
                  alignItems: 'center', flexWrap: 'wrap', gap: '12px'
                }}>
                  <div>
                    <p style={{ margin: '0 0 4px', fontWeight: '700', color: 'rgb(11, 31, 42)' }}>
                      {booking.service}
                    </p>
                    <p style={{ margin: '0 0 8px', color: '#6B7280', fontSize: '0.85rem' }}>
                      Tradesperson: {booking.tradesperson?.full_name || 'Not available'}
                    </p>
                    <p
                      style={{
                        margin: '0 0 4px',
                        color: '#6B7280',
                        fontSize: '0.85rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <CalendarDays size={14} />
                        {booking.date}
                      </span>

                      <span
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <MapPin size={14} />
                        {booking.location}
                      </span>
                    </p>
                    <p style={{ margin: '0', color: '#6B7280', fontSize: '0.85rem' }}>{booking.description}</p>
                  </div>
                  <div className="dashboard-booking-actions" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <BookingStatusActions
                      booking={booking}
                      currentUserId={user?.id}
                      onStatusChange={handleBookingStatusChange}
                      size="compact"
                    />
                    <MessageLink booking={booking} unread={unreadByBooking[booking.id] || 0} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ marginTop: '40px' }}>
          <RecentActivity activities={recentActivities} />
        </div>



      </div>
    </DashboardPage>
  )
}
