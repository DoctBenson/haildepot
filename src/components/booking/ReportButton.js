'use client';

import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Flag, Loader2 } from 'lucide-react';
import { supabase } from '../../app/supabaseClient';

const REASONS = [
  { value: 'no_show', label: 'They did not show up' },
  { value: 'unprofessional_behaviour', label: 'Unprofessional behaviour' },
  { value: 'harassment', label: 'Harassment or abuse' },
  { value: 'scam_or_fraud', label: 'Scam or fraud' },
  { value: 'unsafe_work', label: 'Unsafe work' },
  { value: 'fake_profile', label: 'Fake profile' },
  { value: 'other', label: 'Something else' },
];

/**
 * "Report a problem" form for the other person on a job. The database checks
 * that the reporter really is part of the booking and limits how many reports
 * one person can send per day.
 */
export default function ReportButton({ bookingId, reportedUserId, reportedLabel }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('unprofessional_behaviour');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (details.trim().length < 10) {
      setError('Please describe what happened in at least a few words.');
      return;
    }

    setBusy(true);
    const { error: insertError } = await supabase.from('reports').insert({
      booking_id: bookingId,
      reported_user_id: reportedUserId,
      reason,
      details: details.trim(),
    });
    setBusy(false);

    if (insertError) {
      console.error('Report failed:', insertError);
      const text = insertError.message || '';
      if (text.startsWith('rate_limit')) {
        setError(text.replace(/^rate_limit:\s*/, ''));
      } else {
        setError('Could not send your report. Please try again.');
      }
      return;
    }

    setSent(true);
    setOpen(false);
    setDetails('');
  }

  if (sent) {
    return (
      <p
        role="status"
        style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#166534', fontSize: '0.9rem', margin: '16px 0 0' }}
      >
        <CheckCircle2 size={16} aria-hidden="true" />
        Thank you. Your report was sent to the HailDepot team.
      </p>
    );
  }

  return (
    <div style={{ marginTop: '16px' }}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          style={{
            padding: 0,
            border: 'none',
            background: 'transparent',
            color: '#6B7280',
            fontSize: '0.88rem',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Flag size={14} aria-hidden="true" /> Report a problem
        </button>
      ) : (
        <form
          onSubmit={handleSubmit}
          style={{
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '16px',
            padding: '20px',
          }}
        >
          <h3 style={{ margin: '0 0 4px', fontSize: '1rem', color: '#0B1F2A' }}>
            Report {reportedLabel || 'this user'}
          </h3>
          <p style={{ margin: '0 0 16px', color: '#6B7280', fontSize: '0.85rem' }}>
            Our team reviews every report. The other person is not told who reported them.
          </p>

          <label htmlFor="report-reason" style={{ display: 'block', fontWeight: '700', fontSize: '0.88rem', marginBottom: '6px' }}>
            What went wrong?
          </label>
          <select
            id="report-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '8px', marginBottom: '14px', background: 'white' }}
          >
            {REASONS.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>

          <label htmlFor="report-details" style={{ display: 'block', fontWeight: '700', fontSize: '0.88rem', marginBottom: '6px' }}>
            Tell us what happened
          </label>
          <textarea
            id="report-details"
            rows={4}
            maxLength={2000}
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '8px', fontFamily: 'inherit', boxSizing: 'border-box', resize: 'vertical' }}
          />

          {error && (
            <p role="alert" style={{ margin: '10px 0 0', color: '#B91C1C', fontSize: '0.88rem', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <AlertTriangle size={15} aria-hidden="true" /> {error}
            </p>
          )}

          <div style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
            <button
              type="submit"
              disabled={busy}
              style={{ padding: '10px 18px', border: 'none', borderRadius: '8px', background: '#B91C1C', color: 'white', fontWeight: '700', cursor: busy ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
            >
              {busy && <Loader2 size={15} className="hd-spin" aria-hidden="true" />}
              Send report
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setOpen(false)}
              style={{ padding: '10px 18px', border: 'none', borderRadius: '8px', background: '#F3F4F6', color: '#374151', fontWeight: '700', cursor: 'pointer' }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
