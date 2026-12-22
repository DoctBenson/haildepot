'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ExternalLink, MessageCircle } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import DashboardPage from '../../../components/dashboard/DashboardPage';
import BookingChat from '../../../components/booking/BookingChat';
import useConversations from '../../../lib/useConversations';
import { signOutToExplore } from '../../../lib/session';

function shortTime(value) {
  if (!value) return '';
  const date = new Date(value);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function initialOf(name) {
  return (name || '?').trim().charAt(0).toUpperCase() || '?';
}

function statusLabel(status) {
  return (status || '').replace(/_/g, ' ');
}

export default function MessagesPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [fetchedMeta, setFetchedMeta] = useState(null);

  const { conversations, loading, error } = useConversations();

  useEffect(() => {
    async function loadUser() {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();

      if (!authUser) {
        router.push('/login');
        return;
      }

      setUser(authUser);

      const { data } = await supabase
        .from('profiles')
        .select('full_name, role')
        .eq('id', authUser.id)
        .single();
      setProfile(data);

      const requested = Number(
        new URLSearchParams(window.location.search).get('booking')
      );
      if (Number.isInteger(requested) && requested > 0) {
        setSelectedId(requested);
      }
    }
    loadUser();
  }, [router]);

  const selectedConversation =
    conversations.find((item) => item.booking_id === selectedId) || null;

  // A chat opened from a booking card may not have any messages yet, so it is
  // not in the conversation list. Fetch just enough to show its header.
  useEffect(() => {
    if (!selectedId || !user || selectedConversation) return undefined;

    let cancelled = false;

    async function loadMeta() {
      const { data: booking } = await supabase
        .from('bookings')
        .select('id, service, status, customer_id, tradesperson_id')
        .eq('id', selectedId)
        .maybeSingle();

      if (cancelled) return;

      if (!booking) {
        setFetchedMeta({ booking_id: selectedId, missing: true });
        return;
      }

      const otherId =
        booking.customer_id === user.id ? booking.tradesperson_id : booking.customer_id;

      const { data: other } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', otherId)
        .maybeSingle();

      if (cancelled) return;

      setFetchedMeta({
        booking_id: booking.id,
        service: booking.service,
        status: booking.status,
        other_user_name: other?.full_name || 'Unknown',
      });
    }

    loadMeta();
    return () => {
      cancelled = true;
    };
  }, [selectedId, user, selectedConversation]);

  const selectConversation = useCallback((bookingId) => {
    setSelectedId(bookingId);
    setFetchedMeta(null);
    window.history.replaceState(null, '', `/dashboard/messages?booking=${bookingId}`);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedId(null);
    setFetchedMeta(null);
    window.history.replaceState(null, '', '/dashboard/messages');
  }, []);

  async function handleLogout() {
    await signOutToExplore();
  }

  if (!user) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <p style={{ color: '#6B7280' }}>Loading...</p>
      </div>
    );
  }

  const thread =
    selectedConversation ||
    (fetchedMeta && fetchedMeta.booking_id === selectedId ? fetchedMeta : null);

  return (
    <DashboardPage title="Messages" userName={profile?.full_name} onLogout={handleLogout}>
      <div style={{ width: '100%', maxWidth: '1100px', margin: '0 auto' }}>
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.8rem', fontWeight: '800', color: '#0B1F2A' }}>
            Messages
          </h1>
          <p style={{ margin: 0, color: '#6B7280', fontSize: '0.95rem' }}>
            Talk to the {profile?.role === 'tradesperson' ? 'customer' : 'tradesperson'} on each of your jobs.
          </p>
        </div>

        <div className={`hd-inbox${selectedId ? ' has-selection' : ''}`}>
          <div className="hd-inbox-list">
            {loading ? (
              <p style={{ padding: '20px', color: '#6B7280', fontSize: '0.9rem' }}>
                Loading conversations...
              </p>
            ) : error ? (
              <p role="alert" style={{ padding: '20px', color: '#B91C1C', fontSize: '0.9rem' }}>
                {error}
              </p>
            ) : conversations.length === 0 ? (
              <div style={{ padding: '32px 20px', textAlign: 'center' }}>
                <MessageCircle size={28} color="#9CA3AF" aria-hidden="true" />
                <p style={{ margin: '10px 0 4px', fontWeight: '700', color: '#0B1F2A' }}>
                  No conversations yet
                </p>
                <p style={{ margin: 0, color: '#6B7280', fontSize: '0.88rem' }}>
                  Once a tradesperson accepts a job, you can message each other from the
                  job page or from here.
                </p>
              </div>
            ) : (
              conversations.map((item) => {
                const active = item.booking_id === selectedId;
                const mine = item.last_message_sender_id === user.id;
                return (
                  <button
                    key={item.booking_id}
                    type="button"
                    className={`hd-inbox-item${active ? ' is-active' : ''}`}
                    onClick={() => selectConversation(item.booking_id)}
                    aria-current={active ? 'true' : undefined}
                  >
                    <span className="hd-inbox-avatar" aria-hidden="true">
                      {initialOf(item.other_user_name)}
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                        <span
                          style={{
                            fontWeight: item.unread_count > 0 ? 800 : 700,
                            color: '#0B1F2A',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.other_user_name || 'Unknown'}
                        </span>
                        <span style={{ color: '#9CA3AF', fontSize: '0.72rem', flexShrink: 0 }}>
                          {shortTime(item.last_message_at)}
                        </span>
                      </span>
                      <span style={{ display: 'block', color: '#1F6F8B', fontSize: '0.75rem', fontWeight: 600 }}>
                        {item.service} · Job #{item.booking_id}
                      </span>
                      <span style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginTop: '2px' }}>
                        <span
                          style={{
                            color: item.unread_count > 0 ? '#0B1F2A' : '#6B7280',
                            fontWeight: item.unread_count > 0 ? 600 : 400,
                            fontSize: '0.85rem',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {mine ? 'You: ' : ''}
                          {item.last_message_body}
                        </span>
                        {item.unread_count > 0 && (
                          <span className="hd-unread-pill" aria-label={`${item.unread_count} unread`}>
                            {item.unread_count > 99 ? '99+' : item.unread_count}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="hd-inbox-thread">
            {!selectedId ? (
              <div style={{ margin: 'auto', textAlign: 'center', padding: '40px 20px', color: '#6B7280' }}>
                <MessageCircle size={32} color="#9CA3AF" aria-hidden="true" />
                <p style={{ margin: '10px 0 0' }}>Select a conversation to read and reply.</p>
              </div>
            ) : !thread ? (
              <p style={{ margin: 'auto', color: '#6B7280' }}>Loading conversation...</p>
            ) : thread.missing ? (
              <div style={{ margin: 'auto', textAlign: 'center', padding: '40px 20px' }}>
                <p style={{ margin: '0 0 12px', color: '#6B7280' }}>
                  This conversation could not be found or you do not have access to it.
                </p>
                <button type="button" onClick={clearSelection} className="hd-inbox-back-link">
                  Back to conversations
                </button>
              </div>
            ) : (
              <>
                <div className="hd-inbox-thread-header">
                  <button
                    type="button"
                    className="hd-inbox-back"
                    onClick={clearSelection}
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft size={18} aria-hidden="true" />
                  </button>
                  <span className="hd-inbox-avatar" aria-hidden="true">
                    {initialOf(thread.other_user_name)}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontWeight: 800, color: '#0B1F2A' }}>
                      {thread.other_user_name || 'Unknown'}
                    </p>
                    <p style={{ margin: 0, color: '#6B7280', fontSize: '0.8rem', textTransform: 'capitalize' }}>
                      {thread.service} · {statusLabel(thread.status)}
                    </p>
                  </div>
                  <Link
                    href={`/jobs/${thread.booking_id}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      color: '#1F6F8B',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      textDecoration: 'none',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    View job
                    <ExternalLink size={14} aria-hidden="true" />
                  </Link>
                </div>

                <BookingChat
                  key={thread.booking_id}
                  bookingId={thread.booking_id}
                  bookingStatus={thread.status}
                  currentUserId={user.id}
                  showHeading={false}
                  embedded
                />
              </>
            )}
          </div>
        </div>
      </div>
    </DashboardPage>
  );
}
