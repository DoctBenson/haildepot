'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../app/supabaseClient'

const INITIAL = { status: 'loading', userId: null, role: null, name: '' }
const CurrentUserContext = createContext(INITIAL)

/**
 * One place that knows who is signed in. `status` is 'loading' until the
 * session has been checked, then 'visitor' or 'member'. Everything that needs
 * to adapt to the person (tab bar, prompts, hearts) reads it from here, so the
 * profile is fetched once rather than by every component.
 */
export function CurrentUserProvider({ children }) {
  const [state, setState] = useState(INITIAL)

  useEffect(() => {
    let cancelled = false

    async function resolve(session) {
      if (!session) {
        if (!cancelled) setState({ status: 'visitor', userId: null, role: null, name: '' })
        return
      }

      const { data } = await supabase
        .from('profiles')
        .select('role, full_name')
        .eq('id', session.user.id)
        .maybeSingle()

      if (!cancelled) {
        setState({
          status: 'member',
          userId: session.user.id,
          role: data?.role || null,
          name: data?.full_name || '',
        })
      }
    }

    supabase.auth.getSession().then(({ data: { session } }) => resolve(session))

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') return
      // Do not call Supabase from inside this callback; defer it.
      setTimeout(() => resolve(session), 0)
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [])

  return <CurrentUserContext.Provider value={state}>{children}</CurrentUserContext.Provider>
}

export default function useCurrentUser() {
  return useContext(CurrentUserContext)
}
