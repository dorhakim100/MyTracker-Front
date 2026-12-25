import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type AnimationEvent,
  type CSSProperties,
} from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp'
import { CustomFloatingButton } from '../../CustomMui/CustomFloatingButton/CustomFloatingButton'
import type { CustomButtonVariant } from '../../CustomMui/CustomButton/CustomButton'
import { scrollHintNs } from './locals'
import './locals'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'

const SCROLL_GAP = 8

type ScrollHintPosition = 'top' | 'bottom'
type ScrollHintJustify = 'start' | 'center' | 'end'

interface ScrollHintProps {
  position?: ScrollHintPosition
  variant?: CustomButtonVariant
  justify?: ScrollHintJustify
}

function overflowYOf(node: HTMLElement) {
  return getComputedStyle(node).overflowY
}

function isExplicitScroller(node: HTMLElement) {
  const overflowY = overflowYOf(node)
  return (
    overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay'
  )
}

function isClippedBox(node: HTMLElement) {
  const overflowY = overflowYOf(node)
  return overflowY !== 'visible' && !isExplicitScroller(node)
}

function isRootNode(node: HTMLElement) {
  return node === document.body || node === document.documentElement
}

function nearestVerticalScroller(element: HTMLElement) {
  let node = element.parentElement
  let clippedBox: HTMLElement | null = null

  while (node && !isRootNode(node)) {
    if (isExplicitScroller(node)) return node
    if (!clippedBox && isClippedBox(node) && node.clientHeight > 0) {
      clippedBox = node
    }
    node = node.parentElement
  }

  return clippedBox || document.documentElement
}

function canScrollDown(scroller: HTMLElement) {
  const remaining =
    scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop
  return remaining > SCROLL_GAP
}

function canScrollUp(scroller: HTMLElement) {
  return scroller.scrollTop > SCROLL_GAP
}

function portalTarget(scroller: HTMLElement) {
  if (scroller === document.documentElement) return document.body
  return scroller
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function contentBottomInset(scroller: HTMLElement) {
  const selfPad = parseFloat(getComputedStyle(scroller).paddingBottom) || 0
  if (selfPad > 0) return 0

  let inset = 0
  for (const child of scroller.children) {
    if (!(child instanceof HTMLElement)) continue
    if (child.classList.contains('scroll-hint-container')) continue
    inset = Math.max(
      inset,
      parseFloat(getComputedStyle(child).paddingBottom) || 0,
    )
  }
  return inset
}

function contentTopInset(scroller: HTMLElement) {
  const selfPad = parseFloat(getComputedStyle(scroller).paddingTop) || 0
  if (selfPad > 0) return 0

  let inset = 0
  for (const child of scroller.children) {
    if (!(child instanceof HTMLElement)) continue
    if (child.classList.contains('scroll-hint-container')) continue
    inset = Math.max(inset, parseFloat(getComputedStyle(child).paddingTop) || 0)
  }
  return inset
}

function scrollToBottom(scroller: HTMLElement) {
  scroller.scrollTo({
    top: scroller.scrollHeight,
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
  })
}

function scrollToTop(scroller: HTMLElement) {
  scroller.scrollTo({
    top: 0,
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
  })
}

export function ScrollHint({
  position = 'bottom',
  variant = 'subtle',
  justify = 'end',
}: ScrollHintProps) {
  const { t } = useTranslation(scrollHintNs)
  const isNative = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isNative,
  )
  const rootRef = useRef<HTMLDivElement>(null)
  const hintRef = useRef<HTMLDivElement>(null)
  const [scroller, setScroller] = useState<HTMLElement | null>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [isLeaving, setIsLeaving] = useState(false)
  const [edgeInset, setEdgeInset] = useState(0)
  const isVisibleRef = useRef(false)
  const isTop = position === 'top'

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const nextScroller = nearestVerticalScroller(root)
    setScroller(nextScroller)

    function update() {
      setEdgeInset(
        isTop
          ? contentTopInset(nextScroller)
          : contentBottomInset(nextScroller),
      )
      const nextVisible = isTop
        ? canScrollUp(nextScroller)
        : canScrollDown(nextScroller)

      if (nextVisible) {
        isVisibleRef.current = true
        setIsLeaving(false)
        setIsVisible(true)
        return
      }

      if (!isVisibleRef.current) return

      isVisibleRef.current = false
      setIsVisible(false)
      setIsLeaving(!prefersReducedMotion())
    }

    update()
    nextScroller.addEventListener('scroll', update, { passive: true })

    const resizeObserver = new ResizeObserver(update)
    resizeObserver.observe(nextScroller)
    for (const child of nextScroller.children) {
      resizeObserver.observe(child)
    }

    const mutationObserver = new MutationObserver(update)
    mutationObserver.observe(nextScroller, { childList: true })

    return () => {
      nextScroller.removeEventListener('scroll', update)

      resizeObserver.disconnect()
      mutationObserver.disconnect()
    }
  }, [isTop])

  useLayoutEffect(() => {
    const hint = hintRef.current
    if (!hint || !scroller || !isTop) return

    const host = portalTarget(scroller)
    if (host.firstChild !== hint) host.insertBefore(hint, host.firstChild)
  }, [scroller, isTop])

  function onHintClick() {
    if (!scroller) return
    if (isTop) scrollToTop(scroller)
    else scrollToBottom(scroller)
  }

  function onHintAnimationEnd(event: AnimationEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return
    if (!isVisible) setIsLeaving(false)
  }

  const isHidden = !isVisible && !isLeaving
  const label = isTop ? t('moreAbove') : t('moreBelow')
  const edgeStyle = {
    '--scroll-hint-inset': `${edgeInset}px`,
  } as CSSProperties

  return (
    <>
      <div ref={rootRef} className='scroll-hint-anchor' aria-hidden='true' />
      {scroller &&
        createPortal(
          <div
            ref={hintRef}
            className={`scroll-hint-container ${
              isTop ? 'is-top' : 'is-bottom'
            } justify-${justify} ${isNative ? 'capacitor' : ''}`}
            style={edgeStyle}
            aria-hidden={isHidden}
          >
            <div
              className={`scroll-hint-button ${isLeaving ? 'is-leaving' : ''} ${
                isHidden ? 'is-hidden' : ''
              }`}
              onAnimationEnd={onHintAnimationEnd}
            >
              <CustomFloatingButton
                icon={
                  isTop ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />
                }
                size='small'
                variant={variant}
                ariaLabel={label}
                tooltipTitle={label}
                onClick={onHintClick}
              />
            </div>
          </div>,
          portalTarget(scroller),
        )}
    </>
  )
}
