import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemText from '@mui/material/ListItemText'
import DragIndicatorIcon from '@mui/icons-material/DragIndicator'

import {
  SwipeableList,
  SwipeableListItem,
  Type,
  LeadingActions,
  TrailingActions,
} from 'react-swipeable-list'

import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult,
  DraggableProvided,
  DragStart,
} from '@hello-pangea/dnd'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { SkeletonList } from '../../components/SkeletonList/SkeletonList'
import { AnimatedWrapper } from '../../components/AnimatedWrapper/AnimatedWrapper'
import { MarqueeText } from '../../components/MarqueeText/MarqueeText'
import { CustomSkeleton } from '../CustomSkeleton/CustomSkeleton'
// import CircularProgress from '@mui/material/CircularProgress'
import { useDragHaptics } from '../../hooks/useDragHaptics'
import { useVirtualList } from '../../hooks/useVirtualList'

const ITEM_HEIGHT = 65

function CardSkeletons({
  count,
  isDarkMode,
}: {
  count: number
  isDarkMode: boolean
}) {
  return (
    <div className='custom-list-card-skeletons'>
      {Array.from({ length: count }).map((_, index) => (
        <CustomSkeleton
          key={`card-skeleton-${index}`}
          variant='rounded'
          height={76}
          width='100%'
          isDarkMode={isDarkMode}
        />
      ))}
    </div>
  )
}

function getListText(content: React.ReactNode): string | null {
  if (typeof content === 'string' || typeof content === 'number') {
    return String(content)
  }
  if (Array.isArray(content)) {
    const parts = content.map(getListText)
    if (parts.includes(null)) return null
    return parts.join('')
  }
  if (React.isValidElement(content)) {
    return getListText(
      (content.props as { children?: React.ReactNode }).children
    )
  }
  return null
}

function asListMarquee(
  content: React.ReactNode,
  variant?: 'card',
  type?: 'primary' | 'secondary'
) {
  if (content == null || typeof content === 'boolean') return undefined
  const text = getListText(content)
  if (text !== null && variant !== 'card')
    return <MarqueeText>{text}</MarqueeText>

  if (variant === 'card' && type === 'primary') {
    if (React.isValidElement(content)) return content
    return <span className='primary-text bold-header'>{text}</span>
  }
  return content
}

export interface CustomListProps<T> {
  items: T[]
  getKey?: (item: T, index: number) => string | number
  renderLeft?: (item: T) => React.ReactNode
  renderPrimaryText?: (item: T) => React.ReactNode
  renderSecondaryText?: (item: T) => React.ReactNode
  renderRight?: (item: T) => React.ReactNode
  onRightClick?: (item: T) => void
  onItemClick?: (item: T) => void
  className?: string
  separator?: boolean
  itemClassName?: string
  getItemClassName?: (item: T) => string
  isSwipeable?: boolean | ((item: T) => boolean)
  renderRightSwipeActions?: (item: T) => React.ReactNode
  renderLeftSwipeActions?: (item: T) => React.ReactNode
  isDragable?: boolean
  onReorder?: (next: T[]) => void
  noResultsMessage?: string
  // onDragStart?: (result: DragStart) => void
  /** Optional vertical offset to apply to the dragging clone (in px). Can be negative. */
  dragOffsetY?: number
  isDefaultLoader?: boolean
  isLoading?: boolean
  skeletonCount?: number
  onLoadMore?: () => Promise<void>
  slideIncomingToTop?: boolean
  variant?: 'card'
  renderUnderText?: (item: T) => React.ReactNode
  /** Opt-in. Ignored when drag or swipe is enabled. */
  virtualized?: boolean
  getScrollElement?: () => HTMLElement | null
  scrollElement?: HTMLElement | null
}

