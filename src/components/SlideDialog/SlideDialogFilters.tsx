import { createContext, useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

// undefined: not in a dialog. null: the dialog has not mounted its slot yet.
export const SlideDialogFiltersContext = createContext<
  HTMLElement | null | undefined
>(undefined)

/** Pins its children under the dialog header, above the scroll area. On a page they stay in place. */
export function SlideDialogFilters({ children }: { children: ReactNode }) {
  const slot = useContext(SlideDialogFiltersContext)

  if (slot === undefined) return children
  return slot && createPortal(children, slot)
}
