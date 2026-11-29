BEGIN;

-- The `reviews` table already exists live (the app has been reading and
-- writing it), but it was never captured in a migration, so it has no
-- RLS and no referential integrity. This formalizes it, matching the
-- pattern used for bookings/estimates in 001 and 007.

CREATE TABLE IF NOT EXISTS public.reviews (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id bigint NOT NULL,
    customer_id uuid NOT NULL,
    tradesperson_id uuid NOT NULL,
    rating smallint NOT NULL,
    comment text,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- One review per booking (defense in depth; the /review/[id] page already
-- checks for an existing review before inserting, but that check and the
-- insert are not atomic, so a race could otherwise produce duplicates).
ALTER TABLE public.reviews
    DROP CONSTRAINT IF EXISTS reviews_booking_id_key;
ALTER TABLE public.reviews
    ADD CONSTRAINT reviews_booking_id_key UNIQUE (booking_id);

ALTER TABLE public.reviews
    DROP CONSTRAINT IF EXISTS reviews_rating_range_check;
ALTER TABLE public.reviews
    ADD CONSTRAINT reviews_rating_range_check CHECK (rating BETWEEN 1 AND 5);

ALTER TABLE public.reviews
    DROP CONSTRAINT IF EXISTS reviews_booking_id_fkey;
ALTER TABLE public.reviews
    ADD CONSTRAINT reviews_booking_id_fkey
    FOREIGN KEY (booking_id) REFERENCES public.bookings(id);

ALTER TABLE public.reviews
    DROP CONSTRAINT IF EXISTS reviews_customer_id_fkey;
ALTER TABLE public.reviews
    ADD CONSTRAINT reviews_customer_id_fkey
    FOREIGN KEY (customer_id) REFERENCES public.profiles(id);

ALTER TABLE public.reviews
    DROP CONSTRAINT IF EXISTS reviews_tradesperson_id_fkey;
ALTER TABLE public.reviews
    ADD CONSTRAINT reviews_tradesperson_id_fkey
    FOREIGN KEY (tradesperson_id) REFERENCES public.profiles(id);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Reviews are a public trust signal (shown on /tradesperson/[id] and the
-- browse listing to anyone, logged in or not), so read access is open.
REVOKE ALL PRIVILEGES ON TABLE public.reviews FROM anon, authenticated;
GRANT SELECT ON TABLE public.reviews TO anon, authenticated;

DROP POLICY IF EXISTS "Reviews are publicly readable" ON public.reviews;
CREATE POLICY "Reviews are publicly readable"
ON public.reviews
FOR SELECT
TO anon, authenticated
USING (true);

-- Only the customer on a *completed* booking may review it, only once,
-- and only naming the tradesperson actually on that booking.
GRANT INSERT (
    booking_id, customer_id, tradesperson_id, rating, comment
) ON public.reviews TO authenticated;

DROP POLICY IF EXISTS "Customers can review their completed bookings" ON public.reviews;
CREATE POLICY "Customers can review their completed bookings"
ON public.reviews
FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() = customer_id
    AND EXISTS (
        SELECT 1
        FROM public.bookings b
        WHERE b.id = booking_id
          AND b.customer_id = auth.uid()
          AND b.tradesperson_id = reviews.tradesperson_id
          AND b.status = 'completed'
    )
);

-- Reviews are never edited or deleted by clients once submitted.

COMMIT;
