'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Briefcase, MessageCircle } from 'lucide-react';
import { DashboardShellProvider } from '../../components/dashboard/DashboardShellContext';
import Sidebar from '../../components/sidebar/Sidebar';
import { supabase } from '../supabaseClient';
import useCurrentUser from '../../lib/useCurrentUser';
import LoggedOutPrompt from '../../components/auth/LoggedOutPrompt';
import PublicHeader from '../../components/dashboard/PublicHeader';
import Skeleton from '../../components/ui/Skeleton';

// Tabs that visitors may open. Instead of bouncing them to the login page, we
// explain what the tab is for and offer to log in.
const VISITOR_PROMPTS = {
  '/jobs': {
    icon: Briefcase,
    title: 'Jobs',
    heading: 'No jobs yet',
    text: 'When you book a tradesperson, you will find your jobs here. Log in or sign up to get started.',
  },
  '/dashboard/messages': {
    icon: MessageCircle,
    title: 'Messages',
    heading: 'Log in to read messages',
    text: 'Once you log in, you will find your conversations with tradespeople and customers here.',
  },
};

export default function DashboardLayout({ children }) {
  const [isNavigationOpen, setIsNavigationOpen] = useState(false);
  const [isMobileNavigation, setIsMobileNavigation] = useState(false);
  const [logoutHandler, setLogoutHandler] = useState(null);
  const [role, setRole] = useState(null);
  const navigationTriggerRef = useRef(null);
  const pathname = usePathname();
  const currentUser = useCurrentUser();

  const closeNavigation = useCallback((restoreFocus = true) => {
    setIsNavigationOpen((wasOpen) => {
      if (wasOpen && restoreFocus) {
        requestAnimationFrame(() => {
          const trigger = navigationTriggerRef.current?.current;
          if (trigger?.isConnected) trigger.focus();
        });
      }

      return false;
    });
  }, []);

  const setNavigationTriggerRef = useCallback((ref) => {
    navigationTriggerRef.current = ref;
  }, []);

  useEffect(() => {
    const loadUserRole = async () => {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          setRole(null);
          return;
        }

        const { data: profile, error } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();

        if (error) {
          console.error('Failed to load user role:', error);
          setRole(null);
          return;
        }

        setRole(profile?.role ?? null);
      } catch {
        setRole(null);
      }
    };

    loadUserRole();
  }, []);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') closeNavigation();
    };

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [closeNavigation]);

  useEffect(() => {
    if (!isNavigationOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isNavigationOpen]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1101px)');

    const updateNavigationMode = (event) => {
      const isDesktop = event.matches;
      setIsMobileNavigation(!isDesktop);

      if (isDesktop) closeNavigation(false);
    };

    updateNavigationMode(mediaQuery);
    mediaQuery.addEventListener('change', updateNavigationMode);

    return () => mediaQuery.removeEventListener('change', updateNavigationMode);
  }, [closeNavigation]);

  const handleLogout = () => {
    closeNavigation(false);
    logoutHandler?.();
  };

  const visitorPrompt = VISITOR_PROMPTS[pathname];

  if (visitorPrompt && currentUser.status === 'loading') {
    return (
      <div style={{ padding: '48px 20px', maxWidth: '560px', margin: '0 auto' }} aria-busy="true">
        <Skeleton width="40%" height={32} style={{ marginBottom: 24 }} />
        <Skeleton width="100%" height={120} />
      </div>
    );
  }

  if (visitorPrompt && currentUser.status === 'visitor') {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--hd-surface)' }}>
        <PublicHeader />
        <LoggedOutPrompt {...visitorPrompt} />
      </div>
    );
  }

  return (
    <DashboardShellProvider
      value={{
        openNavigation: () => setIsNavigationOpen(true),
        isNavigationOpen,
        setLogoutHandler,
        setNavigationTriggerRef,
      }}
    >
      <div className="dashboard-shell">
        <Sidebar
          role={role}
          isOpen={isNavigationOpen}
          isDrawer={isMobileNavigation}
          onClose={closeNavigation}
          onLogout={handleLogout}
        />

        <main
          className="dashboard-main"
          inert={isMobileNavigation && isNavigationOpen}
        >
          {children}
        </main>
      </div>
    </DashboardShellProvider>
  );
}
