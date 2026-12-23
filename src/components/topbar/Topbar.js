'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import NotificationBell from './NotificationBell';
import { TAB_PAGES } from '../../lib/tabPages';

// Header of every signed-in page: a back arrow on inner pages, the page title,
// and the notification bell. Navigation lives in the bottom tab bar.
export default function Topbar({ title, actions, children }) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const isTabPage = TAB_PAGES.has(pathname);

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push('/');
  }

  return (
    <header className="dashboard-topbar">
      <div className="topbar-heading">
        {!isTabPage && (
          <button type="button" className="topbar-back-button" aria-label="Go back" onClick={goBack}>
            <ArrowLeft size={24} aria-hidden="true" />
          </button>
        )}
        <div>
          <Link href="/" className="topbar-brand">
            Hail<span style={{ color: '#1F6F8B' }}>Depot</span>
          </Link>
          <h2 className="topbar-title">{title}</h2>
        </div>
      </div>

      <div className="topbar-actions">
        {children ?? actions}
        <NotificationBell />
      </div>
    </header>
  );
}
