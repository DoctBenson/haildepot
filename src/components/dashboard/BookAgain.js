import Link from 'next/link'
import { History } from 'lucide-react'
import Button from '../ui/Button'

// "Book again": tradespeople the customer has already finished a job with.
export default function BookAgain({ bookings }) {
  const seen = new Set()
  const people = []

  const finished = bookings
    .filter((booking) => booking.status === 'completed' && booking.tradesperson_id)
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))

  for (const booking of finished) {
    if (seen.has(booking.tradesperson_id)) continue
    seen.add(booking.tradesperson_id)
    people.push({
      id: booking.tradesperson_id,
      name: booking.tradesperson?.full_name || 'Tradesperson',
      trade: booking.tradesperson?.trade || booking.service || '',
    })
  }

  if (people.length === 0) return null

  return (
    <section aria-labelledby="book-again-title" style={{ marginBottom: '28px' }}>
      <h2
        id="book-again-title"
        style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 700, color: 'var(--hd-ink)', display: 'flex', alignItems: 'center', gap: '8px' }}
      >
        <History size={18} aria-hidden="true" />
        Book again
      </h2>
      <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '6px' }}>
        {people.slice(0, 6).map((person) => (
          <div
            key={person.id}
            className="hd-card"
            style={{ flex: '0 0 230px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
            <div>
              <Link href={`/tradesperson/${person.id}`} style={{ color: 'var(--hd-ink)', fontWeight: 800, textDecoration: 'none', overflowWrap: 'anywhere' }}>
                {person.name}
              </Link>
              {person.trade && (
                <p style={{ margin: '2px 0 0', color: 'var(--hd-muted)', fontSize: '0.85rem' }}>{person.trade}</p>
              )}
            </div>
            <Button href={`/book/${person.id}`} size="sm">
              Book again
            </Button>
          </div>
        ))}
      </div>
    </section>
  )
}
