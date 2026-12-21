import Link from 'next/link'
import { BadgeCheck, BellRing, Camera, CheckCircle2, Circle, ClipboardList, Hammer } from 'lucide-react'
import Button from '../ui/Button'

// Fields that make a profile attractive to customers. Each row links to the
// place where it can be completed.
function buildChecklist(profile, userId) {
  const editHref = `/tradesperson/${userId}`
  return [
    { label: 'Add a profile photo', done: Boolean(profile?.avatar_url), href: editHref, icon: Camera },
    { label: 'Write a short bio', done: Boolean(profile?.bio?.trim()), href: editHref },
    { label: 'Set your rate', done: Boolean(profile?.rate?.trim()), href: editHref },
    { label: 'Add your years of experience', done: Boolean(String(profile?.years_experience || '').trim()), href: editHref },
    { label: 'Say how fast you reply', done: Boolean(profile?.response_time?.trim()), href: editHref },
    { label: 'Get verified', done: Boolean(profile?.is_verified), href: '/dashboard/verification', icon: BadgeCheck },
  ]
}

export default function TradespersonToday({ profile, userId, bookings }) {
  const pending = bookings.filter((booking) => booking.status === 'pending').length
  const inProgress = bookings.filter((booking) => booking.status === 'accepted').length
  const waiting = bookings.filter((booking) => booking.status === 'awaiting_confirmation').length

  const checklist = buildChecklist(profile, userId)
  const doneCount = checklist.filter((item) => item.done).length
  const percent = Math.round((doneCount / checklist.length) * 100)

  const rows = [
    pending > 0 && {
      icon: BellRing,
      tone: 'var(--hd-warning)',
      text: `${pending} new request${pending === 1 ? '' : 's'} waiting for your answer`,
      href: '/jobs?status=pending',
      action: 'Respond',
    },
    inProgress > 0 && {
      icon: Hammer,
      tone: 'var(--hd-primary)',
      text: `${inProgress} job${inProgress === 1 ? '' : 's'} in progress`,
      href: '/jobs?status=accepted',
      action: 'Open jobs',
    },
    waiting > 0 && {
      icon: ClipboardList,
      tone: 'var(--hd-info)',
      text: `${waiting} job${waiting === 1 ? '' : 's'} waiting for the customer to confirm`,
      href: '/jobs',
      action: 'View',
    },
  ].filter(Boolean)

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '20px',
        marginBottom: '32px',
      }}
    >
      <section className="hd-card" aria-labelledby="today-title">
        <h2 id="today-title" style={{ margin: '0 0 14px', fontSize: '1.1rem', color: 'var(--hd-ink)' }}>
          Today
        </h2>
        {rows.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--hd-muted)' }}>
            Nothing needs your attention right now. Keep your status on Available so customers can book you.
          </p>
        ) : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {rows.map(({ icon: Icon, tone, text, href, action }) => (
              <li key={text} style={{ display: 'flex', alignItems: 'center', gap: '12px', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', color: 'var(--hd-text)', fontWeight: 600 }}>
                  <Icon size={18} color={tone} aria-hidden="true" />
                  {text}
                </span>
                <Button href={href} size="sm" variant="secondary">
                  {action}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {percent < 100 && (
        <section className="hd-card" aria-labelledby="completeness-title">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '10px' }}>
            <h2 id="completeness-title" style={{ margin: 0, fontSize: '1.1rem', color: 'var(--hd-ink)' }}>
              Your profile is {percent}% complete
            </h2>
          </div>
          <div
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Profile completeness"
            style={{ height: '8px', borderRadius: '999px', background: 'var(--hd-border)', overflow: 'hidden', marginBottom: '14px' }}
          >
            <div style={{ width: `${percent}%`, height: '100%', background: 'var(--hd-primary)', transition: 'width 300ms ease' }} />
          </div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {checklist.map((item) => (
              <li key={item.label}>
                {item.done ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--hd-muted)', fontSize: '0.9rem' }}>
                    <CheckCircle2 size={16} color="var(--hd-success)" aria-hidden="true" />
                    {item.label}
                  </span>
                ) : (
                  <Link
                    href={item.href}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--hd-primary)', fontWeight: 600, fontSize: '0.9rem', textDecoration: 'none' }}
                  >
                    <Circle size={16} aria-hidden="true" />
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
