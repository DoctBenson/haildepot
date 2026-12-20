'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell,
  CalendarPlus,
  CheckCircle2,
  XCircle,
  Hammer,
  ShieldCheck,
  Star,
  CheckCheck,
  BadgeCheck,
  ShieldAlert,
  Flag,
} from 'lucide-react';
import useNotifications from '../../lib/useNotifications';

const TYPE_STYLES = {
  booking_requested: { icon: CalendarPlus, color: '#1D4ED8', background: '#DBEAFE' },
  booking_accepted: { icon: CheckCircle2, color: '#166534', background: '#DCFCE7' },
  booking_declined: { icon: XCircle, color: '#B91C1C', background: '#FEE2E2' },
  work_finished: { icon: Hammer, color: '#7E22CE', background: '#F3E8FF' },
  job_completed: { icon: ShieldCheck, color: '#166534', background: '#DCFCE7' },
  review_received: { icon: Star, color: '#B45309', background: '#FEF3C7' },
  verification_submitted: { icon: BadgeCheck, color: '#1D4ED8', background: '#DBEAFE' },
  verification_approved: { icon: BadgeCheck, color: '#166534', background: '#DCFCE7' },
  verification_rejected: { icon: XCircle, color: '#B91C1C', background: '#FEE2E2' },
  verification_revoked: { icon: ShieldAlert, color: '#B91C1C', background: '#FEE2E2' },
  report_filed: { icon: Flag, color: '#B45309', background: '#FEF3C7' },
  report_update: { icon: Flag, color: '#166534', background: '#DCFCE7' },
};

const FALLBACK_STYLE = { icon: Bell, color: '#4B5563', background: '#F3F4F6' };

function timeAgo(value) {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export default function NotificationBell() {
  const router = useRouter();
  const { notifications, unreadCount, signedIn, loading, error, markRead, markAllRead } =
    useNotifications();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    function closeOnOutsideClick(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  if (!signedIn) return null;

  function openNotification(item) {
    if (!item.read_at) markRead(item.id);
    setOpen(false);
    if (item.link) router.push(item.link);
    else if (item.booking_id) router.push(`/jobs/${item.booking_id}`);
  }

  return (
    <div className="hd-bell-wrap" ref={wrapperRef}>
      <button
        type="button"
        ref={buttonRef}
        className="hd-bell-button"
        aria-label={
          unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'
        }
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((wasOpen) => !wasOpen)}
      >
        <Bell size={22} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="hd-bell-badge" aria-hidden="true">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="hd-notif-panel" role="region" aria-label="Notifications">
          <div className="hd-notif-header">
            <h3>Notifications</h3>
            {unreadCount > 0 && (
              <button type="button" className="hd-notif-markall" onClick={markAllRead}>
                <CheckCheck size={14} aria-hidden="true" />
                Mark all as read
              </button>
            )}
          </div>

          <div className="hd-notif-list">
            {loading ? (
              <p className="hd-notif-empty">Loading...</p>
            ) : error ? (
              <p className="hd-notif-empty" role="alert" style={{ color: '#B91C1C' }}>
                {error}
              </p>
            ) : notifications.length === 0 ? (
              <p className="hd-notif-empty">You are all caught up. New activity on your jobs will show here.</p>
            ) : (
              notifications.map((item) => {
                const style = TYPE_STYLES[item.type] || FALLBACK_STYLE;
                const Icon = style.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`hd-notif-item${item.read_at ? '' : ' is-unread'}`}
                    onClick={() => openNotification(item)}
                  >
                    <span
                      className="hd-notif-icon"
                      style={{ background: style.background, color: style.color }}
                      aria-hidden="true"
                    >
                      <Icon size={16} />
                    </span>
                    <span className="hd-notif-text">
                      <span className="hd-notif-title">{item.title}</span>
                      <span className="hd-notif-body">{item.body}</span>
                      <span className="hd-notif-time">{timeAgo(item.created_at)}</span>
                    </span>
                    {!item.read_at && (
                      <span className="hd-unread-dot" aria-label="Unread" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
