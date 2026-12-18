'use client';

import Link from 'next/link';
import { MessageCircle } from 'lucide-react';

// Statuses where a chat exists or has existed. Pending and declined jobs have
// no conversation, so no button is shown for them.
const CHAT_STATUSES = ['accepted', 'awaiting_confirmation', 'completed'];

export default function MessageLink({ booking, unread = 0 }) {
  if (!booking || !CHAT_STATUSES.includes(booking.status)) return null;

  const hasUnread = unread > 0;

  return (
    <Link
      href={`/dashboard/messages?booking=${booking.id}`}
      className={`hd-message-link${hasUnread ? ' has-unread' : ''}`}
      aria-label={
        hasUnread
          ? `Message, ${unread} unread ${unread === 1 ? 'message' : 'messages'}`
          : 'Message'
      }
    >
      <MessageCircle size={14} aria-hidden="true" />
      Message
      {hasUnread && <span className="hd-unread-pill">{unread > 99 ? '99+' : unread}</span>}
    </Link>
  );
}
