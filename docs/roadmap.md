# Roadmap

## Done

- Registration, login and role onboarding (customer or tradesperson)
- Browse tradespeople with verification badge and average rating
- Booking requests and the booking status workflow
- Customer confirmation of completed work and ratings
- Estimates and invoices
- Row security on profiles, bookings, reviews and financial documents
- Messaging between customer and tradesperson on each booking
- Messages inbox, unread counts in the sidebar, and message buttons on booking cards
- Notification bell for booking and review events
- Security pass: dependency fixes, security headers, rate limits, private customer profiles, CI
- Admin dashboard, tradesperson verification and user reports (migration 015)
- Design foundation: tokens, shared components, toasts, enforced CSP (docs/branding.md)
- Return-to-where-you-were after login or sign-up (`src/lib/returnTo.js`); home page and tradesperson profile redesigned; role-aware dashboards (customer 'Book again', tradesperson 'Today' and profile completeness)
- Forgot password and reset password pages; home page simplified (services grid and role cards removed)
- Tradespeople page redesign: search, trade chips, area, rating and verified filters, sorting, 'worked with you'; customer home search box

## High priority

- Design system rollout, page by page: dashboards (restyle), jobs and messages, login and register pages
- Saved tradespeople (heart) and a public work gallery on profiles
- Destination-first booking: describe the job first, create the account at the last step
- Products Marketplace (fixtures and materials, linked to estimates): after payments; shown as "Soon" in the sidebar
- Build the Reviews and Settings pages (shown as "Soon" in the sidebar); later Customers and Academy

- Email, SMS or WhatsApp alerts for important notifications

## Medium priority

- Payments (mobile money and cards suited to Ghana)
- Admin extras: block users, suspend accounts, audit log
- Analytics
- Search improvements (filters by trade, area and rating)

## Future

- Referral system
- Subscription plans
- AI recommendations
- Mobile apps
- Multi-country expansion

## App shell (in progress)

- Done: bottom tab bar on phones and tablets (customer: Explore, Saved, Jobs, Messages, Profile; tradesperson: Today, Jobs, Messages, Estimates, Profile), logged-out pages for Jobs, Messages, Saved and Profile, saved tradespeople, installable app basics (manifest and icons).
- Next: Explore redesign (search pill, sideways rows), work gallery, destination-first booking, Help and Legal rows once contact details and legal text exist.

## Explore and login sheet (done)

- Explore home: search pill, trade chips, sideways rows ("Available now" and one per trade). The top navbar, hero, trust strip and How it works are removed; a slim header remains only on large screens.
- Profile tab for visitors is a full-screen "Log in or sign up" sheet (email plus Google). Apple sign-in is not offered yet.

## Code sign-in (done)

- The login sheet emails a one-time code (Supabase email OTP). Password login stays as a link for existing accounts.
- Login and logout both land on Explore. Phone-number codes need an SMS provider and are a later step.
- Needs in Supabase: email templates that include the code, and a real SMTP sender (the built-in one is rate limited).

## Sign-up flow (done)

- Profile tab (logged out) is a page with "Log in or sign up", Account settings, Get help and Legal (the last two "Soon"). The button opens the login sheet over the page.
- New accounts: "Let's create your account" (name, email, phone, area, role, trade), then "Everyone belongs here" (community commitment), then Explore with a one-time welcome sheet.
- Later: in-sheet Google account chooser (needs Google Cloud setup), terms and privacy links once real legal text exists, real Help page.

## Sidebar and hamburger removed (done)

- Navigation is the bottom tab bar on every screen size. Inner pages show a back arrow and the notification bell in the header.
- Signed-in Profile tab: avatar card, two shortcut tiles (customer: Jobs, Saved; tradesperson: Estimates, Verification), a promo card, and a menu with Log out.
- Date of birth (18 or older) is collected at account creation and stored privately (migration 017). The older email-and-password register page does not ask for it yet.

## Desktop layout (done)

- Large screens (over 1100px) get a top navigation (logo, Explore/Saved/Jobs/Messages or the tradesperson tabs, "Become a tradesperson", bell, account menu). The bottom tab bar is for phones and tablets.
- Explore on desktop has a segmented search bar (What, Where) and rows with left/right scroll buttons.
