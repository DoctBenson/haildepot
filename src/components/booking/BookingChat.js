'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, Lock, AlertTriangle, Loader2 } from 'lucide-react';
import { supabase } from '../../app/supabaseClient';
import { notifyMessagesRead } from '../../lib/useConversations';

// Messaging is open while the job is active. After completion (or before the
// tradesperson accepts) the history stays readable but sending is disabled.
// Mirrors the insert policy in supabase/migrations/011_create_messages.sql.
const CHAT_OPEN_STATUSES = ['accepted', 'awaiting_confirmation'];
const MAX_LENGTH = 2000;

function formatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function BookingChat({
  bookingId,
  bookingStatus,
  currentUserId,
  showHeading = true,
  embedded = false,
}) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const listRef = useRef(null);
  const sendingRef = useRef(false);

  const chatOpen = CHAT_OPEN_STATUSES.includes(bookingStatus);

  const addMessages = useCallback((incoming) => {
    setMessages((current) => {
      const known = new Set(current.map((message) => message.id));
      const fresh = incoming.filter((message) => !known.has(message.id));
      if (fresh.length === 0) return current;
      return [...current, ...fresh].sort((a, b) => a.id - b.id);
    });
  }, []);

  // Tell the database this user has now seen everything in this chat, so the
  // unread dots and counts elsewhere in the app clear.
  const markRead = useCallback(async () => {
    const { error } = await supabase.rpc('mark_booking_messages_read', {
      p_booking_id: bookingId,
    });
    if (error) {
      console.error('Failed to mark messages as read:', error);
      return;
    }
    notifyMessagesRead();
  }, [bookingId]);

  useEffect(() => {
    let cancelled = false;

    async function loadMessages() {
      setLoading(true);
      setLoadError('');

      const { data, error } = await supabase
        .from('messages')
        .select('id, booking_id, sender_id, body, created_at')
        .eq('booking_id', bookingId)
        .order('id', { ascending: true });

      if (cancelled) return;

      if (error) {
        console.error('Failed to load messages:', error);
        setLoadError('Messages could not be loaded. Please refresh the page.');
      } else {
        setMessages(data || []);
        if (data && data.length > 0) markRead();
      }
      setLoading(false);
    }

    loadMessages();

    const channel = supabase
      .channel(`booking-messages-${bookingId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `booking_id=eq.${bookingId}`,
        },
        (payload) => {
          addMessages([payload.new]);
          // A reply that arrives while this chat is open counts as read.
          if (
            payload.new.sender_id !== currentUserId &&
            document.visibilityState === 'visible'
          ) {
            markRead();
          }
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [bookingId, currentUserId, addMessages, markRead]);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  async function handleSend(event) {
    event.preventDefault();

    const body = draft.trim();
    if (!body || sendingRef.current || !chatOpen) return;

    sendingRef.current = true;
    setSending(true);
    setSendError('');

    const { data, error } = await supabase
      .from('messages')
      .insert({ booking_id: bookingId, body })
      .select('id, booking_id, sender_id, body, created_at')
      .single();

    sendingRef.current = false;
    setSending(false);

    if (error) {
      console.error('Failed to send message:', error);
      setSendError(
        error.message?.includes('rate_limit')
          ? 'You are sending messages too quickly. Please wait a moment and try again.'
          : 'Your message could not be sent. Please try again.'
      );
      return;
    }

    setDraft('');
    addMessages([data]);
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      handleSend(event);
    }
  }

  return (
    <div
      style={
        embedded
          ? { padding: '16px' }
          : {
              background: 'white',
              borderRadius: '16px',
              padding: '24px',
              border: '1px solid #e5e7eb',
              marginBottom: '20px',
            }
      }
    >
      {showHeading && (
        <h2
          style={{
            margin: '0 0 16px',
            color: '#0B1F2A',
            fontSize: '1.1rem',
            fontWeight: '800',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <MessageCircle size={18} aria-hidden="true" />
          Messages
        </h2>
      )}

      <div
        ref={listRef}
        role="log"
        aria-live="polite"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          maxHeight: '360px',
          minHeight: '120px',
          overflowY: 'auto',
          padding: '12px',
          background: '#f9fafb',
          borderRadius: '12px',
          marginBottom: '14px',
        }}
      >
        {loading ? (
          <p style={{ margin: 'auto', color: '#6B7280', fontSize: '0.9rem' }}>
            Loading messages...
          </p>
        ) : loadError ? (
          <p
            role="alert"
            style={{
              margin: 'auto',
              color: '#B91C1C',
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <AlertTriangle size={14} aria-hidden="true" />
            {loadError}
          </p>
        ) : messages.length === 0 ? (
          <p style={{ margin: 'auto', color: '#6B7280', fontSize: '0.9rem' }}>
            {chatOpen
              ? 'No messages yet. Say hello and agree the details of the job.'
              : 'No messages on this job.'}
          </p>
        ) : (
          messages.map((message) => {
            const mine = message.sender_id === currentUserId;
            return (
              <div
                key={message.id}
                style={{
                  alignSelf: mine ? 'flex-end' : 'flex-start',
                  maxWidth: '80%',
                }}
              >
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: mine ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                    background: mine ? '#1F6F8B' : 'white',
                    color: mine ? '#FFFFFF' : '#0B1F2A',
                    border: mine ? '1px solid #1F6F8B' : '1px solid #e5e7eb',
                    fontSize: '0.92rem',
                    lineHeight: 1.45,
                    whiteSpace: 'pre-wrap',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {message.body}
                </div>
                <p
                  style={{
                    margin: '4px 4px 0',
                    color: '#9CA3AF',
                    fontSize: '0.72rem',
                    textAlign: mine ? 'right' : 'left',
                  }}
                >
                  {mine ? 'You' : 'Them'} · {formatTime(message.created_at)}
                </p>
              </div>
            );
          })
        )}
      </div>

      {chatOpen ? (
        <form onSubmit={handleSend}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value.slice(0, MAX_LENGTH))}
              onKeyDown={handleKeyDown}
              placeholder="Write a message"
              aria-label="Write a message"
              rows={2}
              style={{
                flex: 1,
                padding: '10px 12px',
                border: '1.5px solid #e5e7eb',
                borderRadius: '10px',
                fontSize: '0.95rem',
                fontFamily: 'inherit',
                resize: 'vertical',
                boxSizing: 'border-box',
              }}
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              style={{
                padding: '11px 16px',
                border: 'none',
                borderRadius: '10px',
                background: '#1F6F8B',
                color: '#FFFFFF',
                fontWeight: 700,
                cursor: sending || !draft.trim() ? 'not-allowed' : 'pointer',
                opacity: sending || !draft.trim() ? 0.6 : 1,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {sending ? (
                <Loader2 size={16} className="hd-spin" aria-hidden="true" />
              ) : (
                <Send size={16} aria-hidden="true" />
              )}
              Send
            </button>
          </div>

          {sendError && (
            <p
              role="alert"
              style={{
                margin: '8px 0 0',
                color: '#B91C1C',
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <AlertTriangle size={14} aria-hidden="true" />
              {sendError}
            </p>
          )}
        </form>
      ) : (
        <p
          style={{
            margin: 0,
            color: '#6B7280',
            fontSize: '0.88rem',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Lock size={14} aria-hidden="true" />
          {bookingStatus === 'pending'
            ? 'Messaging opens once the tradesperson accepts this job.'
            : 'Messaging is closed because this job is no longer active.'}
        </p>
      )}
    </div>
  );
}
