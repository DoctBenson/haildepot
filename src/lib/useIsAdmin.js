'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../app/supabaseClient';

/**
 * True when the signed-in user has a row in public.admins. This only decides
 * what to SHOW; the database enforces what an admin may actually do.
 */
export default function useIsAdmin() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function check() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        if (!cancelled) setChecked(true);
        return;
      }

      const { data } = await supabase
        .from('admins')
        .select('user_id')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (!cancelled) {
        setIsAdmin(Boolean(data));
        setChecked(true);
      }
    }

    check();
    return () => {
      cancelled = true;
    };
  }, []);

  return { isAdmin, checked };
}
