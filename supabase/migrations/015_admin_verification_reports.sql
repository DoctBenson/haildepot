BEGIN;

-- Admin tools, tradesperson verification and abuse reports.
--
-- Security model:
--   * Admins are rows in public.admins. Nobody can write that table from the
--     browser; the owner adds rows by hand in the Supabase SQL Editor.
--   * Verification evidence (ID photo, work photos) lives in a PRIVATE storage
--     bucket. Only the owner of a file and admins can read it.
--   * profiles.is_verified is still not writable from the browser. Only the
--     review_verification / revoke_verification functions below change it, and
--     they check is_admin() first.

-- 1. Admins -------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.admins (
    user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public.admins FROM anon, authenticated;
GRANT SELECT ON TABLE public.admins TO authenticated;

DROP POLICY IF EXISTS "Admins can see their own admin row" ON public.admins;
CREATE POLICY "Admins can see their own admin row"
ON public.admins
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
    SELECT EXISTS (SELECT 1 FROM public.admins WHERE user_id = auth.uid());
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- Notifications may now point at any page, not only a booking.
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS link text;

-- Helper: tell every admin about something that needs review.
CREATE OR REPLACE FUNCTION public.notify_admins(p_type text, p_title text, p_body text, p_link text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
    INSERT INTO public.notifications (user_id, type, title, body, link)
    SELECT a.user_id, p_type, p_title, p_body, p_link
    FROM public.admins a
    JOIN public.profiles p ON p.id = a.user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_admins(text, text, text, text) FROM PUBLIC, anon, authenticated;

-- 2. Verification requests ------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.verification_requests (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tradesperson_id uuid NOT NULL DEFAULT auth.uid()
        REFERENCES public.profiles(id) ON DELETE CASCADE,
    id_document_type text NOT NULL
        CHECK (id_document_type IN ('ghana_card', 'passport', 'drivers_license', 'voters_id')),
    id_document_path text NOT NULL,
    work_photo_paths text[] NOT NULL
        CHECK (cardinality(work_photo_paths) BETWEEN 1 AND 5),
    note text CHECK (note IS NULL OR char_length(note) <= 1000),
    status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    rejection_reason text,
    reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    reviewed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Only one request can be waiting for review per person.
CREATE UNIQUE INDEX IF NOT EXISTS verification_one_pending_idx
    ON public.verification_requests (tradesperson_id)
    WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS verification_status_created_idx
    ON public.verification_requests (status, created_at);

ALTER TABLE public.verification_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public.verification_requests FROM anon, authenticated;
GRANT SELECT ON TABLE public.verification_requests TO authenticated;
GRANT INSERT (tradesperson_id, id_document_type, id_document_path, work_photo_paths, note)
    ON TABLE public.verification_requests TO authenticated;

DROP POLICY IF EXISTS "Owners and admins read verification requests" ON public.verification_requests;
CREATE POLICY "Owners and admins read verification requests"
ON public.verification_requests
FOR SELECT
TO authenticated
USING (tradesperson_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Tradespeople submit their own verification request" ON public.verification_requests;
CREATE POLICY "Tradespeople submit their own verification request"
ON public.verification_requests
FOR INSERT
TO authenticated
WITH CHECK (
    tradesperson_id = auth.uid()
    AND id_document_path LIKE auth.uid()::text || '/%'
    AND NOT EXISTS (
        SELECT 1
        FROM unnest(work_photo_paths) AS p
        WHERE p NOT LIKE auth.uid()::text || '/%'
    )
    AND EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'tradesperson' AND COALESCE(is_verified, false) = false
    )
);

CREATE OR REPLACE FUNCTION public.on_verification_submitted()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    person_name text;
BEGIN
    SELECT COALESCE(NULLIF(btrim(full_name), ''), 'A tradesperson')
    INTO person_name FROM public.profiles WHERE id = NEW.tradesperson_id;

    PERFORM public.notify_admins(
        'verification_submitted',
        'New verification request',
        person_name || ' submitted documents for verification.',
        '/dashboard/admin?tab=verification'
    );
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.on_verification_submitted() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS verification_submitted_notify ON public.verification_requests;
CREATE TRIGGER verification_submitted_notify
AFTER INSERT ON public.verification_requests
FOR EACH ROW
EXECUTE FUNCTION public.on_verification_submitted();

-- Approve or reject a pending request (admins only).
CREATE OR REPLACE FUNCTION public.review_verification(
    p_request_id bigint,
    p_approve boolean,
    p_reason text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    req public.verification_requests%ROWTYPE;
    clean_reason text := NULLIF(btrim(COALESCE(p_reason, '')), '');
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'not_allowed: admins only' USING ERRCODE = '42501';
    END IF;

    IF NOT p_approve AND clean_reason IS NULL THEN
        RAISE EXCEPTION 'A reason is required when rejecting a request.' USING ERRCODE = 'P0001';
    END IF;

    SELECT * INTO req
    FROM public.verification_requests
    WHERE id = p_request_id AND status = 'pending'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'This request was already reviewed or does not exist.' USING ERRCODE = 'P0001';
    END IF;

    UPDATE public.verification_requests
    SET status = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,
        rejection_reason = CASE WHEN p_approve THEN NULL ELSE clean_reason END,
        reviewed_by = auth.uid(),
        reviewed_at = now()
    WHERE id = req.id;

    IF p_approve THEN
        UPDATE public.profiles SET is_verified = true WHERE id = req.tradesperson_id;

        INSERT INTO public.notifications (user_id, type, title, body, link)
        VALUES (
            req.tradesperson_id,
            'verification_approved',
            'You are verified',
            'Your documents were approved. A Verified badge now shows on your profile.',
            '/dashboard/verification'
        );
    ELSE
        INSERT INTO public.notifications (user_id, type, title, body, link)
        VALUES (
            req.tradesperson_id,
            'verification_rejected',
            'Verification not approved',
            'Reason: ' || clean_reason || ' You can submit new documents.',
            '/dashboard/verification'
        );
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.review_verification(bigint, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_verification(bigint, boolean, text) TO authenticated;

-- Remove a Verified badge (admins only).
CREATE OR REPLACE FUNCTION public.revoke_verification(p_user_id uuid, p_reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    clean_reason text := NULLIF(btrim(COALESCE(p_reason, '')), '');
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'not_allowed: admins only' USING ERRCODE = '42501';
    END IF;

    IF clean_reason IS NULL THEN
        RAISE EXCEPTION 'A reason is required.' USING ERRCODE = 'P0001';
    END IF;

    UPDATE public.profiles SET is_verified = false WHERE id = p_user_id;

    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (
        p_user_id,
        'verification_revoked',
        'Verified badge removed',
        'Reason: ' || clean_reason,
        '/dashboard/verification'
    );
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_verification(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_verification(uuid, text) TO authenticated;

-- 3. Private storage for verification documents ----------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'verification-docs',
    'verification-docs',
    false,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

-- Files must be stored under a folder named after the uploader's user id.
DROP POLICY IF EXISTS "Upload own verification documents" ON storage.objects;
CREATE POLICY "Upload own verification documents"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'verification-docs'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Read own or admin verification documents" ON storage.objects;
CREATE POLICY "Read own or admin verification documents"
ON storage.objects
FOR SELECT
TO authenticated
USING (
    bucket_id = 'verification-docs'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
);

-- 4. Abuse reports -----------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.reports (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reporter_id uuid NOT NULL DEFAULT auth.uid()
        REFERENCES public.profiles(id) ON DELETE CASCADE,
    reported_user_id uuid NOT NULL
        REFERENCES public.profiles(id) ON DELETE CASCADE,
    booking_id bigint NOT NULL
        REFERENCES public.bookings(id) ON DELETE CASCADE,
    reason text NOT NULL
        CHECK (reason IN (
            'no_show', 'unprofessional_behaviour', 'harassment',
            'scam_or_fraud', 'unsafe_work', 'fake_profile', 'other'
        )),
    details text NOT NULL
        CHECK (char_length(btrim(details)) BETWEEN 10 AND 2000),
    status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'resolved', 'dismissed')),
    resolution_note text,
    resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    resolved_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (reporter_id <> reported_user_id)
);

CREATE INDEX IF NOT EXISTS reports_status_created_idx
    ON public.reports (status, created_at);
CREATE INDEX IF NOT EXISTS reports_reporter_idx
    ON public.reports (reporter_id, created_at DESC);

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public.reports FROM anon, authenticated;
GRANT SELECT ON TABLE public.reports TO authenticated;
GRANT INSERT (reporter_id, reported_user_id, booking_id, reason, details)
    ON TABLE public.reports TO authenticated;

DROP POLICY IF EXISTS "Reporters and admins read reports" ON public.reports;
CREATE POLICY "Reporters and admins read reports"
ON public.reports
FOR SELECT
TO authenticated
USING (reporter_id = auth.uid() OR public.is_admin());

-- A report must be about the other person on a booking the reporter is part of.
DROP POLICY IF EXISTS "Participants report the other party" ON public.reports;
CREATE POLICY "Participants report the other party"
ON public.reports
FOR INSERT
TO authenticated
WITH CHECK (
    reporter_id = auth.uid()
    AND EXISTS (
        SELECT 1 FROM public.bookings b
        WHERE b.id = booking_id
          AND (
              (b.customer_id = auth.uid() AND b.tradesperson_id = reported_user_id)
              OR (b.tradesperson_id = auth.uid() AND b.customer_id = reported_user_id)
          )
    )
);

CREATE OR REPLACE FUNCTION public.on_report_filed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    recent_count integer;
BEGIN
    SELECT COUNT(*) INTO recent_count
    FROM public.reports
    WHERE reporter_id = NEW.reporter_id
      AND created_at > now() - interval '1 day'
      AND id <> NEW.id;

    IF recent_count >= 5 THEN
        RAISE EXCEPTION 'rate_limit: You have sent several reports today. Please try again tomorrow.'
            USING ERRCODE = 'P0001';
    END IF;

    PERFORM public.notify_admins(
        'report_filed',
        'New report',
        'A user report needs review.',
        '/dashboard/admin?tab=reports'
    );
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.on_report_filed() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS report_filed_notify ON public.reports;
CREATE TRIGGER report_filed_notify
AFTER INSERT ON public.reports
FOR EACH ROW
EXECUTE FUNCTION public.on_report_filed();

CREATE OR REPLACE FUNCTION public.resolve_report(
    p_report_id bigint,
    p_status text,
    p_note text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    rep public.reports%ROWTYPE;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'not_allowed: admins only' USING ERRCODE = '42501';
    END IF;

    IF p_status NOT IN ('resolved', 'dismissed') THEN
        RAISE EXCEPTION 'Invalid status.' USING ERRCODE = 'P0001';
    END IF;

    SELECT * INTO rep FROM public.reports WHERE id = p_report_id AND status = 'open' FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'This report was already handled or does not exist.' USING ERRCODE = 'P0001';
    END IF;

    UPDATE public.reports
    SET status = p_status,
        resolution_note = NULLIF(btrim(COALESCE(p_note, '')), ''),
        resolved_by = auth.uid(),
        resolved_at = now()
    WHERE id = rep.id;

    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (
        rep.reporter_id,
        'report_update',
        'Your report was reviewed',
        'Thank you for letting us know. Our team has reviewed your report.',
        NULL
    );
END;
$$;

REVOKE ALL ON FUNCTION public.resolve_report(bigint, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resolve_report(bigint, text, text) TO authenticated;

-- 5. Read access for admins ----------------------------------------------------------

DROP POLICY IF EXISTS "Admins can read all profiles" ON public.profiles;
CREATE POLICY "Admins can read all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can read all bookings" ON public.bookings;
CREATE POLICY "Admins can read all bookings"
ON public.bookings
FOR SELECT
TO authenticated
USING (public.is_admin());

-- Admins can read a conversation only when a report was filed about that job.
DROP POLICY IF EXISTS "Admins read messages of reported jobs" ON public.messages;
CREATE POLICY "Admins read messages of reported jobs"
ON public.messages
FOR SELECT
TO authenticated
USING (
    public.is_admin()
    AND EXISTS (SELECT 1 FROM public.reports r WHERE r.booking_id = messages.booking_id)
);

-- 6. Dashboard numbers -----------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_overview()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'not_allowed: admins only' USING ERRCODE = '42501';
    END IF;

    RETURN jsonb_build_object(
        'customers', (SELECT COUNT(*) FROM public.profiles WHERE role = 'customer'),
        'tradespeople', (SELECT COUNT(*) FROM public.profiles WHERE role = 'tradesperson'),
        'verified', (SELECT COUNT(*) FROM public.profiles WHERE is_verified = true),
        'bookings_total', (SELECT COUNT(*) FROM public.bookings),
        'bookings_pending', (SELECT COUNT(*) FROM public.bookings WHERE status = 'pending'),
        'bookings_active', (SELECT COUNT(*) FROM public.bookings WHERE status IN ('accepted', 'awaiting_confirmation')),
        'bookings_completed', (SELECT COUNT(*) FROM public.bookings WHERE status = 'completed'),
        'pending_verifications', (SELECT COUNT(*) FROM public.verification_requests WHERE status = 'pending'),
        'open_reports', (SELECT COUNT(*) FROM public.reports WHERE status = 'open')
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_overview() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_overview() TO authenticated;

COMMIT;

-- After running this file, make yourself an admin (replace the email):
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'you@example.com';
