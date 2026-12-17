import { createContext, useContext } from 'react'

export const SlideDialogScrollerContext = createContext<HTMLElement | null>(
  null
)

export function useSlideDialogScroller() {
  return useContext(SlideDialogScrollerContext)
}