export function CustomList<T>({
  items,
  getKey,
  renderLeft,
  renderPrimaryText,
  renderSecondaryText,
  renderRight,
  onRightClick,
  onItemClick,
  className,
  separator = false,
  itemClassName,
  getItemClassName,
  isSwipeable = false,
  renderRightSwipeActions,
  renderLeftSwipeActions,
  isDragable = false,
  noResultsMessage,
  onLoadMore,
  onReorder,
  dragOffsetY = 0,
  isDefaultLoader = false,
  isLoading: isListLoading = false,
  skeletonCount = 4,
  slideIncomingToTop = false,
  variant,
  renderUnderText,
  virtualized = false,
  getScrollElement,
  scrollElement,
}: // onDragStart,
CustomListProps<T>) {
  const [reorderedItems, setReorderedItems] = useState<T[]>(items || [])
  const seenKeysRef = useRef<Set<string>>(new Set())
  const getKeyRef = useRef(getKey)
  getKeyRef.current = getKey
  const virtualListRef = useRef<HTMLDivElement>(null)
  const swipeEnabled =
    typeof isSwipeable === 'function' || Boolean(isSwipeable)
  const shouldVirtualize = virtualized && !isDragable && !swipeEnabled
  const {
    virtualItems,
    totalSize,
    scrollMargin,
    measureElement,
  } = useVirtualList({
    count: shouldVirtualize ? reorderedItems.length : 0,
    layout: variant === 'card' ? 'card' : 'list',
    getScrollElement,
    scrollElement,
    listRef: virtualListRef,
  })
  const { onPointerDown, onPointerMove, onPointerUp } = useDragHaptics({
    itemHeight: ITEM_HEIGHT,
  })
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const isAppLoading = useSelector(
    (state: RootState) => state.systemModule.isLoading
  )

  const isDragging = useRef<boolean>(false)

  const listContainerRef = useRef<HTMLDivElement>(null)
  const [isLoadingMoreItems, setIsLoadingMoreItems] = useState<boolean>(false)

  const handleLoadMore = useCallback(async () => {
    if (!onLoadMore) return
    try {
      setIsLoadingMoreItems(true)
      await onLoadMore()
    } catch (error) {
      console.error(error)
    } finally {
      // setIsLoadingMoreItems(false)
    }
  }, [onLoadMore])

  useEffect(() => {
    setReorderedItems([...items])
  }, [items])

  const incomingKeys = useMemo(() => {
    if (!slideIncomingToTop) return new Set<string>()
    const resolveKey = getKeyRef.current
    return new Set(
      reorderedItems
        .map((item, index) =>
          String(resolveKey ? resolveKey(item, index) : index)
        )
        .filter((key) => key && !seenKeysRef.current.has(key))
    )
  }, [reorderedItems, slideIncomingToTop])

  useEffect(() => {
    if (!slideIncomingToTop) return
    const resolveKey = getKeyRef.current
    seenKeysRef.current = new Set(
      reorderedItems.map((item, index) =>
        String(resolveKey ? resolveKey(item, index) : index)
      )
    )
  }, [reorderedItems, slideIncomingToTop])

  useEffect(() => {
    if (!onLoadMore) return

    const handleScroll = () => {
      const container = listContainerRef.current
      if (!container) return

      // Find the actual scrollable element (could be container or a parent)
      let scrollableElement: HTMLElement | null = container

      // Check if container itself is scrollable
      const hasScroll = container.scrollHeight > container.clientHeight

      if (!hasScroll) {
        // Find the scrollable parent
        let parent = container.parentElement
        while (parent && parent !== document.body) {
          if (parent.scrollHeight > parent.clientHeight) {
            scrollableElement = parent
            break
          }
          parent = parent.parentElement
        }
      }

      if (scrollableElement) {
        const scrollTop = scrollableElement.scrollTop
        const scrollHeight = scrollableElement.scrollHeight
        const clientHeight = scrollableElement.clientHeight

        // Trigger when within 50px of bottom
        if (scrollTop + clientHeight >= scrollHeight - 50) {
          handleLoadMore()
        }
      }
    }

    const container = listContainerRef.current
    if (!container) return

    // Try to find scrollable element
    let scrollableElement: HTMLElement | null = container

    // Check if container itself is scrollable
    if (container.scrollHeight <= container.clientHeight) {
      // Find scrollable parent
      let parent = container.parentElement
      while (parent && parent !== document.body) {
        if (parent.scrollHeight > parent.clientHeight) {
          scrollableElement = parent
          break
        }
        parent = parent.parentElement
      }
    }

    if (scrollableElement) {
      scrollableElement.addEventListener('scroll', handleScroll, {
        passive: true,
      })

      return () => {
        scrollableElement?.removeEventListener('scroll', handleScroll)
      }
    }
  }, [onLoadMore, handleLoadMore, items])

  const leadingActions = (item: T) =>
    renderLeftSwipeActions ? (
      <LeadingActions>{renderLeftSwipeActions(item)}</LeadingActions>
    ) : null

  const trailingActions = (item: T) =>
    renderRightSwipeActions ? (
      <TrailingActions>{renderRightSwipeActions(item)}</TrailingActions>
    ) : null

  // const onDragEnd = (result: DropResult) => {
  //   if (!dragEnd) return
  //   dragEnd(result)
  // }

  const onDragEnd = ({ destination, source }: DropResult) => {
    if (!destination || destination.index === source.index) return
    const newItems = [...items]
    const [moved] = newItems.splice(source.index, 1)
    newItems.splice(destination.index, 0, moved)
    setReorderedItems(newItems)
    onReorder?.(newItems)
    isDragging.current = false
  }

  const onDragStart = (result: DragStart) => {
    console.log(result)
  }

  const stopRowPress = (event: React.MouseEvent | React.TouchEvent) => {
    event.stopPropagation()
  }

  const renderList = (item: T, dragProvided?: DraggableProvided) => {
    const renderUnderTextContent =
      variant === 'card' && renderUnderText ? renderUnderText(item) : null

    return (
      <ListItemButton
        className={`custom-list-item ${itemClassName ? itemClassName : ''} ${
          getItemClassName ? getItemClassName(item) : ''
        }`}
        onClick={onItemClick ? () => onItemClick(item) : undefined}
      >
        {renderLeft ? (
          <div
            className='left-content'
            onMouseDown={stopRowPress}
            onTouchStart={stopRowPress}
          >
            {renderLeft(item)}
          </div>
        ) : null}

        <div className='custom-list-text'>
          <ListItemText
            slotProps={{
              secondary: { component: 'div' },
            }}
            primary={asListMarquee(
              renderPrimaryText ? renderPrimaryText(item) : undefined,
              variant,
              'primary'
            )}
            secondary={asListMarquee(
              renderSecondaryText ? renderSecondaryText(item) : undefined,
              variant,
              'secondary'
            )}
          />
          {renderUnderTextContent ? (
            <div className='list-item-render-under-text'>
              {renderUnderTextContent}
            </div>
          ) : null}
        </div>

        {renderRight ? (
          <div
            className='right-content'
            onMouseDown={stopRowPress}
            onTouchStart={stopRowPress}
            onClick={
              onRightClick
                ? (event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    onRightClick(item)
                  }
                : undefined
            }
          >
            {renderRight(item)}
          </div>
        ) : null}
        {isDragable && dragProvided ? (
          <span
            {...dragProvided.dragHandleProps}
            className='drag-handle'
            onClick={(e) => e.stopPropagation()}
            onPointerDown={() => {
              isDragging.current = true
            }}
          >
            <DragIndicatorIcon fontSize='small' />
          </span>
        ) : null}
      </ListItemButton>
    )
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current) return
    return onPointerDown(e)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current) return
    return onPointerMove(e)
  }

  const handlePointerUp = () => {
    if (!isDragging.current) return
    return onPointerUp()
  }

  const listClassName = `custom-list ${separator ? 'separator' : ''} ${
    variant === 'card' ? 'card' : ''
  } ${className ? className : ''}`

  if (isListLoading || (isDefaultLoader && isAppLoading)) {
    return (
      <div className={listClassName}>
        {variant === 'card' ? (
          <CardSkeletons
            count={skeletonCount}
            isDarkMode={prefs.isDarkMode}
          />
        ) : (
          <SkeletonList SKELETON_NUMBER={skeletonCount} />
        )}
      </div>
    )
  }

  if (!reorderedItems.length) {
    return (
      <div className='no-results-container'>
        <span>{noResultsMessage}</span>
      </div>
    )
  }

  if (shouldVirtualize) {
    return (
      <div
        className={listClassName}
        ref={listContainerRef}
      >
        <List>
          <div
            ref={virtualListRef}
            className='custom-list-virtual'
            style={{
              height: totalSize,
              width: '100%',
              position: 'relative',
            }}
          >
            {virtualItems.map((virtualRow) => {
              const item = reorderedItems[virtualRow.index]
              if (item === undefined) return null
              const key = getKey
                ? getKey(item, virtualRow.index)
                : virtualRow.index
              const itemKey = key + ''

              return (
                <div
                  key={itemKey}
                  data-index={virtualRow.index}
                  ref={measureElement}
                  className='custom-list-virtual-row'
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${
                      virtualRow.start - scrollMargin
                    }px)`,
                  }}
                >
                  {renderList(item)}
                </div>
              )
            })}
          </div>
          {isLoadingMoreItems &&
            (variant === 'card' ? (
              <CardSkeletons
                count={2}
                isDarkMode={prefs.isDarkMode}
              />
            ) : (
              <div className='loading-more-items-container'>
                <SkeletonList SKELETON_NUMBER={3} />
              </div>
            ))}
        </List>
      </div>
    )
  }

  return (
    <div
      className={listClassName}
      ref={listContainerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      <List>
        <DragDropContext
          onDragEnd={onDragEnd}
          onDragStart={onDragStart}
        >
          <Droppable droppableId='droppable'>
            {(provided) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
              >
                {reorderedItems.map((item, index) => {
                  const key = getKey ? getKey(item, index) : index
                  // const draggableId = String(key)
                  const draggableId = key + ''

                  const draggable = (
                    <Draggable
                      draggableId={draggableId}
                      index={index}
                      isDragDisabled={!isDragable}
                    >
                      {(dragProvided, snapshot) => {
                        // Quick fix for dragging offset

                        const baseStyle =
                          dragProvided.draggableProps.style || {}
                        const style: React.CSSProperties = { ...baseStyle }
                        if (snapshot.isDragging && dragOffsetY) {
                          const currentTransform = style.transform as
                            | string
                            | undefined
                          const extra = ` translateY(${dragOffsetY}px)`
                          style.transform = currentTransform
                            ? `${currentTransform}${extra}`
                            : `translateY(${dragOffsetY}px)`
                        }

                        return (
                          <div
                            ref={dragProvided.innerRef}
                            {...dragProvided.draggableProps}
                            style={style}
                            className={`${
                              snapshot.isDragging ? 'dragging' : ''
                            } ${prefs.favoriteColor}`}
                          >
                            <SwipeableList
                              type={Type.IOS}
                              fullSwipe={true}
                            >
                              <SwipeableListItem
                                leadingActions={
                                  isSwipeable && leadingActions(item)
                                }
                                trailingActions={
                                  isSwipeable && trailingActions(item)
                                }
                                scrollStartThreshold={20}
                                threshold={0.25}
                                blockSwipe={
                                  typeof isSwipeable === 'function'
                                    ? !isSwipeable(item)
                                    : !isSwipeable
                                }
                              >
                                {renderList(item, dragProvided)}
                              </SwipeableListItem>
                            </SwipeableList>
                          </div>
                        )
                      }}
                    </Draggable>
                  )

                  // A motion wrapper here becomes the containing block for the
                  // dragging row, which is positioned against the viewport, and
                  // its whileInView resets the row once it scrolls out of sight.
                  // Draggable lists render the row on its own to avoid both.
                  if (isDragable) {
                    return (
                      <React.Fragment key={draggableId}>
                        {draggable}
                      </React.Fragment>
                    )
                  }

                  return (
                    <AnimatedWrapper
                      key={draggableId}
                      disabled={
                        slideIncomingToTop && !incomingKeys.has(draggableId)
                      }
                      {...(slideIncomingToTop
                        ? {
                            offsetX: 0,
                            offsetY: prefersReducedMotion ? 0 : 8,
                            duration: prefersReducedMotion ? 0 : 0.28,
                            once: true,
                          }
                        : {})}
                    >
                      {draggable}
                    </AnimatedWrapper>
                  )
                })}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
        {isLoadingMoreItems &&
          (variant === 'card' ? (
            <CardSkeletons
              count={2}
              isDarkMode={prefs.isDarkMode}
            />
          ) : (
            <div className='loading-more-items-container'>
              {/* <CircularProgress /> */}
              <SkeletonList SKELETON_NUMBER={3} />
            </div>
          ))}
      </List>
    </div>
  )
}
