BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Profile privacy
--
-- Migration 009 made every profile readable by everyone, including logged-out
-- visitors, so any customer's name, phone number and location could be
-- downloaded with the public key. Tradespeople are meant to be public;
-- customers are not. After this migration:
--   * everyone can read tradesperson profiles (browsing, booking, WhatsApp);
--   * a signed-in user can read their own profile;
--   * a signed-in user can read the profile of the person on the other side of
--     one of their bookings (for names in jobs, messages and notifications).
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS "Profiles are publicly readable" ON public.profiles;
DROP POLICY IF EXISTS "Tradesperson profiles are public" ON public.profiles;
DROP POLICY IF EXISTS "Users can read their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Booking participants can read each other" ON public.profiles;

CREATE POLICY "Tradesperson profiles are public"
ON public.profiles
FOR SELECT
TO anon, authenticated
USING (role = 'tradesperson');

CREATE POLICY "Users can read their own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (id = auth.uid());

CREATE POLICY "Booking participants can read each other"
ON public.profiles
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.bookings b
        WHERE (b.customer_id = auth.uid() AND b.tradesperson_id = profiles.id)
           OR (b.tradesperson_id = auth.uid() AND b.customer_id = profiles.id)
    )
);

-- ---------------------------------------------------------------------------
-- 2. Rate limits
--
-- Row security decides who may do something; it does not stop one person doing
-- it thousands of times. These limits are enforced by the database, so they
-- cannot be bypassed from the browser. The app shows a friendly message when
-- it sees the "rate_limit" text in the error.
-- ---------------------------------------------------------------------------

-- Bookings had no timestamp, so there was nothing to count over time.
ALTER TABLE public.bookings
    ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS bookings_customer_created_idx
    ON public.bookings (customer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS messages_sender_created_idx
    ON public.messages (sender_id, created_at DESC);

-- At most 20 messages per minute and 300 per hour per user.
CREATE OR REPLACE FUNCTION public.enforce_message_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    last_minute integer;
    last_hour integer;
BEGIN
    SELECT COUNT(*) FILTER (WHERE created_at > now() - interval '1 minute'),
           COUNT(*)
    INTO last_minute, last_hour
    FROM public.messages
    WHERE sender_id = NEW.sender_id
      AND created_at > now() - interval '1 hour';

    IF last_minute >= 20 THEN
        RAISE EXCEPTION 'rate_limit: too many messages, please wait a minute'
            USING ERRCODE = 'P0001';
    END IF;

    IF last_hour >= 300 THEN
        RAISE EXCEPTION 'rate_limit: message limit reached, please try again later'
            USING ERRCODE = 'P0001';
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_message_rate_limit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS messages_rate_limit ON public.messages;
CREATE TRIGGER messages_rate_limit
BEFORE INSERT ON public.messages
FOR EACH ROW
EXECUTE FUNCTION public.enforce_message_rate_limit();

-- At most 10 booking requests per hour and 30 per day per customer.
CREATE OR REPLACE FUNCTION public.enforce_booking_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    last_hour integer;
    last_day integer;
BEGIN
    SELECT COUNT(*) FILTER (WHERE created_at > now() - interval '1 hour'),
           COUNT(*)
    INTO last_hour, last_day
    FROM public.bookings
    WHERE customer_id = NEW.customer_id
      AND created_at > now() - interval '1 day';

    IF last_hour >= 10 THEN
        RAISE EXCEPTION 'rate_limit: too many booking requests, please try again later'
            USING ERRCODE = 'P0001';
    END IF;

    IF last_day >= 30 THEN
        RAISE EXCEPTION 'rate_limit: daily booking limit reached, please try again tomorrow'
            USING ERRCODE = 'P0001';
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_booking_rate_limit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS bookings_rate_limit ON public.bookings;
CREATE TRIGGER bookings_rate_limit
BEFORE INSERT ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION public.enforce_booking_rate_limit();

COMMIT;
