'use client'

import Link from 'next/link'
import { BadgeCheck, History, MapPin, Star, Wrench } from 'lucide-react'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import Card from '../ui/Card'
import SaveButton from '../saved/SaveButton'

export function initialOf(name) {
  return (name || '?').trim().charAt(0).toUpperCase() || '?'
}

export default function TradespersonCard({ person, rating, workedWithBefore }) {
  return (
    <Card style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <SaveButton tradespersonId={person.id} name={person.full_name} />
      <div style={{ display: 'flex', gap: '16px', padding: '20px 20px 0' }}>
        <Link
          href={`/tradesperson/${person.id}`}
          aria-label={`View ${person.full_name}'s profile`}
          style={{
            flex: '0 0 72px',
            width: '72px',
            height: '72px',
            borderRadius: '50%',
            background: person.avatar_url
              ? `url(${person.avatar_url}) center / cover`
              : 'linear-gradient(135deg, var(--hd-primary), var(--hd-ink))',
            color: 'white',
            fontSize: '1.7rem',
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textDecoration: 'none',
          }}
        >
          {!person.avatar_url && initialOf(person.full_name)}
        </Link>

        <div style={{ minWidth: 0, flex: 1 }}>
          <Link href={`/tradesperson/${person.id}`} style={{ textDecoration: 'none' }}>
            <h3
              style={{
                margin: '0 0 6px',
                color: 'var(--hd-ink)',
                fontSize: '1.1rem',
                fontWeight: 800,
                overflowWrap: 'anywhere',
              }}
            >
              {person.full_name}
            </h3>
          </Link>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <Badge tone="primary">{person.trade}</Badge>
            {person.is_verified && (
              <Badge tone="success" icon={BadgeCheck}>
                Verified
              </Badge>
            )}
            {workedWithBefore && (
              <Badge tone="info" icon={History}>
                Worked with you
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div style={{ padding: '14px 20px 0', flex: 1 }}>
        <p
          style={{
            margin: '0 0 6px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.88rem',
            fontWeight: 700,
            color: rating ? 'var(--hd-warning)' : 'var(--hd-muted)',
          }}
        >
          <Star size={15} fill={rating ? 'currentColor' : 'none'} aria-hidden="true" />
          {rating ? (
            <>
              {rating.average.toFixed(1)}
              <span style={{ color: 'var(--hd-muted)', fontWeight: 600 }}>
                ({rating.count} review{rating.count === 1 ? '' : 's'})
              </span>
            </>
          ) : (
            <span style={{ fontWeight: 600 }}>No reviews yet</span>
          )}
        </p>

        {person.location && (
          <p style={{ margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--hd-muted)', fontSize: '0.88rem' }}>
            <MapPin size={15} aria-hidden="true" />
            {person.location}
          </p>
        )}
        {person.years_experience && (
          <p style={{ margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--hd-muted)', fontSize: '0.88rem' }}>
            <Wrench size={15} aria-hidden="true" />
            {person.years_experience} years experience
          </p>
        )}

        <p style={{ margin: '10px 0 0', color: 'var(--hd-text)', fontSize: '0.9rem', lineHeight: 1.5 }}>
          {person.bio
            ? person.bio.length > 90
              ? `${person.bio.substring(0, 90)}...`
              : person.bio
            : 'Available for bookings in your area.'}
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap',
          padding: '16px 20px 20px',
        }}
      >
        <p style={{ margin: 0, color: 'var(--hd-ink)', fontWeight: 800 }}>
          {person.rate || 'Rate on request'}
        </p>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Button href={`/tradesperson/${person.id}`} variant="secondary" size="sm">
            View profile
          </Button>
          <Button href={`/book/${person.id}`} size="sm">
            Book now
          </Button>
        </div>
      </div>
    </Card>
  )
}

