import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react'
import { useVirtualizer, type VirtualItem } from '@tanstack/react-virtual'
import { useSlideDialogScroller } from '../../components/SlideDialog/slide-dialog-scroller'

const LIST_ROW_ESTIMATE = 65
const CARD_ROW_ESTIMATE = 108
const GRID_ROW_ESTIMATE = 190
const DEFAULT_OVERSCAN = 4

export type VirtualListLayout = 'list' | 'grid' | 'card'

export interface UseVirtualListOptions {
  count: number
  layout?: VirtualListLayout
  columns?: number
  getScrollElement?: () => HTMLElement | null
  scrollElement?: HTMLElement | null
  overscan?: number
  /** Optional list root used to measure scrollMargin inside a parent scroller. */
  listRef?: RefObject<HTMLElement | null>
}

export interface UseVirtualListResult {
  virtualizer: ReturnType<typeof useVirtualizer<HTMLElement, Element>>
  virtualItems: VirtualItem[]
  totalSize: number
  columns: number
  scrollMargin: number
  measureElement: (node: Element | null) => void
  getItemIndex: (rowIndex: number, columnIndex: number) => number
}

function resolveScrollElement(
  getScrollElement: (() => HTMLElement | null) | undefined,
  scrollElement: HTMLElement | null | undefined,
  sheetScroller: HTMLElement | null
) {
  if (getScrollElement) return getScrollElement()
  if (scrollElement) return scrollElement
  return sheetScroller
}

function measureScrollMargin(
  list: HTMLElement,
  scrollParent: HTMLElement
): number {
  const listTop = list.getBoundingClientRect().top
  const scrollTop = scrollParent.getBoundingClientRect().top
  return listTop - scrollTop + scrollParent.scrollTop
}

export function useVirtualList({
  count,
  layout = 'list',
  columns: columnsProp,
  getScrollElement,
  scrollElement,
  overscan = DEFAULT_OVERSCAN,
  listRef: listRefProp,
}: UseVirtualListOptions): UseVirtualListResult {
  const sheetScroller = useSlideDialogScroller()
  const localListRef = useRef<HTMLElement | null>(null)
  const listRef = listRefProp ?? localListRef
  const [scrollMargin, setScrollMargin] = useState(0)

  const columns =
    layout === 'grid'
      ? Math.max(1, columnsProp ?? 2)
      : Math.max(1, columnsProp ?? 1)
  const rowCount = columns > 1 ? Math.ceil(count / columns) : count
  const estimateSize =
    layout === 'grid'
      ? GRID_ROW_ESTIMATE
      : layout === 'card'
        ? CARD_ROW_ESTIMATE
        : LIST_ROW_ESTIMATE

  const resolveScroller = useCallback(() => {
    return resolveScrollElement(getScrollElement, scrollElement, sheetScroller)
  }, [getScrollElement, scrollElement, sheetScroller])

  useLayoutEffect(() => {
    const list = listRef.current
    const scrollParent = resolveScroller()
    if (!list || !scrollParent || list === scrollParent) {
      setScrollMargin(0)
      return
    }

    const update = () => {
      setScrollMargin(measureScrollMargin(list, scrollParent))
    }

    update()

    const observer = new ResizeObserver(update)
    observer.observe(list)
    if (scrollParent instanceof Element) observer.observe(scrollParent)

    return () => observer.disconnect()
  }, [listRef, resolveScroller, count, rowCount])

  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: resolveScroller,
    estimateSize: () => estimateSize,
    overscan,
    scrollMargin,
  })

  const getItemIndex = useCallback(
    (rowIndex: number, columnIndex: number) => rowIndex * columns + columnIndex,
    [columns]
  )

  return {
    virtualizer,
    virtualItems: virtualizer.getVirtualItems(),
    totalSize: virtualizer.getTotalSize(),
    columns,
    scrollMargin,
    measureElement: virtualizer.measureElement,
    getItemIndex,
  }
}
