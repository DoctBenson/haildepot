BEGIN;

-- Date of birth is collected at sign-up (18 or older). It is kept in its own
-- private table, NOT in profiles, because tradesperson profiles are public.
-- Only the owner can read their own date of birth.

CREATE TABLE IF NOT EXISTS public.private_details (
    user_id uuid PRIMARY KEY DEFAULT auth.uid()
        REFERENCES auth.users(id) ON DELETE CASCADE,
    date_of_birth date NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.private_details ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public.private_details FROM anon, authenticated;
GRANT SELECT ON TABLE public.private_details TO authenticated;
GRANT INSERT (date_of_birth) ON TABLE public.private_details TO authenticated;

DROP POLICY IF EXISTS "Users read their own private details" ON public.private_details;
CREATE POLICY "Users read their own private details"
ON public.private_details
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users add their own private details" ON public.private_details;
CREATE POLICY "Users add their own private details"
ON public.private_details
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

-- The database enforces the age rule, not just the app.
CREATE OR REPLACE FUNCTION public.check_date_of_birth()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
    IF NEW.date_of_birth < DATE '1900-01-01'
       OR NEW.date_of_birth > (CURRENT_DATE - INTERVAL '18 years')::date THEN
        RAISE EXCEPTION 'age_requirement: You must be 18 or older to use HailDepot.'
            USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS private_details_check_dob ON public.private_details;
CREATE TRIGGER private_details_check_dob
BEFORE INSERT ON public.private_details
FOR EACH ROW
EXECUTE FUNCTION public.check_date_of_birth();

COMMIT;
