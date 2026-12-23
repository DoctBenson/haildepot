# Architecture

## Stack

- Next.js (App Router) and React, JavaScript
- Supabase: PostgreSQL, Auth and Row Level Security
- lucide-react for all icons (no emoji or unicode symbols in the UI)
- Hosting: Vercel

## Layout

- `src/app/` - pages and routes (`login`, `register`, `onboarding`, `tradespeople`, `tradesperson/[id]`, `book/[id]`, `jobs`, `jobs/[id]`, `dashboard/customer`, `dashboard/tradesperson`, `estimates`, `review/[id]`)
- `src/components/` - shared UI. `booking/BookingStatusActions.js` is the single place where booking status buttons and transitions live; the dashboards and the job page all use it.
- `src/app/dashboard/messages/page.js` - the Messages inbox (conversation list and chat pane)
- `src/lib/useConversations.js` - conversations and unread counts, refreshed in realtime; used by the tab bar, dashboards, jobs list and inbox
- `src/components/topbar/NotificationBell.js` and `src/lib/useNotifications.js` - the notification bell in the top bar
- `src/app/supabaseClient.js` - browser Supabase client
- `supabase/migrations/` - database schema and security rules

## Security model

The browser talks to Supabase directly using the public anon key, so the
database is the security boundary, not the UI. Every table has Row Level
Security, and rules that matter (booking status changes, one review per
booking, no self-booking) are enforced in the database. UI checks exist only
to give friendly messages. See `database.md`.

## Conventions

- New database changes go in a new numbered migration, never an edit to an applied one.
- Status changes go through `BookingStatusActions`, which mirrors the database state machine.
- Never commit `.env.local`.

## Signing in and returning to the page you wanted

`src/lib/returnTo.js` keeps the page a visitor wanted (for example `/book/ID`) in the `?next=` link and in sessionStorage, so it survives Google sign-in and the email confirmation page. Only in-app paths are accepted (never full web addresses, never login or register pages, never the other role's dashboard), and the saved value expires after 30 minutes. Login, register, onboarding and the auth callback all end by calling `resolveDestination(role)`.

`src/components/dashboard/AdaptiveShell.js` lets one page serve both audiences: signed-in users see the top bar and bottom tab bar, visitors see a simple public header. The tradespeople list and tradesperson profiles use it.
