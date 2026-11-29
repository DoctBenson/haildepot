BEGIN;

-- SECURITY FIX: 006 and 007 carefully restricted which COLUMNS clients
-- can write on profiles/bookings, but neither migration ever enabled
-- Row Level Security on these tables, and no SELECT policy exists for
-- either. GRANT SELECT is a table-level privilege, not a row filter, so
-- every authenticated user has been able to read every row in both
-- tables -- every customer's and tradesperson's bookings (location,
-- description, amount) and every profile -- regardless of ownership.
-- The booking status-transition trigger (007) still protects WRITES
-- correctly; this closes the READ gap.

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Profiles are publicly readable" ON public.profiles;
CREATE POLICY "Profiles are publicly readable"
ON public.profiles
FOR SELECT
TO anon, authenticated
USING (true);
-- Profiles intentionally stay publicly readable: tradesperson profiles
-- are browsed at /tradespeople and /tradesperson/[id] by logged-out
-- visitors. If any column on profiles should NOT be world-readable
-- (e.g. phone), move it to a separate table before tightening this.

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

-- Only the customer or the tradesperson on a booking may read it.
DROP POLICY IF EXISTS "Participants can view their bookings" ON public.bookings;
CREATE POLICY "Participants can view their bookings"
ON public.bookings
FOR SELECT
TO authenticated
USING (auth.uid() = customer_id OR auth.uid() = tradesperson_id);

-- UPDATE is still gated by enforce_booking_status_transition_trigger,
-- which already checks auth.uid() against OLD.customer_id /
-- OLD.tradesperson_id per transition -- this policy just ensures RLS
-- is satisfied for the underlying row before the trigger runs.
DROP POLICY IF EXISTS "Participants can update their bookings" ON public.bookings;
CREATE POLICY "Participants can update their bookings"
ON public.bookings
FOR UPDATE
TO authenticated
USING (auth.uid() = customer_id OR auth.uid() = tradesperson_id)
WITH CHECK (auth.uid() = customer_id OR auth.uid() = tradesperson_id);

COMMIT;
