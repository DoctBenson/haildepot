'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../app/supabaseClient';

const PAGE_SIZE = 30;
const COLUMNS = 'id, type, title, body, booking_id, link, read_at, created_at';

/**
 * The signed-in user's latest notifications, with an unread count. New ones
 * arrive in realtime; the list is also refreshed when the tab regains focus
 * in case a realtime event was missed while the tab was in the background.
 */
export default function useNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [signedIn, setSignedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data, error: queryError } = await supabase
      .from('notifications')
      .select(COLUMNS)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE);

    if (queryError) {
      console.error('Failed to load notifications:', queryError);
      setError('Notifications could not be loaded.');
    } else {
      setError('');
      setNotifications(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let channel = null;

    async function start() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (cancelled) return;

      if (!session) {
        setSignedIn(false);
        setLoading(false);
        return;
      }

      setSignedIn(true);
      await load();
      if (cancelled) return;

      channel = supabase
        .channel(`notifications-${Math.random().toString(36).slice(2)}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${session.user.id}`,
          },
          (payload) => {
            setNotifications((current) =>
              current.some((item) => item.id === payload.new.id)
                ? current
                : [payload.new, ...current].slice(0, PAGE_SIZE)
            );
          }
        )
        .subscribe();
    }

    start();

    const refreshOnFocus = () => {
      if (!cancelled) load();
    };
    window.addEventListener('focus', refreshOnFocus);

    return () => {
      cancelled = true;
      window.removeEventListener('focus', refreshOnFocus);
      if (channel) supabase.removeChannel(channel);
    };
  }, [load]);

  const markRead = useCallback(
    async (id) => {
      const readAt = new Date().toISOString();
      setNotifications((current) =>
        current.map((item) => (item.id === id && !item.read_at ? { ...item, read_at: readAt } : item))
      );

      const { error: updateError } = await supabase
        .from('notifications')
        .update({ read_at: readAt })
        .eq('id', id)
        .is('read_at', null);

      if (updateError) {
        console.error('Failed to mark notification as read:', updateError);
        load();
      }
    },
    [load]
  );

  const markAllRead = useCallback(async () => {
    const readAt = new Date().toISOString();
    setNotifications((current) =>
      current.map((item) => (item.read_at ? item : { ...item, read_at: readAt }))
    );

    const { error: updateError } = await supabase
      .from('notifications')
      .update({ read_at: readAt })
      .is('read_at', null);

    if (updateError) {
      console.error('Failed to mark notifications as read:', updateError);
      load();
    }
  }, [load]);

  const unreadCount = useMemo(
    () => notifications.reduce((sum, item) => sum + (item.read_at ? 0 : 1), 0),
    [notifications]
  );

  return { notifications, unreadCount, signedIn, loading, error, markRead, markAllRead };
}
