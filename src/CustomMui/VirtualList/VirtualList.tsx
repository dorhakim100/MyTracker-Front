import { useRef, type ReactNode } from 'react'
import { useVirtualList } from './useVirtualList'

export interface VirtualListProps<T> {
  items: T[]
  renderItem: (item: T, index: number) => ReactNode
  getKey?: (item: T, index: number) => string | number
  className?: string
  layout?: 'list' | 'grid' | 'card'
  columns?: number
  getScrollElement?: () => HTMLElement | null
  scrollElement?: HTMLElement | null
  overscan?: number
}

export function VirtualList<T>({
  items,
  renderItem,
  getKey,
  className,
  layout = 'list',
  columns,
  getScrollElement,
  scrollElement,
  overscan,
}: VirtualListProps<T>) {
  const listRef = useRef<HTMLDivElement>(null)
  const {
    virtualItems,
    totalSize,
    columns: resolvedColumns,
    scrollMargin,
    measureElement,
    getItemIndex,
  } = useVirtualList({
    count: items.length,
    layout,
    columns,
    getScrollElement,
    scrollElement,
    overscan,
    listRef,
  })

  const isGrid = layout === 'grid' || resolvedColumns > 1

  return (
    <div
      ref={listRef}
      className={`virtual-list ${isGrid ? 'grid' : ''} ${className || ''}`.trim()}
      style={{
        height: totalSize,
        width: '100%',
        position: 'relative',
      }}
    >
      {virtualItems.map((virtualRow) => {
        if (!isGrid) {
          const item = items[virtualRow.index]
          if (item === undefined) return null
          const key = getKey
            ? getKey(item, virtualRow.index)
            : virtualRow.key

          return (
            <div
              key={key}
              data-index={virtualRow.index}
              ref={measureElement}
              className='virtual-list-row'
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                transform: `translateY(${virtualRow.start - scrollMargin}px)`,
              }}
            >
              {renderItem(item, virtualRow.index)}
            </div>
          )
        }

        const cells = Array.from({ length: resolvedColumns }, (_, columnIndex) => {
          const itemIndex = getItemIndex(virtualRow.index, columnIndex)
          if (itemIndex >= items.length) return null
          const item = items[itemIndex]
          const key = getKey ? getKey(item, itemIndex) : itemIndex
          return (
            <div
              key={key}
              className='virtual-list-cell'
            >
              {renderItem(item, itemIndex)}
            </div>
          )
        })

        return (
          <div
            key={virtualRow.key}
            data-index={virtualRow.index}
            ref={measureElement}
            className='virtual-list-row grid-row'
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              transform: `translateY(${virtualRow.start - scrollMargin}px)`,
              gridTemplateColumns: `repeat(${resolvedColumns}, minmax(0, 1fr))`,
            }}
          >
            {cells}
          </div>
        )
      })}
    </div>
  )
}
