'use client';

import { usePathname } from 'next/navigation';
import { Briefcase, MessageCircle } from 'lucide-react';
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
  const pathname = usePathname();
  const currentUser = useCurrentUser();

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
    <div className="dashboard-shell">
      <main className="dashboard-main">{children}</main>
    </div>
  );
}
