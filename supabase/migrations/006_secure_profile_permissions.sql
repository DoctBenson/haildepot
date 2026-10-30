
BEGIN;

-- 1. Remove client write privileges at the table level.
-- SELECT privileges are intentionally preserved.
REVOKE INSERT, UPDATE, DELETE, REFERENCES, TRIGGER, TRUNCATE
ON TABLE public.profiles
FROM PUBLIC, anon, authenticated;

-- 2. Remove separately granted column-level write privileges.
REVOKE INSERT (
    id,
    full_name,
    phone,
    location,
    role,
    trade,
    bio,
    rate,
    avatar_url,
    is_available,
    years_experience,
    jobs_completed,
    response_time,
    warranty,
    is_verified
)
ON TABLE public.profiles
FROM PUBLIC, anon, authenticated;

REVOKE UPDATE (
    id,
    full_name,
    phone,
    location,
    role,
    trade,
    bio,
    rate,
    avatar_url,
    is_available,
    years_experience,
    jobs_completed,
    response_time,
    warranty,
    is_verified
)
ON TABLE public.profiles
FROM PUBLIC, anon, authenticated;

REVOKE REFERENCES (
    id,
    full_name,
    phone,
    location,
    role,
    trade,
    bio,
    rate,
    avatar_url,
    is_available,
    years_experience,
    jobs_completed,
    response_time,
    warranty,
    is_verified
)
ON TABLE public.profiles
FROM PUBLIC, anon, authenticated;

-- 3. Allow authenticated users to create their own registration profile.
-- Row-level security must still enforce auth.uid() = id.
GRANT INSERT (
    id,
    full_name,
    phone,
    location,
    role,
    trade
)
ON TABLE public.profiles
TO authenticated;

-- 4. Allow only the profile updates currently used by the app.
GRANT UPDATE (
    bio,
    rate,
    avatar_url,
    is_available,
    years_experience,
    response_time,
    warranty
)
ON TABLE public.profiles
TO authenticated;

-- 5. Restrict roles to the two supported account types.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.profiles'::regclass
          AND conname = 'profiles_role_allowed_check'
    ) THEN
        ALTER TABLE public.profiles
        ADD CONSTRAINT profiles_role_allowed_check
        CHECK (role IN ('customer', 'tradesperson'));
    END IF;
END
$$;

-- Existing profile data was audited and has valid, non-null roles.
ALTER TABLE public.profiles
ALTER COLUMN role SET NOT NULL;

COMMIT;
