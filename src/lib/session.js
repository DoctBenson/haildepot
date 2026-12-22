import { supabase } from '../app/supabaseClient'

// Log out and land on Explore. A full page load is used on purpose: the page
// the person was on cannot react to the missing session and bounce them to a
// login screen.
export async function signOutToExplore() {
  await supabase.auth.signOut()
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.href = '/'
}
