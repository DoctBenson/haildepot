BEGIN;

-- An older, unused `messages` table (conversation_id / message / read_at, no
-- booking_id) already exists in the live database. Replace it, but only when
-- it is empty so that no real data can ever be lost. DROP without CASCADE
-- also refuses if anything still depends on it.
DO $$
BEGIN
    IF to_regclass('public.messages') IS NOT NULL
       AND NOT EXISTS (
           SELECT 1
           FROM information_schema.columns
           WHERE table_schema = 'public'
             AND table_name = 'messages'
             AND column_name = 'booking_id'
       ) THEN
        IF EXISTS (SELECT 1 FROM public.messages) THEN
            RAISE EXCEPTION
                'public.messages is an older table that still contains rows; refusing to replace it.';
        END IF;
        DROP TABLE public.messages;
    END IF;
END
$$;

-- Booking messages: a private chat between the customer and the tradesperson
-- on one booking. Row security makes the database the boundary, so a user can
-- only ever read or write messages on bookings they are part of.

CREATE TABLE IF NOT EXISTS public.messages (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id bigint NOT NULL
        REFERENCES public.bookings(id) ON DELETE CASCADE,
    -- Filled in by the database from the signed-in user. Clients cannot set it.
    sender_id uuid NOT NULL DEFAULT auth.uid()
        REFERENCES public.profiles(id),
    body text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT messages_body_length_check
        CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000)
);

CREATE INDEX IF NOT EXISTS messages_booking_id_created_at_idx
    ON public.messages (booking_id, created_at);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public.messages FROM anon, authenticated;
GRANT SELECT ON TABLE public.messages TO authenticated;
-- Clients choose only the booking and the text. Nobody edits or deletes
-- messages once sent.
GRANT INSERT (booking_id, body) ON TABLE public.messages TO authenticated;

-- Only the customer and the tradesperson on the booking can read its messages
-- (including after it is completed, as a record of what was agreed).
DROP POLICY IF EXISTS "Participants can read booking messages" ON public.messages;
CREATE POLICY "Participants can read booking messages"
ON public.messages
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.bookings b
        WHERE b.id = messages.booking_id
          AND (b.customer_id = auth.uid() OR b.tradesperson_id = auth.uid())
    )
);

-- Participants can send messages only while the job is active.
DROP POLICY IF EXISTS "Participants can message on active bookings" ON public.messages;
CREATE POLICY "Participants can message on active bookings"
ON public.messages
FOR INSERT
TO authenticated
WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
        SELECT 1
        FROM public.bookings b
        WHERE b.id = messages.booking_id
          AND (b.customer_id = auth.uid() OR b.tradesperson_id = auth.uid())
          AND b.status IN ('accepted', 'awaiting_confirmation')
    )
);

-- Deliver new messages to open chat windows instantly. Realtime respects the
-- read policy above, so users only receive their own bookings' messages.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
       AND NOT EXISTS (
           SELECT 1 FROM pg_publication_tables
           WHERE pubname = 'supabase_realtime'
             AND schemaname = 'public'
             AND tablename = 'messages'
       ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
    END IF;
END
$$;

COMMIT;
