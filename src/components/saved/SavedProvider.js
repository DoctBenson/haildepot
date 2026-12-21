'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { supabase } from '../../app/supabaseClient'
import useCurrentUser from '../../lib/useCurrentUser'
import { loginHref } from '../../lib/returnTo'
import { useToast } from '../ui/Toast'

const SavedContext = createContext({
  savedIds: new Set(),
  isSaved: () => false,
  toggle: async () => {},
})

// The heart on a tradesperson card. Visitors who tap it are sent to log in and
// brought back to the same page.
export function SavedProvider({ children }) {
  const user = useCurrentUser()
  const router = useRouter()
  const pathname = usePathname()
  const toast = useToast()
  const [savedIds, setSavedIds] = useState(() => new Set())

  useEffect(() => {
    let cancelled = false

    async function load() {
      if (user.status !== 'member') {
        setSavedIds(new Set())
        return
      }
      const { data, error } = await supabase.from('saved_tradespeople').select('tradesperson_id')
      if (cancelled) return
      if (error) {
        console.error('Failed to load saved tradespeople:', error)
        return
      }
      setSavedIds(new Set((data || []).map((row) => row.tradesperson_id)))
    }

    const timer = setTimeout(load, 0)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [user.status, user.userId])

  const toggle = useCallback(
    async (tradespersonId) => {
      if (user.status !== 'member') {
        toast.info('Log in to save tradespeople.')
        router.push(loginHref(pathname || '/'))
        return
      }

      const wasSaved = savedIds.has(tradespersonId)

      // Show the change straight away, undo it if the database refuses.
      setSavedIds((current) => {
        const next = new Set(current)
        if (wasSaved) next.delete(tradespersonId)
        else next.add(tradespersonId)
        return next
      })

      const { error } = wasSaved
        ? await supabase.from('saved_tradespeople').delete().eq('tradesperson_id', tradespersonId)
        : await supabase.from('saved_tradespeople').insert({ tradesperson_id: tradespersonId })

      if (error) {
        console.error('Saving failed:', error)
        setSavedIds((current) => {
          const next = new Set(current)
          if (wasSaved) next.add(tradespersonId)
          else next.delete(tradespersonId)
          return next
        })
        toast.error(
          error.message?.startsWith('rate_limit')
            ? error.message.replace(/^rate_limit:\s*/, '')
            : 'Could not update your saved list. Please try again.'
        )
      } else if (!wasSaved) {
        toast.success('Saved. Find it in the Saved tab.')
      }
    },
    [user.status, savedIds, router, pathname, toast]
  )

  const value = useMemo(
    () => ({ savedIds, isSaved: (id) => savedIds.has(id), toggle }),
    [savedIds, toggle]
  )

  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>
}

export default function useSaved() {
  return useContext(SavedContext)
}
