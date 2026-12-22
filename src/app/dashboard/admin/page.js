'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  Eye,
  Flag,
  LayoutDashboard,
  Loader2,
  MessageCircle,
  X,
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import DashboardPage from '../../../components/dashboard/DashboardPage';
import { signOutToExplore } from '../../../lib/session';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'verification', label: 'Verification', icon: BadgeCheck },
  { id: 'reports', label: 'Reports', icon: Flag },
];

const ID_LABELS = {
  ghana_card: 'Ghana Card',
  passport: 'Passport',
  drivers_license: "Driver's licence",
  voters_id: "Voter's ID",
};

const REASON_LABELS = {
  no_show: 'No show',
  unprofessional_behaviour: 'Unprofessional behaviour',
  harassment: 'Harassment',
  scam_or_fraud: 'Scam or fraud',
  unsafe_work: 'Unsafe work',
  fake_profile: 'Fake profile',
  other: 'Other',
};

const card = {
  background: 'white',
  borderRadius: '16px',
  padding: '20px',
  border: '1px solid #e5e7eb',
  marginBottom: '16px',
};

const smallButton = (background, color = 'white') => ({
  padding: '8px 14px',
  border: 'none',
  borderRadius: '8px',
  background,
  color,
  fontWeight: '700',
  fontSize: '0.88rem',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
});

const textareaStyle = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #d1d5db',
  borderRadius: '8px',
  fontSize: '0.9rem',
  fontFamily: 'inherit',
  boxSizing: 'border-box',
  resize: 'vertical',
};

function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function messageFrom(error, fallback) {
  const text = error?.message || '';
  if (error?.code === 'P0001' && text) return text;
  return fallback;
}

function StatTile({ label, value, highlight }) {
  return (
    <div
      style={{
        background: 'white',
        border: `1px solid ${highlight ? '#FCD34D' : '#e5e7eb'}`,
        borderRadius: '14px',
        padding: '16px',
      }}
    >
      <p style={{ margin: '0 0 6px', color: '#6B7280', fontSize: '0.8rem', fontWeight: '600' }}>{label}</p>
      <p style={{ margin: 0, color: '#0B1F2A', fontSize: '1.6rem', fontWeight: '800' }}>{value ?? '-'}</p>
    </div>
  );
}

function Overview({ stats, error }) {
  if (error) return <p role="alert" style={{ color: '#B91C1C' }}>{error}</p>;
  if (!stats) return <p style={{ color: '#6B7280' }}>Loading...</p>;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: '14px',
      }}
    >
      <StatTile label="Customers" value={stats.customers} />
      <StatTile label="Tradespeople" value={stats.tradespeople} />
      <StatTile label="Verified tradespeople" value={stats.verified} />
      <StatTile label="Total bookings" value={stats.bookings_total} />
      <StatTile label="Pending bookings" value={stats.bookings_pending} />
      <StatTile label="Active jobs" value={stats.bookings_active} />
      <StatTile label="Completed jobs" value={stats.bookings_completed} />
      <StatTile label="Verifications waiting" value={stats.pending_verifications} highlight={stats.pending_verifications > 0} />
      <StatTile label="Open reports" value={stats.open_reports} highlight={stats.open_reports > 0} />
    </div>
  );
}

