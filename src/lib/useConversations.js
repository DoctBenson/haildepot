'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../app/supabaseClient';

// Fired after the signed-in user reads a chat, so every open copy of
// useConversations (sidebar badge, dashboards, inbox) refreshes its counts.
export const MESSAGES_READ_EVENT = 'haildepot:messages-read';

export function notifyMessagesRead() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(MESSAGES_READ_EVENT));
  }
}

/**
 * The signed-in user's conversations (bookings that have messages), newest
 * first, with unread counts. Refreshes itself when a new message arrives,
 * when a chat is read, and when the tab regains focus.
 */
export default function useConversations({ enabled = true } = {}) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refreshTimer = useRef(null);

  const refresh = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      setConversations([]);
      setLoading(false);
      return;
    }

    const { data, error: rpcError } = await supabase.rpc('list_my_conversations');

    if (rpcError) {
      console.error('Failed to load conversations:', rpcError);
      setError('Messages could not be loaded.');
    } else {
      setError('');
      setConversations(
        (data || []).map((row) => ({
          ...row,
          unread_count: Number(row.unread_count) || 0,
        }))
      );
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;

    function scheduleRefresh() {
      clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(refresh, 250);
    }

    // Initial load goes through the same timer as later refreshes.
    refreshTimer.current = setTimeout(refresh, 0);

    // Row security limits these events to messages in the user's own bookings.
    const channelName = `conversations-${Math.random().toString(36).slice(2)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        scheduleRefresh
      )
      .subscribe();

    window.addEventListener(MESSAGES_READ_EVENT, scheduleRefresh);
    window.addEventListener('focus', scheduleRefresh);

    return () => {
      clearTimeout(refreshTimer.current);
      window.removeEventListener(MESSAGES_READ_EVENT, scheduleRefresh);
      window.removeEventListener('focus', scheduleRefresh);
      supabase.removeChannel(channel);
    };
  }, [enabled, refresh]);

  const unreadByBooking = useMemo(() => {
    const map = {};
    for (const conversation of conversations) {
      map[conversation.booking_id] = conversation.unread_count;
    }
    return map;
  }, [conversations]);

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, item) => sum + item.unread_count, 0),
    [conversations]
  );

  return { conversations, unreadByBooking, unreadTotal, loading, error, refresh };
}
