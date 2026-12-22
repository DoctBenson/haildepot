'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../app/supabaseClient';
import DashboardPage from './DashboardPage';
import { signOutToExplore } from '../../lib/session';

// Puts a page that lives outside /dashboard (jobs, estimates) inside the same
// shell as the dashboards: sidebar, top bar and mobile menu. The sidebar comes
// from the layout of the route; this adds the top bar and the logout handler.
export default function AppShellPage({ title, children }) {
  const router = useRouter();
  const [userName, setUserName] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadName() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || cancelled) return;

      const { data } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .maybeSingle();

      if (!cancelled) setUserName(data?.full_name || '');
    }

    loadName();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLogout() {
    await signOutToExplore();
  }

  return (
    <DashboardPage title={title} userName={userName} onLogout={handleLogout}>
      {children}
    </DashboardPage>
  );
}
