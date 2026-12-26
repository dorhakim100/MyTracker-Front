import { createContext, useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

// undefined: not in a dialog. null: the dialog has not mounted its slot yet.
export const SlideDialogFooterContext = createContext<
  HTMLElement | null | undefined
>(undefined)

/** Pins its children to the bottom of the dialog, below the scroll area. On a page they stay in place. */
export function SlideDialogFooter({ children }: { children: ReactNode }) {
  const slot = useContext(SlideDialogFooterContext)

  if (slot === undefined) return children
  return slot && createPortal(children, slot)
}
