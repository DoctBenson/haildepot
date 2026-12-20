# Security

HailDepot talks to Supabase directly from the browser using the public anon
key. That key is not a secret; the database rules are what protect the data.

## What protects the data

- **Row Level Security on every table.** Customers see only their own bookings,
  messages, notifications and estimates. See `database.md` for the rules.
- **Profiles:** tradesperson profiles are public (that is the product); a customer's
  profile is visible only to that customer and to a tradesperson they have a booking with (014).
- **Rules live in the database,** not the UI: booking status changes, one review per
  booking, no booking yourself, message and booking rate limits.
- **Notifications** are created only by database triggers, so they cannot be faked.
- **Verification:** `is_verified` and `jobs_completed` cannot be written from the browser (006).
- **Secrets:** `.env.local` is never committed. Payment and messaging provider keys
  must only ever be used on the server.

## Headers

`next.config.mjs` sends `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`,
`Permissions-Policy` and `Strict-Transport-Security` on every response.

The Content Security Policy is sent as **report-only**. To enforce it:
1. Open every main page with the browser console open and look for
   "Content Security Policy" messages.
2. Add any legitimate source they name to the policy in `next.config.mjs`.
3. When the console is clean, change `Content-Security-Policy-Report-Only` to
   `Content-Security-Policy`.

## Rate limits (014)

Messages: 20 per minute and 300 per hour per user. Booking requests: 10 per hour and
30 per day per customer. The app shows a friendly message when a limit is hit.

## Dependencies and checks

GitHub Actions (`.github/workflows/ci.yml`) runs lint, `npm audit --audit-level=high`
and a build on every push and pull request. Fix audit failures with `npm audit fix`;
avoid `--force` unless the change has been tested.

## Still to do

- Report and block users, and a moderation queue (planned with the admin dashboard)
- Error monitoring
- Automated tests
- Confirm the Supabase plan's backup and point-in-time recovery coverage before launch
