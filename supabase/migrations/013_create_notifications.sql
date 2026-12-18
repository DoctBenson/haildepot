BEGIN;

-- In-app notifications.
-- Rows are created only by the database itself (triggers below), never by the
-- browser, so nobody can send a fake notification to someone else. Each user
-- can read their own notifications and mark them as read, nothing more.

-- If an older, unrelated `notifications` table already exists, replace it, but
-- only when it is empty so that no real data can ever be lost.
DO $$
BEGIN
    IF to_regclass('public.notifications') IS NOT NULL
       AND (
           SELECT COUNT(*)
           FROM information_schema.columns
           WHERE table_schema = 'public'
             AND table_name = 'notifications'
             AND column_name IN ('user_id', 'type', 'title', 'body', 'booking_id', 'read_at')
       ) < 6 THEN
        IF EXISTS (SELECT 1 FROM public.notifications) THEN
            RAISE EXCEPTION
                'public.notifications is an older table that still contains rows; refusing to replace it.';
        END IF;
        DROP TABLE public.notifications;
    END IF;
END
$$;

CREATE TABLE IF NOT EXISTS public.notifications (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id uuid NOT NULL
        REFERENCES public.profiles(id) ON DELETE CASCADE,
    type text NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    booking_id bigint
        REFERENCES public.bookings(id) ON DELETE CASCADE,
    read_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_user_created_idx
    ON public.notifications (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS notifications_user_unread_idx
    ON public.notifications (user_id)
    WHERE read_at IS NULL;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public.notifications FROM anon, authenticated;
GRANT SELECT ON TABLE public.notifications TO authenticated;
-- The only thing a user may change is whether they have read a notification.
GRANT UPDATE (read_at) ON TABLE public.notifications TO authenticated;

DROP POLICY IF EXISTS "Users read their own notifications" ON public.notifications;
CREATE POLICY "Users read their own notifications"
ON public.notifications
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users mark their own notifications read" ON public.notifications;
CREATE POLICY "Users mark their own notifications read"
ON public.notifications
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Booking events: a new request, and every status change that the other
-- person needs to know about.
CREATE OR REPLACE FUNCTION public.notify_booking_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    customer_name text;
    tradesperson_name text;
    service_label text;
BEGIN
    SELECT full_name INTO customer_name
    FROM public.profiles WHERE id = NEW.customer_id;
    SELECT full_name INTO tradesperson_name
    FROM public.profiles WHERE id = NEW.tradesperson_id;

    -- A missing name or service must never make the notification (and with it
    -- the booking change) fail, so everything is given a fallback.
    service_label := COALESCE(NULLIF(btrim(NEW.service::text), ''), 'job');
    customer_name := COALESCE(NULLIF(btrim(customer_name), ''), 'A customer');
    tradesperson_name := COALESCE(NULLIF(btrim(tradesperson_name), ''), 'Your tradesperson');

    IF TG_OP = 'INSERT' THEN
        IF NEW.tradesperson_id IS NOT NULL THEN
            INSERT INTO public.notifications (user_id, type, title, body, booking_id)
            VALUES (
                NEW.tradesperson_id,
                'booking_requested',
                'New booking request',
                customer_name || ' requested ' || service_label || '.',
                NEW.id
            );
        END IF;
        RETURN NEW;
    END IF;

    IF NEW.status = 'accepted' AND NEW.customer_id IS NOT NULL THEN
        INSERT INTO public.notifications (user_id, type, title, body, booking_id)
        VALUES (
            NEW.customer_id,
            'booking_accepted',
            'Booking accepted',
            tradesperson_name || ' accepted your ' || service_label || ' job.',
            NEW.id
        );
    ELSIF NEW.status = 'declined' AND NEW.customer_id IS NOT NULL THEN
        INSERT INTO public.notifications (user_id, type, title, body, booking_id)
        VALUES (
            NEW.customer_id,
            'booking_declined',
            'Booking declined',
            tradesperson_name || ' could not take your ' || service_label || ' request.',
            NEW.id
        );
    ELSIF NEW.status = 'awaiting_confirmation' AND NEW.customer_id IS NOT NULL THEN
        INSERT INTO public.notifications (user_id, type, title, body, booking_id)
        VALUES (
            NEW.customer_id,
            'work_finished',
            'Work finished, please confirm',
            tradesperson_name || ' marked your ' || service_label
                || ' job as finished. Confirm completion if you are satisfied.',
            NEW.id
        );
    ELSIF NEW.status = 'completed' AND NEW.tradesperson_id IS NOT NULL THEN
        INSERT INTO public.notifications (user_id, type, title, body, booking_id)
        VALUES (
            NEW.tradesperson_id,
            'job_completed',
            'Job confirmed complete',
            customer_name || ' confirmed the ' || service_label || ' job is complete.',
            NEW.id
        );
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_booking_event() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS notify_booking_created ON public.bookings;
CREATE TRIGGER notify_booking_created
AFTER INSERT ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION public.notify_booking_event();

DROP TRIGGER IF EXISTS notify_booking_status_changed ON public.bookings;
CREATE TRIGGER notify_booking_status_changed
AFTER UPDATE OF status ON public.bookings
FOR EACH ROW
WHEN (OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION public.notify_booking_event();

-- A new review tells the tradesperson.
CREATE OR REPLACE FUNCTION public.notify_review_received()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    customer_name text;
BEGIN
    SELECT full_name INTO customer_name
    FROM public.profiles WHERE id = NEW.customer_id;

    customer_name := COALESCE(NULLIF(btrim(customer_name), ''), 'A customer');

    INSERT INTO public.notifications (user_id, type, title, body, booking_id)
    VALUES (
        NEW.tradesperson_id,
        'review_received',
        'New review',
        customer_name || ' rated you ' || NEW.rating || ' out of 5.',
        NEW.booking_id
    );

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_review_received() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS notify_review_created ON public.reviews;
CREATE TRIGGER notify_review_created
AFTER INSERT ON public.reviews
FOR EACH ROW
EXECUTE FUNCTION public.notify_review_received();

-- Deliver new notifications to open pages instantly. Realtime respects the
-- read policy above, so users only receive their own.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
       AND NOT EXISTS (
           SELECT 1 FROM pg_publication_tables
           WHERE pubname = 'supabase_realtime'
             AND schemaname = 'public'
             AND tablename = 'notifications'
       ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    END IF;
END
$$;

COMMIT;
