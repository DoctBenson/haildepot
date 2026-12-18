BEGIN;

-- Unread tracking for booking messages.
-- Each user has one "last read" marker per booking. A message counts as unread
-- for you when someone else sent it and its id is higher than your marker.

CREATE TABLE IF NOT EXISTS public.booking_message_reads (
    booking_id bigint NOT NULL
        REFERENCES public.bookings(id) ON DELETE CASCADE,
    -- Filled in by the database from the signed-in user.
    user_id uuid NOT NULL DEFAULT auth.uid()
        REFERENCES public.profiles(id) ON DELETE CASCADE,
    last_read_message_id bigint NOT NULL DEFAULT 0,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (booking_id, user_id)
);

ALTER TABLE public.booking_message_reads ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public.booking_message_reads FROM anon, authenticated;
GRANT SELECT ON TABLE public.booking_message_reads TO authenticated;
GRANT INSERT (booking_id, last_read_message_id)
    ON TABLE public.booking_message_reads TO authenticated;
GRANT UPDATE (last_read_message_id, updated_at)
    ON TABLE public.booking_message_reads TO authenticated;

-- You can only see and change your own markers.
DROP POLICY IF EXISTS "Users read their own read markers" ON public.booking_message_reads;
CREATE POLICY "Users read their own read markers"
ON public.booking_message_reads
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Participants create their own read markers" ON public.booking_message_reads;
CREATE POLICY "Participants create their own read markers"
ON public.booking_message_reads
FOR INSERT
TO authenticated
WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
        SELECT 1
        FROM public.bookings b
        WHERE b.id = booking_message_reads.booking_id
          AND (b.customer_id = auth.uid() OR b.tradesperson_id = auth.uid())
    )
);

DROP POLICY IF EXISTS "Users update their own read markers" ON public.booking_message_reads;
CREATE POLICY "Users update their own read markers"
ON public.booking_message_reads
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Mark everything currently in a booking's chat as read for the signed-in user.
-- Runs with the caller's permissions, so row security still applies and the
-- marker can only move forward.
CREATE OR REPLACE FUNCTION public.mark_booking_messages_read(p_booking_id bigint)
RETURNS void
LANGUAGE sql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
    INSERT INTO public.booking_message_reads (booking_id, last_read_message_id)
    SELECT p_booking_id, COALESCE(MAX(m.id), 0)
    FROM public.messages AS m
    WHERE m.booking_id = p_booking_id
    ON CONFLICT (booking_id, user_id) DO UPDATE
    SET last_read_message_id = GREATEST(
            public.booking_message_reads.last_read_message_id,
            EXCLUDED.last_read_message_id
        ),
        updated_at = now();
$$;

REVOKE ALL ON FUNCTION public.mark_booking_messages_read(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_booking_messages_read(bigint) TO authenticated;

-- The signed-in user's conversations: one row per booking that has at least one
-- message, newest first, with the other person's name, the last message and the
-- unread count. Runs with the caller's permissions, so it only ever returns
-- bookings the caller is part of.
CREATE OR REPLACE FUNCTION public.list_my_conversations()
RETURNS TABLE (
    booking_id bigint,
    service text,
    status text,
    other_user_id uuid,
    other_user_name text,
    last_message_body text,
    last_message_at timestamptz,
    last_message_sender_id uuid,
    unread_count bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
    SELECT
        b.id,
        b.service::text,
        b.status::text,
        CASE WHEN b.customer_id = auth.uid()
             THEN b.tradesperson_id ELSE b.customer_id END,
        p.full_name::text,
        lm.body::text,
        lm.created_at,
        lm.sender_id,
        COALESCE(u.unread, 0)
    FROM public.bookings AS b
    JOIN LATERAL (
        SELECT m.body, m.created_at, m.sender_id
        FROM public.messages AS m
        WHERE m.booking_id = b.id
        ORDER BY m.id DESC
        LIMIT 1
    ) AS lm ON TRUE
    LEFT JOIN public.profiles AS p
        ON p.id = CASE WHEN b.customer_id = auth.uid()
                       THEN b.tradesperson_id ELSE b.customer_id END
    LEFT JOIN public.booking_message_reads AS r
        ON r.booking_id = b.id AND r.user_id = auth.uid()
    LEFT JOIN LATERAL (
        SELECT COUNT(*) AS unread
        FROM public.messages AS m
        WHERE m.booking_id = b.id
          AND m.sender_id <> auth.uid()
          AND m.id > COALESCE(r.last_read_message_id, 0)
    ) AS u ON TRUE
    WHERE b.customer_id = auth.uid() OR b.tradesperson_id = auth.uid()
    ORDER BY lm.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.list_my_conversations() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_my_conversations() TO authenticated;

COMMIT;
