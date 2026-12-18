BEGIN;

-- A user must never be both the customer and the tradesperson on the same
-- booking. Without this, one account could accept, finish and "confirm" its
-- own job, then review itself, which defeats the trust system.
--
-- The existing insert policy (007) only checks that the chosen profile is an
-- available tradesperson, so a tradesperson booking their own profile passed.
--
-- NOT VALID: new and updated rows are enforced immediately, but any
-- self-booking that already exists (test data) does not make this migration
-- fail. Such rows can no longer change status, which is the safe outcome.
ALTER TABLE public.bookings
    DROP CONSTRAINT IF EXISTS bookings_customer_not_tradesperson_check;

ALTER TABLE public.bookings
    ADD CONSTRAINT bookings_customer_not_tradesperson_check
    CHECK (customer_id IS DISTINCT FROM tradesperson_id) NOT VALID;

COMMIT;