function VerificationCard({ request, name, onDone }) {
  const [docs, setDocs] = useState(null);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function viewDocuments() {
    setLoadingDocs(true);
    setError('');
    const paths = [request.id_document_path, ...request.work_photo_paths];
    const { data, error: signError } = await supabase.storage
      .from('verification-docs')
      .createSignedUrls(paths, 300);

    if (signError || !data) {
      console.error('Failed to sign document links:', signError);
      setError('Could not load the documents.');
    } else {
      setDocs(data.map((item) => item.signedUrl));
    }
    setLoadingDocs(false);
  }

  async function decide(approve) {
    if (!approve && !reason.trim()) {
      setError('Please give a reason so the tradesperson knows what to fix.');
      return;
    }
    setBusy(true);
    setError('');
    const { error: rpcError } = await supabase.rpc('review_verification', {
      p_request_id: request.id,
      p_approve: approve,
      p_reason: approve ? null : reason.trim(),
    });
    setBusy(false);

    if (rpcError) {
      console.error('Review failed:', rpcError);
      setError(messageFrom(rpcError, 'Could not save the decision. Please try again.'));
      return;
    }
    onDone();
  }

  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '10px' }}>
        <div>
          <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem', color: '#0B1F2A' }}>{name}</h3>
          <p style={{ margin: 0, color: '#6B7280', fontSize: '0.85rem' }}>
            {ID_LABELS[request.id_document_type] || request.id_document_type} - submitted {formatDate(request.created_at)}
          </p>
        </div>
      </div>

      {request.note && (
        <p style={{ margin: '0 0 12px', color: '#374151', fontSize: '0.9rem' }}>Note: {request.note}</p>
      )}

      {!docs ? (
        <button type="button" onClick={viewDocuments} disabled={loadingDocs} style={smallButton('#EAF4F7', '#1F6F8B')}>
          {loadingDocs ? <Loader2 size={15} className="hd-spin" aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
          View documents
        </button>
      ) : (
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
          {docs.map((url, index) => (
            <a key={url} href={url} target="_blank" rel="noopener noreferrer" title={index === 0 ? 'ID document' : `Work photo ${index}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={index === 0 ? 'ID document' : `Work photo ${index}`}
                style={{
                  width: index === 0 ? '180px' : '110px',
                  height: index === 0 ? '120px' : '90px',
                  objectFit: 'cover',
                  borderRadius: '8px',
                  border: index === 0 ? '2px solid #1F6F8B' : '1px solid #e5e7eb',
                }}
              />
            </a>
          ))}
        </div>
      )}
      {docs && (
        <p style={{ margin: '4px 0 12px', color: '#6B7280', fontSize: '0.78rem' }}>
          The first image is the ID. Links expire after 5 minutes.
        </p>
      )}

      {rejecting && (
        <div style={{ margin: '12px 0' }}>
          <label htmlFor={`reject-${request.id}`} style={{ display: 'block', fontWeight: '700', fontSize: '0.88rem', marginBottom: '6px' }}>
            Reason shown to the tradesperson
          </label>
          <textarea
            id={`reject-${request.id}`}
            rows={2}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            style={textareaStyle}
          />
        </div>
      )}

      {error && (
        <p role="alert" style={{ margin: '8px 0', color: '#B91C1C', fontSize: '0.88rem', display: 'flex', gap: '6px', alignItems: 'center' }}>
          <AlertTriangle size={15} aria-hidden="true" /> {error}
        </p>
      )}

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '12px' }}>
        {!rejecting ? (
          <>
            <button type="button" disabled={busy} onClick={() => decide(true)} style={smallButton('#166534')}>
              {busy ? <Loader2 size={15} className="hd-spin" aria-hidden="true" /> : <Check size={15} aria-hidden="true" />}
              Approve
            </button>
            <button type="button" disabled={busy} onClick={() => setRejecting(true)} style={smallButton('#FEE2E2', '#B91C1C')}>
              <X size={15} aria-hidden="true" /> Reject
            </button>
          </>
        ) : (
          <>
            <button type="button" disabled={busy} onClick={() => decide(false)} style={smallButton('#B91C1C')}>
              {busy && <Loader2 size={15} className="hd-spin" aria-hidden="true" />}
              Confirm rejection
            </button>
            <button type="button" disabled={busy} onClick={() => setRejecting(false)} style={smallButton('#F3F4F6', '#374151')}>
              Cancel
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function VerifiedRow({ person, onDone }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function revoke() {
    if (!reason.trim()) {
      setError('A reason is required.');
      return;
    }
    setBusy(true);
    const { error: rpcError } = await supabase.rpc('revoke_verification', {
      p_user_id: person.id,
      p_reason: reason.trim(),
    });
    setBusy(false);
    if (rpcError) {
      console.error('Revoke failed:', rpcError);
      setError(messageFrom(rpcError, 'Could not remove the badge. Please try again.'));
      return;
    }
    onDone();
  }

  return (
    <div style={{ padding: '12px 0', borderBottom: '1px solid #f3f4f6' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#0B1F2A', fontWeight: '600' }}>
          <BadgeCheck size={16} color="#166534" aria-hidden="true" /> {person.full_name || 'Unnamed'}
        </span>
        {!open && (
          <button type="button" onClick={() => setOpen(true)} style={smallButton('#F3F4F6', '#B91C1C')}>
            Remove badge
          </button>
        )}
      </div>
      {open && (
        <div style={{ marginTop: '10px' }}>
          <textarea
            aria-label="Reason for removing the badge"
            rows={2}
            placeholder="Reason (the tradesperson will see this)"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            style={textareaStyle}
          />
          {error && <p role="alert" style={{ color: '#B91C1C', fontSize: '0.85rem' }}>{error}</p>}
          <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
            <button type="button" disabled={busy} onClick={revoke} style={smallButton('#B91C1C')}>Confirm removal</button>
            <button type="button" disabled={busy} onClick={() => setOpen(false)} style={smallButton('#F3F4F6', '#374151')}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

function VerificationTab({ names, requests, verified, error, reload }) {
  if (error) return <p role="alert" style={{ color: '#B91C1C' }}>{error}</p>;

  const pending = requests.filter((item) => item.status === 'pending');
  const recent = requests.filter((item) => item.status !== 'pending').slice(0, 10);

  return (
    <>
      <h2 style={{ fontSize: '1.05rem', color: '#0B1F2A', margin: '0 0 12px' }}>
        Waiting for review ({pending.length})
      </h2>
      {pending.length === 0 ? (
        <p style={{ color: '#6B7280', marginBottom: '24px' }}>No requests are waiting.</p>
      ) : (
        pending.map((item) => (
          <VerificationCard
            key={item.id}
            request={item}
            name={names[item.tradesperson_id] || 'Unnamed tradesperson'}
            onDone={reload}
          />
        ))
      )}

      <h2 style={{ fontSize: '1.05rem', color: '#0B1F2A', margin: '24px 0 4px' }}>
        Verified tradespeople ({verified.length})
      </h2>
      <div style={card}>
        {verified.length === 0 ? (
          <p style={{ margin: 0, color: '#6B7280' }}>No one is verified yet.</p>
        ) : (
          verified.map((person) => <VerifiedRow key={person.id} person={person} onDone={reload} />)
        )}
      </div>

      {recent.length > 0 && (
        <>
          <h2 style={{ fontSize: '1.05rem', color: '#0B1F2A', margin: '24px 0 12px' }}>Recent decisions</h2>
          <div style={card}>
            {recent.map((item) => (
              <p key={item.id} style={{ margin: '0 0 8px', color: '#374151', fontSize: '0.9rem' }}>
                <strong>{names[item.tradesperson_id] || 'Unnamed'}</strong>: {item.status} on {formatDate(item.reviewed_at)}
                {item.rejection_reason ? ` (${item.rejection_reason})` : ''}
              </p>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function ReportCard({ report, names, onDone }) {
  const [thread, setThread] = useState(null);
  const [loadingThread, setLoadingThread] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function viewConversation() {
    setLoadingThread(true);
    const { data, error: queryError } = await supabase
      .from('messages')
      .select('id, sender_id, body, created_at')
      .eq('booking_id', report.booking_id)
      .order('created_at', { ascending: true })
      .limit(100);
    if (queryError) {
      console.error('Failed to load conversation:', queryError);
      setError('Could not load the conversation.');
    } else {
      setThread(data || []);
    }
    setLoadingThread(false);
  }

  async function resolve(status) {
    setBusy(true);
    setError('');
    const { error: rpcError } = await supabase.rpc('resolve_report', {
      p_report_id: report.id,
      p_status: status,
      p_note: note.trim() || null,
    });
    setBusy(false);
    if (rpcError) {
      console.error('Resolve failed:', rpcError);
      setError(messageFrom(rpcError, 'Could not update the report. Please try again.'));
      return;
    }
    onDone();
  }

  const isOpen = report.status === 'open';

  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', marginBottom: '8px' }}>
        <h3 style={{ margin: 0, fontSize: '1.02rem', color: '#0B1F2A' }}>
          {REASON_LABELS[report.reason] || report.reason}
        </h3>
        <span style={{ color: '#6B7280', fontSize: '0.82rem' }}>
          {formatDate(report.created_at)} - job #{report.booking_id}
        </span>
      </div>
      <p style={{ margin: '0 0 8px', color: '#374151', fontSize: '0.9rem' }}>
        <strong>{names[report.reporter_id] || 'Unknown'}</strong> reported{' '}
        <strong>{names[report.reported_user_id] || 'Unknown'}</strong>
      </p>
      <p style={{ margin: '0 0 12px', color: '#374151', lineHeight: 1.5 }}>{report.details}</p>

      {!thread ? (
        <button type="button" onClick={viewConversation} disabled={loadingThread} style={smallButton('#EAF4F7', '#1F6F8B')}>
          {loadingThread ? <Loader2 size={15} className="hd-spin" aria-hidden="true" /> : <MessageCircle size={15} aria-hidden="true" />}
          View conversation
        </button>
      ) : (
        <div style={{ background: '#F9FAFB', borderRadius: '10px', padding: '12px', maxHeight: '240px', overflowY: 'auto', marginBottom: '8px' }}>
          {thread.length === 0 ? (
            <p style={{ margin: 0, color: '#6B7280', fontSize: '0.85rem' }}>No messages on this job.</p>
          ) : (
            thread.map((message) => (
              <p key={message.id} style={{ margin: '0 0 6px', fontSize: '0.86rem', color: '#374151' }}>
                <strong>{names[message.sender_id] || 'Unknown'}:</strong> {message.body}
              </p>
            ))
          )}
        </div>
      )}

      {isOpen ? (
        <>
          <div style={{ marginTop: '12px' }}>
            <textarea
              aria-label="Resolution note"
              rows={2}
              placeholder="Internal note (optional)"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              style={textareaStyle}
            />
          </div>
          {error && <p role="alert" style={{ color: '#B91C1C', fontSize: '0.86rem' }}>{error}</p>}
          <div style={{ display: 'flex', gap: '10px', marginTop: '10px', flexWrap: 'wrap' }}>
            <button type="button" disabled={busy} onClick={() => resolve('resolved')} style={smallButton('#166534')}>
              <Check size={15} aria-hidden="true" /> Mark resolved
            </button>
            <button type="button" disabled={busy} onClick={() => resolve('dismissed')} style={smallButton('#F3F4F6', '#374151')}>
              Dismiss
            </button>
          </div>
        </>
      ) : (
        <p style={{ margin: '8px 0 0', color: '#6B7280', fontSize: '0.85rem' }}>
          {report.status === 'resolved' ? 'Resolved' : 'Dismissed'} on {formatDate(report.resolved_at)}
          {report.resolution_note ? ` - ${report.resolution_note}` : ''}
        </p>
      )}
    </div>
  );
}

function ReportsTab({ reports, names, error, reload }) {
  const [showClosed, setShowClosed] = useState(false);
  if (error) return <p role="alert" style={{ color: '#B91C1C' }}>{error}</p>;

  const visible = reports.filter((item) => (showClosed ? item.status !== 'open' : item.status === 'open'));

  return (
    <>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <button type="button" onClick={() => setShowClosed(false)} style={smallButton(!showClosed ? '#1F6F8B' : '#F3F4F6', !showClosed ? 'white' : '#374151')}>
          Open
        </button>
        <button type="button" onClick={() => setShowClosed(true)} style={smallButton(showClosed ? '#1F6F8B' : '#F3F4F6', showClosed ? 'white' : '#374151')}>
          Closed
        </button>
      </div>
      {visible.length === 0 ? (
        <p style={{ color: '#6B7280' }}>{showClosed ? 'No closed reports yet.' : 'No open reports.'}</p>
      ) : (
        visible.map((item) => <ReportCard key={item.id} report={item} names={names} onDone={reload} />)
      )}
    </>
  );
}

export default function AdminPage() {
  const router = useRouter();
  const [state, setState] = useState('loading'); // loading | denied | ready
  const [adminName, setAdminName] = useState('');
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState('');
  const [requests, setRequests] = useState([]);
  const [verified, setVerified] = useState([]);
  const [verificationError, setVerificationError] = useState('');
  const [reports, setReports] = useState([]);
  const [reportsError, setReportsError] = useState('');
  const [names, setNames] = useState({});

  const loadAll = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push('/login');
      return;
    }

    const { data: adminRow } = await supabase
      .from('admins')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!adminRow) {
      setState('denied');
      return;
    }

    const requested = new URLSearchParams(window.location.search).get('tab');
    if (TABS.some((item) => item.id === requested)) setTab(requested);

    const [overview, requestRows, reportRows, verifiedRows] = await Promise.all([
      supabase.rpc('admin_overview'),
      supabase
        .from('verification_requests')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100),
      supabase.from('reports').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('profiles').select('id, full_name').eq('is_verified', true).eq('role', 'tradesperson'),
    ]);

    if (overview.error) {
      console.error('Overview failed:', overview.error);
      setStatsError('Could not load the overview numbers.');
    } else {
      setStatsError('');
      setStats(overview.data);
    }

    if (requestRows.error) {
      console.error('Requests failed:', requestRows.error);
      setVerificationError('Could not load verification requests.');
    } else {
      setVerificationError('');
      setRequests(requestRows.data || []);
    }

    if (verifiedRows.error) {
      console.error('Verified list failed:', verifiedRows.error);
    } else {
      setVerified(verifiedRows.data || []);
    }

    if (reportRows.error) {
      console.error('Reports failed:', reportRows.error);
      setReportsError('Could not load reports.');
    } else {
      setReportsError('');
      setReports(reportRows.data || []);
    }

    const ids = new Set([user.id]);
    (requestRows.data || []).forEach((item) => ids.add(item.tradesperson_id));
    (reportRows.data || []).forEach((item) => {
      ids.add(item.reporter_id);
      ids.add(item.reported_user_id);
    });

    const { data: people } = await supabase
      .from('profiles')
      .select('id, full_name')
      .in('id', Array.from(ids));

    const map = {};
    (people || []).forEach((person) => {
      map[person.id] = person.full_name || 'Unnamed';
    });
    setNames(map);
    setAdminName(map[user.id] || '');
    setState('ready');
  }, [router]);

  useEffect(() => {
    const timer = setTimeout(loadAll, 0);
    return () => clearTimeout(timer);
  }, [loadAll]);

  async function handleLogout() {
    await signOutToExplore();
  }

  const pendingCount = requests.filter((item) => item.status === 'pending').length;
  const openReports = reports.filter((item) => item.status === 'open').length;
  const badges = { verification: pendingCount, reports: openReports };

  return (
    <DashboardPage title="Admin" userName={adminName} onLogout={handleLogout}>
      <div style={{ width: '100%', maxWidth: '900px', margin: '0 auto' }}>
        {state === 'loading' && <p style={{ color: '#6B7280' }}>Loading...</p>}

        {state === 'denied' && (
          <div style={card}>
            <h1 style={{ margin: '0 0 6px', fontSize: '1.4rem', color: '#0B1F2A' }}>Page not available</h1>
            <p style={{ margin: 0, color: '#6B7280' }}>This area is only for HailDepot staff.</p>
          </div>
        )}

        {state === 'ready' && (
          <>
            <div style={{ marginBottom: '20px' }}>
              <h1 style={{ margin: '0 0 6px', fontSize: '1.8rem', fontWeight: '800', color: '#0B1F2A' }}>
                Admin
              </h1>
              <p style={{ margin: 0, color: '#6B7280', fontSize: '0.95rem' }}>
                Review verification requests and user reports.
              </p>
            </div>

            <div role="tablist" style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
              {TABS.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                const count = badges[item.id] || 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setTab(item.id);
                      window.history.replaceState(null, '', `/dashboard/admin?tab=${item.id}`);
                    }}
                    style={{
                      ...smallButton(active ? '#1F6F8B' : 'white', active ? 'white' : '#374151'),
                      border: active ? 'none' : '1px solid #e5e7eb',
                      padding: '9px 16px',
                    }}
                  >
                    <Icon size={16} aria-hidden="true" />
                    {item.label}
                    {count > 0 && (
                      <span
                        style={{
                          background: '#DC2626',
                          color: 'white',
                          borderRadius: '999px',
                          fontSize: '0.72rem',
                          padding: '1px 7px',
                        }}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {tab === 'overview' && <Overview stats={stats} error={statsError} />}
            {tab === 'verification' && (
              <VerificationTab
                names={names}
                requests={requests}
                verified={verified}
                error={verificationError}
                reload={loadAll}
              />
            )}
            {tab === 'reports' && (
              <ReportsTab reports={reports} names={names} error={reportsError} reload={loadAll} />
            )}
          </>
        )}
      </div>
    </DashboardPage>
  );
}
