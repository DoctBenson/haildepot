'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  XCircle,
  Hammer,
  ShieldCheck,
  Star,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { supabase } from '../../app/supabaseClient';

const STATUS_STYLES = {
  pending: { background: '#FEF3C7', color: '#92400E' },
  accepted: { background: '#DBEAFE', color: '#1D4ED8' },
  awaiting_confirmation: { background: '#F3E8FF', color: '#7E22CE' },
  completed: { background: '#DCFCE7', color: '#166534' },
  declined: { background: '#FEE2E2', color: '#B91C1C' },
  cancelled: { background: '#F3F4F6', color: '#4B5563' },
};

// Mirrors the state machine enforced by enforce_booking_status_transition_trigger
// (supabase/migrations/007_secure_booking_workflow.sql / ADR-001).
const TRADESPERSON_TRANSITIONS = {
  pending: ['accepted', 'declined'],
  accepted: ['awaiting_confirmation'],
};
const CUSTOMER_TRANSITIONS = {
  awaiting_confirmation: ['completed'],
};

/**
 * Status pill + the next valid action(s) for a booking, shared across the
 * customer dashboard, tradesperson dashboard, and job details page so the
 * allowed-transition logic and styling only live in one place.
 */
export default function BookingStatusActions({
  booking,
  currentUserId,
  onStatusChange,
  size = 'normal', // 'normal' | 'compact'
}) {
  const router = useRouter();
  const updatingRef = useRef(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');

  if (!booking || !currentUserId) return null;

  const isTradesperson = currentUserId === booking.tradesperson_id;
  const isCustomer = currentUserId === booking.customer_id;

  async function transition(nextStatus) {
    if (updatingRef.current) return;

    const allowed = isTradesperson
      ? TRADESPERSON_TRANSITIONS[booking.status]?.includes(nextStatus)
      : isCustomer
        ? CUSTOMER_TRANSITIONS[booking.status]?.includes(nextStatus)
        : false;

    if (!allowed) {
      setError('This booking has already changed. Refresh and try again.');
      return;
    }

    updatingRef.current = true;
    setUpdating(true);
    setError('');

    const roleColumn = isTradesperson ? 'tradesperson_id' : 'customer_id';

    const { data: updatedBooking, error: updateError } = await supabase
      .from('bookings')
      .update({ status: nextStatus })
      .eq('id', booking.id)
      .eq(roleColumn, currentUserId)
      .eq('status', booking.status)
      .select('id, status')
      .maybeSingle();

    updatingRef.current = false;
    setUpdating(false);

    if (updateError) {
      console.error('Failed to update booking status:', updateError);
      setError('Could not update this booking. Please try again.');
      return;
    }

    if (!updatedBooking) {
      setError('This booking has already changed. Refresh and try again.');
      return;
    }

    onStatusChange?.(booking.id, updatedBooking.status);
  }

  const pillStyle = STATUS_STYLES[booking.status] || STATUS_STYLES.pending;
  const padding = size === 'compact' ? '6px 14px' : '10px 18px';
  const fontSize = size === 'compact' ? '0.8rem' : '0.9rem';

  const buttonBase = {
    padding,
    borderRadius: '8px',
    fontWeight: 600,
    fontSize,
    cursor: updating ? 'not-allowed' : 'pointer',
    opacity: updating ? 0.65 : 1,
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
  };

  return (
    <div>
      <div
        style={{
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        <span
          style={{
            padding: size === 'compact' ? '6px 12px' : '7px 14px',
            borderRadius: '20px',
            fontSize: '0.8rem',
            fontWeight: 700,
            textTransform: 'capitalize',
            ...pillStyle,
          }}
        >
          {booking.status.replace(/_/g, ' ')}
        </span>

        {isTradesperson && booking.status === 'pending' && (
          <>
            <button
              type="button"
              disabled={updating}
              onClick={() => transition('accepted')}
              style={{
                ...buttonBase,
                background: '#1F6F8B',
                color: '#FFFFFF',
                border: '1px solid #1F6F8B',
              }}
            >
              {updating ? (
                <Loader2 size={14} className="hd-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 size={14} aria-hidden="true" />
              )}
              Accept
            </button>

            <button
              type="button"
              disabled={updating}
              onClick={() => transition('declined')}
              style={{
                ...buttonBase,
                background: '#FFFFFF',
                color: '#DC2626',
                border: '1px solid #DC2626',
              }}
            >
              <XCircle size={14} aria-hidden="true" />
              Decline
            </button>
          </>
        )}

        {isTradesperson && booking.status === 'accepted' && (
          <button
            type="button"
            disabled={updating}
            onClick={() => transition('awaiting_confirmation')}
            style={{
              ...buttonBase,
              background: '#059669',
              color: '#FFFFFF',
              border: '1px solid #059669',
            }}
          >
            {updating ? (
              <Loader2 size={14} className="hd-spin" aria-hidden="true" />
            ) : (
              <Hammer size={14} aria-hidden="true" />
            )}
            Mark Work Finished
          </button>
        )}

        {isCustomer && booking.status === 'awaiting_confirmation' && (
          <button
            type="button"
            disabled={updating}
            onClick={() => transition('completed')}
            style={{
              ...buttonBase,
              background: '#10B981',
              color: '#FFFFFF',
              border: '1px solid #10B981',
            }}
          >
            {updating ? (
              <Loader2 size={14} className="hd-spin" aria-hidden="true" />
            ) : (
              <ShieldCheck size={14} aria-hidden="true" />
            )}
            Confirm Completion
          </button>
        )}

        {isCustomer && booking.status === 'completed' && (
          <button
            type="button"
            onClick={() =>
              router.push(`/review/${booking.id}?tradesperson=${booking.tradesperson_id}`)
            }
            style={{
              ...buttonBase,
              background: '#1F6F8B',
              color: '#FFFFFF',
              border: '1px solid #1F6F8B',
            }}
          >
            <Star size={14} aria-hidden="true" />
            Leave Review
          </button>
        )}
      </div>

      {error && (
        <p
          role="alert"
          style={{
            margin: '8px 0 0',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            color: '#B91C1C',
            fontSize: '0.85rem',
          }}
        >
          <AlertTriangle size={14} aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
