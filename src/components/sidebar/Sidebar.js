'use client';

import { useEffect, useRef } from 'react';

import {
  Home,
  Briefcase,
  Users,
  FileText,
  ShoppingCart,
  Star,
  GraduationCap,
  Settings,
  MessageCircle,
  BadgeCheck,
  ShieldAlert,
  UserSearch,
} from 'lucide-react';

import SidebarItem from './SidebarItem';
import useConversations from '../../lib/useConversations';
import useIsAdmin from '../../lib/useIsAdmin';

const customerMenuItems = [
  { label: 'Home', icon: Home, href: '/dashboard/customer' },
  { label: 'Jobs', icon: Briefcase, href: '/jobs' },
  { label: 'Messages', icon: MessageCircle, href: '/dashboard/messages' },
  { label: 'Tradespeople', icon: UserSearch, href: '/tradespeople' },
  { label: 'Marketplace', icon: ShoppingCart, href: '/marketplace', soon: true },
  { label: 'Reviews', icon: Star, href: '/reviews', soon: true },
  { label: 'Settings', icon: Settings, href: '/settings', soon: true },
];

const tradespersonMenuItems = [
  { label: 'Home', icon: Home, href: '/dashboard/tradesperson' },
  { label: 'Jobs', icon: Briefcase, href: '/jobs' },
  { label: 'Messages', icon: MessageCircle, href: '/dashboard/messages' },
  { label: 'Customers', icon: Users, href: '/customers', soon: true },
  { label: 'Estimates & Invoices', icon: FileText, href: '/estimates' },
  { label: 'Tradespeople', icon: UserSearch, href: '/tradespeople' },
  { label: 'Marketplace', icon: ShoppingCart, href: '/marketplace', soon: true },
  { label: 'Reviews', icon: Star, href: '/reviews', soon: true },
  { label: 'Verification', icon: BadgeCheck, href: '/dashboard/verification' },
  { label: 'Academy', icon: GraduationCap, href: '/academy', soon: true },
  { label: 'Settings', icon: Settings, href: '/settings', soon: true },
];

export default function Sidebar({
  role,
  isOpen = false,
  isDrawer = false,
  onClose,
  onLogout,
}) {
  const navigationRef = useRef(null);
  const { unreadTotal } = useConversations({ enabled: Boolean(role) });

  const handleItemClick = () => onClose?.();

  const { isAdmin } = useIsAdmin();

  const baseItems =
    role === 'tradesperson'
      ? tradespersonMenuItems
      : customerMenuItems;

  const menuItems = isAdmin
    ? [...baseItems, { label: 'Admin', icon: ShieldAlert, href: '/dashboard/admin' }]
    : baseItems;

  const trapFocus = (event) => {
    if (!isDrawer || !isOpen || event.key !== 'Tab') return;

    const focusableElements = [
      ...navigationRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      ),
    ].filter((element) => !element.hasAttribute('inert'));

    if (focusableElements.length === 0) {
      event.preventDefault();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  };

  useEffect(() => {
    if (!isDrawer || !isOpen) return;

    navigationRef.current?.querySelector('a, button')?.focus();
  }, [isDrawer, isOpen]);

  return (
    <>
      <button
        type="button"
        className={`dashboard-drawer-backdrop${isOpen ? ' is-open' : ''}`}
        aria-label="Close navigation menu"
        tabIndex={-1}
        onClick={onClose}
      />

      <aside
        ref={navigationRef}
        id="dashboard-navigation"
        className={`dashboard-sidebar${isOpen ? ' is-open' : ''}`}
        aria-label="Dashboard navigation"
        aria-hidden={isDrawer && !isOpen}
        inert={isDrawer && !isOpen}
        onKeyDown={trapFocus}
      >
        <div className="sidebar-brand">
          Hail<span>Depot</span>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map((item) => (
            <SidebarItem
              key={item.label}
              {...item}
              badge={item.label === 'Messages' ? unreadTotal : 0}
              onClick={handleItemClick}
            />
          ))}
        </nav>

        <button
          type="button"
          className="sidebar-logout"
          onClick={onLogout}
        >
          Log out
        </button>
      </aside>
    </>
  );
}