
import { supabase } from '../app/supabaseClient'

const VALID_ROLES = ['customer', 'tradesperson']

function firstNonEmptyString(...values) {
  return values.find(
    value => typeof value === 'string' && value.trim().length > 0
  )?.trim() || ''
}

export async function ensureUserProfile(user, overrides = {}) {
  if (!user?.id) {
    return {
      profile: null,
      needsOnboarding: false,
      error: 'No user was provided.',
    }
  }

  // Verify that the supplied user matches the active Supabase session.
  const {
    data: { user: authenticatedUser },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError) {
    return {
      profile: null,
      needsOnboarding: false,
      error: authError.message,
    }
  }

  if (!authenticatedUser || authenticatedUser.id !== user.id) {
    return {
      profile: null,
      needsOnboarding: false,
      error: 'The signed-in user could not be verified.',
    }
  }

  // Never overwrite an existing profile.
  const { data: existingProfile, error: lookupError } = await supabase
    .from('profiles')
    .select('id, role, full_name')
    .eq('id', authenticatedUser.id)
    .maybeSingle()

  if (lookupError) {
    return {
      profile: null,
      needsOnboarding: false,
      error: lookupError.message,
    }
  }

  if (existingProfile) {
    return {
      profile: existingProfile,
      needsOnboarding: false,
      error: null,
    }
  }

  const metadata = authenticatedUser.user_metadata || {}

  const fullName = firstNonEmptyString(
    overrides.full_name,
    metadata.full_name,
    metadata.name
  )

  const phone = firstNonEmptyString(
    overrides.phone,
    metadata.phone
  )

  const location = firstNonEmptyString(
    overrides.location,
    metadata.location
  )

  const trade = firstNonEmptyString(
    overrides.trade,
    metadata.trade
  )

  const role = VALID_ROLES.includes(overrides.role)
    ? overrides.role
    : VALID_ROLES.includes(metadata.role)
      ? metadata.role
      : ''

  if (
    !fullName ||
    !phone ||
    !location ||
    !role ||
    (role === 'tradesperson' && !trade)
  ) {
    return {
      profile: null,
      needsOnboarding: true,
      error: null,
    }
  }

  const newProfile = {
    id: authenticatedUser.id,
    full_name: fullName,
    phone,
    location,
    role,
    trade: role === 'tradesperson' ? trade : null,
  }

  const {
    data: createdProfile,
    error: insertError,
  } = await supabase
    .from('profiles')
    .insert(newProfile)
    .select('id, role, full_name')
    .single()

  if (!insertError) {
    return {
      profile: createdProfile,
      needsOnboarding: false,
      error: null,
    }
  }

  // Handle a concurrent request that created the profile first.
  if (insertError.code === '23505') {
    const {
      data: profile,
      error: retryError,
    } = await supabase
      .from('profiles')
      .select('id, role, full_name')
      .eq('id', authenticatedUser.id)
      .maybeSingle()

    if (profile) {
      return {
        profile,
        needsOnboarding: false,
        error: null,
      }
    }

    if (retryError) {
      return {
        profile: null,
        needsOnboarding: false,
        error: retryError.message,
      }
    }
  }

  return {
    profile: null,
    needsOnboarding: false,
    error: insertError.message,
  }
}
