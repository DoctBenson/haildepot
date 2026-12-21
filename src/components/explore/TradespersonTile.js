'use client'

import Link from 'next/link'
import { BadgeCheck, Star } from 'lucide-react'
import SaveButton from '../saved/SaveButton'

// Photo-led card used in the sideways rows on Explore.
export default function TradespersonTile({ person, rating }) {
  const initial = (person.full_name || '?').trim().charAt(0).toUpperCase()

  return (
    <div className="hd-tile">
      <div className="hd-tile-photo-wrap">
        <Link
          href={`/tradesperson/${person.id}`}
          aria-label={`View ${person.full_name}'s profile`}
          className="hd-tile-photo"
          style={
            person.avatar_url
              ? { background: `url(${person.avatar_url}) center / cover` }
              : { background: 'linear-gradient(135deg, var(--hd-primary), var(--hd-ink))' }
          }
        >
          {!person.avatar_url && <span className="hd-tile-initial">{initial}</span>}
        </Link>
        {person.is_verified && (
          <span className="hd-tile-badge">
            <BadgeCheck size={14} aria-hidden="true" /> Verified
          </span>
        )}
        <SaveButton tradespersonId={person.id} name={person.full_name} />
      </div>
      <Link href={`/tradesperson/${person.id}`} className="hd-tile-text">
        <span className="hd-tile-name">{person.full_name}</span>
        <span className="hd-tile-meta">
          {person.trade}
          {person.location ? `, ${person.location}` : ''}
        </span>
        <span className="hd-tile-meta">
          {rating ? (
            <>
              <Star size={13} fill="currentColor" aria-hidden="true" /> {rating.average.toFixed(1)} ({rating.count})
            </>
          ) : (
            'New'
          )}
          {person.rate ? ` | ${person.rate}` : ''}
        </span>
      </Link>
    </div>
  )
}
