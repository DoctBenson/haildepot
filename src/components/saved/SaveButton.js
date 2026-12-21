'use client'

import { Heart } from 'lucide-react'
import useSaved from './SavedProvider'

// Heart button placed in the corner of a card.
export default function SaveButton({ tradespersonId, name }) {
  const { isSaved, toggle } = useSaved()
  const saved = isSaved(tradespersonId)

  return (
    <button
      type="button"
      className="hd-save-button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from saved` : `Save ${name}`}
      onClick={() => toggle(tradespersonId)}
    >
      <Heart size={18} aria-hidden="true" fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}
