
BEGIN;

-- 1. Set the default status and restrict valid status values.
ALTER TABLE public.bookings
    ALTER COLUMN status SET DEFAULT 'pending';

ALTER TABLE public.bookings
    ALTER COLUMN status SET NOT NULL;

ALTER TABLE public.bookings
    ADD CONSTRAINT bookings_status_allowed_check
    CHECK (
        status IN (
            'pending',
            'accepted',
            'declined',
            'awaiting_confirmation',
            'completed'
        )
    );

-- 2. Remove broad and column-level write permissions from
-- ordinary client roles. Preserve their required read access.
REVOKE ALL PRIVILEGES ON TABLE public.bookings
FROM anon, authenticated;

REVOKE INSERT (
    id, customer_id, tradesperson_id, service,
    description, location, date, status, amount
) ON public.bookings FROM anon, authenticated;

REVOKE UPDATE (
    id, customer_id, tradesperson_id, service,
    description, location, date, status, amount
) ON public.bookings FROM anon, authenticated;

REVOKE DELETE, REFERENCES, TRIGGER
ON TABLE public.bookings
FROM anon, authenticated;

GRANT SELECT ON public.bookings TO authenticated;

-- Clients can create a booking request without supplying
-- an ID or initial status.
GRANT INSERT (
    customer_id, tradesperson_id, service,
    description, location, date
) ON public.bookings TO authenticated;

-- Status is the only field clients may update.
GRANT UPDATE (status)
ON public.bookings TO authenticated;

-- 3. Only the signed-in customer may create a pending booking.

-- Check tradesperson eligibility using a restricted database function.
CREATE OR REPLACE FUNCTION public.is_available_tradesperson(
    p_profile_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles AS p
        WHERE p.id = p_profile_id
          AND p.role = 'tradesperson'
          AND p.is_available IS TRUE
    );
$$;

REVOKE ALL ON FUNCTION public.is_available_tradesperson(uuid)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_available_tradesperson(uuid)
TO authenticated;

-- Only the signed-in customer may create a pending booking.
DROP POLICY IF EXISTS "Customers can create bookings"
ON public.bookings;

CREATE POLICY "Customers can create bookings"
ON public.bookings
FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() = customer_id
    AND status = 'pending'
    AND (
        tradesperson_id IS NULL
        OR public.is_available_tradesperson(tradesperson_id)
    )
);

-- 4. Enforce the allowed status transitions.

CREATE OR REPLACE FUNCTION public.enforce_booking_status_transition()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
DECLARE
    actor_id uuid;
BEGIN
    actor_id := auth.uid();

    -- Allow trusted database administrators to maintain records.
    IF current_user IN ('postgres', 'supabase_admin') THEN
        RETURN NEW;
    END IF;

    IF actor_id IS NULL THEN
        RAISE EXCEPTION 'Authentication is required.';
    END IF;

    -- Prevent changes to booking identity, ownership, or details.
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.customer_id IS DISTINCT FROM OLD.customer_id
       OR NEW.tradesperson_id IS DISTINCT FROM OLD.tradesperson_id
       OR NEW.service IS DISTINCT FROM OLD.service
       OR NEW.description IS DISTINCT FROM OLD.description
       OR NEW.location IS DISTINCT FROM OLD.location
       OR NEW.date IS DISTINCT FROM OLD.date
       OR NEW.amount IS DISTINCT FROM OLD.amount THEN
        RAISE EXCEPTION 'Protected booking fields cannot be changed.';
    END IF;

    -- Assigned tradesperson: pending -> accepted or declined.
    IF actor_id = OLD.tradesperson_id
       AND OLD.status = 'pending'
       AND NEW.status IN ('accepted', 'declined') THEN
        RETURN NEW;
    END IF;

    -- Assigned tradesperson: accepted -> awaiting confirmation.
    IF actor_id = OLD.tradesperson_id
       AND OLD.status = 'accepted'
       AND NEW.status = 'awaiting_confirmation' THEN
        RETURN NEW;
    END IF;

    -- Customer: awaiting confirmation -> completed.
    IF actor_id = OLD.customer_id
       AND OLD.status = 'awaiting_confirmation'
       AND NEW.status = 'completed' THEN
        RETURN NEW;
    END IF;

    RAISE EXCEPTION 'This booking status transition is not permitted.';
END;
$$;


DROP TRIGGER IF EXISTS enforce_booking_status_transition_trigger
ON public.bookings;

CREATE TRIGGER enforce_booking_status_transition_trigger
BEFORE UPDATE ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION public.enforce_booking_status_transition();

-- 5. Enforce booking-to-profile relationships.
ALTER TABLE public.bookings
    ADD CONSTRAINT bookings_customer_id_fkey
    FOREIGN KEY (customer_id)
    REFERENCES public.profiles(id)
    NOT VALID;

ALTER TABLE public.bookings
    VALIDATE CONSTRAINT bookings_customer_id_fkey;

ALTER TABLE public.bookings
    ADD CONSTRAINT bookings_tradesperson_id_fkey
    FOREIGN KEY (tradesperson_id)
    REFERENCES public.profiles(id)
    NOT VALID;

ALTER TABLE public.bookings
    VALIDATE CONSTRAINT bookings_tradesperson_id_fkey;

COMMIT;
