BEGIN;

-- Saved tradespeople: the heart on a tradesperson card. Private to each user.

CREATE TABLE IF NOT EXISTS public.saved_tradespeople (
    user_id uuid NOT NULL DEFAULT auth.uid()
        REFERENCES public.profiles(id) ON DELETE CASCADE,
    tradesperson_id uuid NOT NULL
        REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, tradesperson_id),
    CHECK (user_id <> tradesperson_id)
);

CREATE INDEX IF NOT EXISTS saved_tradespeople_user_created_idx
    ON public.saved_tradespeople (user_id, created_at DESC);

ALTER TABLE public.saved_tradespeople ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public.saved_tradespeople FROM anon, authenticated;
GRANT SELECT, DELETE ON TABLE public.saved_tradespeople TO authenticated;
GRANT INSERT (tradesperson_id) ON TABLE public.saved_tradespeople TO authenticated;

DROP POLICY IF EXISTS "Users read their own saved tradespeople" ON public.saved_tradespeople;
CREATE POLICY "Users read their own saved tradespeople"
ON public.saved_tradespeople
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users remove their own saved tradespeople" ON public.saved_tradespeople;
CREATE POLICY "Users remove their own saved tradespeople"
ON public.saved_tradespeople
FOR DELETE
TO authenticated
USING (user_id = auth.uid());

-- Only real tradesperson profiles can be saved.
DROP POLICY IF EXISTS "Users save tradespeople" ON public.saved_tradespeople;
CREATE POLICY "Users save tradespeople"
ON public.saved_tradespeople
FOR INSERT
TO authenticated
WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = tradesperson_id AND role = 'tradesperson'
    )
);

-- Keep the list reasonable: at most 200 saved per person.
CREATE OR REPLACE FUNCTION public.limit_saved_tradespeople()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
    IF (SELECT COUNT(*) FROM public.saved_tradespeople WHERE user_id = NEW.user_id) >= 200 THEN
        RAISE EXCEPTION 'rate_limit: You have saved the maximum number of tradespeople.'
            USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.limit_saved_tradespeople() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS saved_tradespeople_limit ON public.saved_tradespeople;
CREATE TRIGGER saved_tradespeople_limit
BEFORE INSERT ON public.saved_tradespeople
FOR EACH ROW
EXECUTE FUNCTION public.limit_saved_tradespeople();

COMMIT;
