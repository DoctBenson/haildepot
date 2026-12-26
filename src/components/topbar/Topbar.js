'use client';

import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import NotificationBell from './NotificationBell';
import { TAB_PAGES } from '../../lib/tabPages';

// Plain strip at the top of signed-in pages: a back arrow on inner pages and
// the notification bell. No logo or title bar; pages carry their own heading
// and navigation lives in the bottom tab bar.
export default function Topbar({ actions, children }) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const isTabPage = TAB_PAGES.has(pathname);

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push('/');
  }

  return (
    <header className={`dashboard-topbar${isTabPage ? ' is-tab-page' : ''}`}>
      <div className="topbar-heading">
        {!isTabPage && (
          <button type="button" className="topbar-back-button" aria-label="Go back" onClick={goBack}>
            <ArrowLeft size={24} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="topbar-actions">
        {children ?? actions}
        <NotificationBell />
      </div>
    </header>
  );
}
