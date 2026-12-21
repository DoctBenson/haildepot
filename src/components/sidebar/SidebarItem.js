'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function SidebarItem({
  icon: Icon,
  label,
  href = '#',
  onClick,
  badge = 0,
  soon = false,
}) {
  const pathname = usePathname();

  const isActive =
    href !== '#' &&
    (pathname === href || pathname.startsWith(`${href}/`));

  // Pages that are not built yet: shown greyed out, not clickable, and never
  // pre-fetched (which is what produced the 404 errors in the browser console).
  if (soon) {
    return (
      <span className="sidebar-item is-soon" aria-disabled="true">
        <Icon size={20} strokeWidth={2} aria-hidden="true" />
        <span>{label}</span>
        <span className="hd-soon-pill">Soon</span>
      </span>
    );
  }

  return (
    <Link
      href={href}
      className={`sidebar-item${isActive ? ' is-active' : ''}`}
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
    >
      <Icon
        size={20}
        strokeWidth={2}
        aria-hidden="true"
      />
      <span>{label}</span>
      {badge > 0 && (
        <span
          className="hd-unread-pill"
          style={{ marginLeft: 'auto' }}
          aria-label={`${badge} unread`}
        >
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </Link>
  );
}