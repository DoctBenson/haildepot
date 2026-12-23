# Database

PostgreSQL on Supabase. Schema changes live in `supabase/migrations/` and are
applied in numeric order through the Supabase SQL Editor (or `supabase db push`).

## Tables

| Table | Purpose |
| --- | --- |
| `profiles` | One row per user (customer or tradesperson): name, role, trade, location, verification and availability flags. |
| `bookings` | A customer's job request to a tradesperson. Holds service, description, location, date, status and amount. |
| `reviews` | One review per completed booking: rating 1 to 5 and an optional comment. |
| `messages` | Chat messages between the customer and tradesperson on one booking. |
| `booking_message_reads` | Per user and booking, the last message that user has read. Drives unread counts. |
| `notifications` | In-app notifications created by the database when something happens on a booking or review. |
| `estimates`, `estimate_items` | Quotes a tradesperson prepares for a booking. |
| `invoices`, `invoice_items` | Invoices, optionally created from an estimate. |
| `document_sequences` | Per-tradesperson counters for estimate and invoice numbers. |

## Booking status flow

See `ADR-001-Booking-State-Machine.md`.

`pending` to `accepted` or `declined`, then `accepted` to `awaiting_confirmation`
(tradesperson), then `awaiting_confirmation` to `completed` (customer).
A database trigger (`enforce_booking_status_transition_trigger`, migration 007)
enforces who may make each change.

## Access rules (Row Level Security)

| Table | Read | Write |
| --- | --- | --- |
| `profiles` | Tradesperson profiles: everyone. Any profile: its owner, and the other person on a shared booking (014) | A user may insert and update only their own row, and only permitted columns (006) |
| `bookings` | Only the customer and tradesperson on the booking (009) | Customers create pending bookings for available tradespeople; participants may change `status` only, through the trigger (007, 009) |
| `reviews` | Everyone | The customer on a completed booking may insert one review for it (008) |
| `messages` | Only the customer and tradesperson on the booking (011) | Participants may send, only while the booking is `accepted` or `awaiting_confirmation`; sender is set by the database; no edits or deletes (011) |
| `booking_message_reads` | Only your own markers (012) | You can create and move forward only your own markers, on bookings you are part of (012) |
| `notifications` | Only your own (013) | Created only by database triggers; a user may only mark their own as read (013) |
| `admins` | Only your own row (015) | Nobody from the browser; added by hand in Supabase (015) |
| `verification_requests` | The owner and admins (015) | A tradesperson may submit one for themselves; decisions only through `review_verification()` (015) |
| `reports` | The reporter and admins (015) | A booking participant may report the other party; decisions only through `resolve_report()` (015) |
| `saved_tradespeople` | The owner only (016) | The owner may save (max 200) and unsave tradespeople (016) |
| `private_details` | The owner only (017) | The owner adds a date of birth once; a trigger enforces 18 or older (017) |
| estimates, invoices and items | Customer and tradesperson on the booking | Tradesperson only (001) |

## Integrity rules

- A booking's customer and tradesperson must be different users (010).
- Rate limits: 20 messages per minute and 300 per hour; 10 bookings per hour and 30 per day (014).
- One review per booking and rating between 1 and 5 (008).
- Booking status can only be one of the allowed values (007).

## Migration log

| File | What it does |
| --- | --- |
| 001 to 005 | Estimates, invoices, numbering and the functions that create them |
| 006 | Restricts which `profiles` columns clients can write |
| 007 | Booking status rules, insert policy and transition trigger |
| 008 | Formalises the `reviews` table with constraints and policies |
| 009 | Enables row security on `profiles` and `bookings` |
| 010 | Blocks a user from booking themselves |
| 011 | Booking messages with row security and realtime delivery |
| 012 | Unread tracking: read markers, `mark_booking_messages_read()` and `list_my_conversations()` |
| 013 | Notifications table and the triggers that create them (new request, accepted, declined, work finished, completed, review received) |
| 014 | Customer profiles made private, `bookings.created_at`, and rate limits on messages and bookings |
| 015 | Admins, verification requests with a private document bucket, user reports, admin-only review functions, `notifications.link` |
| 016 | Saved tradespeople (the heart on cards and the Saved tab) |
| 017 | Private details table holding date of birth (18 or older), visible only to its owner |
