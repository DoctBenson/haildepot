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

The Content Security Policy is **enforced** (it was tested in report-only mode first and the
console was clean). If a legitimate image, script or connection is ever blocked, the browser
console shows a "Content Security Policy" message naming the source. Add that source to the
policy in `next.config.mjs`. To go back to logging only, rename the header to
`Content-Security-Policy-Report-Only`.

## Rate limits (014)

Messages: 20 per minute and 300 per hour per user. Booking requests: 10 per hour and
30 per day per customer. The app shows a friendly message when a limit is hit.

## Dependencies and checks

GitHub Actions (`.github/workflows/ci.yml`) runs lint, `npm audit --audit-level=high`
and a build on every push and pull request. Fix audit failures with `npm audit fix`;
avoid `--force` unless the change has been tested.

## Still to do

- Block users and suspend accounts (reporting and the moderation queue exist since 015)
- Error monitoring
- Automated tests
- Confirm the Supabase plan's backup and point-in-time recovery coverage before launch

## Admins and verification (015)

- Admins are rows in `public.admins`. The browser cannot write that table; the owner adds an admin by hand in the Supabase SQL Editor.
- Every admin action runs through a database function that checks `is_admin()` first: `review_verification`, `revoke_verification`, `resolve_report`, `admin_overview`. The Admin page only hides itself from non-admins; the database enforces the rule.
- ID photos and work photos are in the private `verification-docs` bucket (5 MB, JPG/PNG/WebP). A file can only be uploaded into a folder named after the uploader, and only the uploader and admins can read it. Admins view files through links that expire after 5 minutes.
- Admins can read a chat only when a report exists for that job.
- Reports: only participants of a booking can report the other person; at most 5 per day.

## Password reset

`/forgot-password` asks Supabase to email a one-time link; the page shows the same message whether or not an account exists, so it cannot be used to discover which emails are registered. The link opens `/reset-password`, which only works while the short reset session exists. After the password is changed the session is ended and the person logs in again. As with email confirmation, the link must be opened in the same browser the request was made from (a Supabase PKCE rule).
