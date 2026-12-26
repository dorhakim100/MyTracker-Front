import * as React from 'react'
import { useTranslation } from 'react-i18next'
import AppBar from '@mui/material/AppBar'
import Toolbar from '@mui/material/Toolbar'
import CloseIcon from '@mui/icons-material/Close'
import { animate } from 'motion/react'
import { Sheet } from 'react-modal-sheet'
import Drawer from '@mui/material/Drawer'

import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import CircularProgress from '@mui/material/CircularProgress'
import { stylesVariables } from '../../assets/config/styles.variables'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import { MarqueeText } from '../MarqueeText/MarqueeText'
import { SlideDialogTitleContext } from './slide-dialog-title'
import { SlideDialogHeaderActionContext } from './slide-dialog-header-action'
import {
  SlideDialogTabsContext,
  type SlideDialogTabs,
} from './slide-dialog-tabs'
import { SlideDialogScrollerContext } from './slide-dialog-scroller'
import { SlideDialogFiltersContext } from './SlideDialogFilters'
import { SlideDialogFooterContext } from './SlideDialogFooter'
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight'
import {
  popSlideDialogZIndex,
  pushSlideDialogZIndex,
} from './slide-dialog-layer'
import { capitalizeFirstLetter } from '../../services/util.service'
import {
  CustomTabPanel,
  CustomTabs,
} from '../../CustomMui/CustomTabs/CustomTabs'

export type SlideDialogType = 'half' | 'full'
export type { SlideDialogTabs }

interface SlideDialogProps {
  open: boolean
  onClose: () => void
  onClosed?: () => void
  onOpened?: () => void
  component: React.ReactElement | React.ReactElement[]
  title?: string
  onSave?: () => void
  type?: SlideDialogType
  enableSwipeToClose?: boolean
  isFromAlertDialog?: boolean
  headerAction?: React.ReactNode
  tabs?: SlideDialogTabs
}

const SHEET_BASE_Z_INDEX = 1200
const DRAG_VELOCITY_THRESHOLD = 750
const DRAG_CLOSE_THRESHOLD = 0.15
const SWIPE_DISTANCE_THRESHOLD = 100
const SHEET_EASE: [number, number, number, number] = [0, 0, 0.2, 1]
const SHEET_DURATION = 0.225
const DISMISS_MOVE_THRESHOLD = 8
const HORIZONTAL_LOCK_THRESHOLD = 10

let openSheetCount = 0
const escapeHandlers: Array<() => void> = []
const dismissHandlers: Array<() => void> = []

function closeAllSlideDialogs(type: SlideDialogType) {
  const handlers = [...dismissHandlers]
  if (type === 'half') {
    const lastHandler = handlers[handlers.length - 1]

    lastHandler()

    return
  }
  for (let index = handlers.length - 1; index >= 0; index -= 1) {
    handlers[index]()
  }
}

function isDragHandle(start: EventTarget | null) {
  if (!(start instanceof Element)) return false
  return Boolean(start.closest('.drag-handle'))
}

function isPickerColumn(start: EventTarget | null) {
  if (!(start instanceof Element)) return false
  if (
    start.closest(
      '.buttons-container, .save-cancel-container, .MuiDialogActions-root, .custom-button-wrapper, button',
    )
  ) {
    return false
  }
  if (start.closest('.clock-picker-column, .clock-picker, .weight-picker')) {
    return true
  }
}

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return false
  if (target.closest('.custom-input, .input-container')) return true
  if (!(target instanceof HTMLElement)) return false
  if (target instanceof HTMLTextAreaElement) return true
  if (target.isContentEditable) return true
  if (!(target instanceof HTMLInputElement)) return false
  return ![
    'button',
    'checkbox',
    'color',
    'file',
    'image',
    'radio',
    'reset',
    'submit',
  ].includes(target.type)
}

function isVerticallyScrollable(node: HTMLElement) {
  const { overflowY } = window.getComputedStyle(node)
  if (
    overflowY !== 'auto' &&
    overflowY !== 'scroll' &&
    overflowY !== 'overlay'
  ) {
    return false
  }
  return node.scrollHeight > node.clientHeight + 1
}

function isGestureFromTop(target: EventTarget | null, boundary: HTMLElement) {
  let node: HTMLElement | null =
    target instanceof HTMLElement
      ? target
      : target instanceof Node
        ? target.parentElement
        : null

  while (node && node !== boundary) {
    if (isVerticallyScrollable(node) && node.scrollTop > 1) return false
    node = node.parentElement
  }

  return boundary.scrollTop <= 1
}

function getTabIndex(options: { value: string }[] | undefined, value: string) {
  if (!options?.length) return 0
  const index = options.findIndex((option) => option.value === value)
  if (index < 0) return 0
  return index
}

function getTouchPoint(event: TouchEvent) {
  const touch = event.touches[0] || event.changedTouches[0]
  return { x: touch.clientX, y: touch.clientY }
}

function swallowNextClick() {
  const onClick = (event: Event) => {
    event.preventDefault()
    event.stopPropagation()
  }
  document.addEventListener('click', onClick, true)
  window.setTimeout(() => {
    document.removeEventListener('click', onClick, true)
  }, 400)
}

function useSlideDialogLayer(
  isOpen: boolean,
  isFromAlertDialog: boolean,
  onClose: () => void,
) {
  const extraZIndex = isFromAlertDialog ? 101 : 0
  const [zIndex, setZIndex] = React.useState(SHEET_BASE_Z_INDEX + extraZIndex)
  const handleSaveRef = React.useRef<() => void>(() => {})
  const onCloseRef = React.useRef(onClose)
  onCloseRef.current = onClose

  const setHandleSave = React.useCallback((handler: () => void) => {
    handleSaveRef.current = handler
  }, [])

  React.useLayoutEffect(() => {
    if (!isOpen) return

    openSheetCount += 1
    const nextZIndex = SHEET_BASE_Z_INDEX + openSheetCount * 10 + extraZIndex
    setZIndex(nextZIndex)
    pushSlideDialogZIndex(nextZIndex)

    const onEscape = () => {
      handleSaveRef.current()
    }
    escapeHandlers.push(onEscape)

    const onDismiss = () => {
      onCloseRef.current()
    }
    dismissHandlers.push(onDismiss)

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      const topHandler = escapeHandlers[escapeHandlers.length - 1]
      if (topHandler === onEscape) {
        topHandler()
      }
    }

    document.addEventListener('keydown', onKeyDown)

    return () => {
      openSheetCount = Math.max(0, openSheetCount - 1)
      popSlideDialogZIndex(nextZIndex)
      const handlerIndex = escapeHandlers.lastIndexOf(onEscape)
      if (handlerIndex >= 0) {
        escapeHandlers.splice(handlerIndex, 1)
      }
      const dismissIndex = dismissHandlers.lastIndexOf(onDismiss)
      if (dismissIndex >= 0) {
        dismissHandlers.splice(dismissIndex, 1)
      }
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen])

  return { zIndex, setHandleSave }
}

function useOverscrollDismiss({
  enabled,
  scroller,
  onClose,
}: {
  enabled: boolean
  scroller: HTMLDivElement | null
  onClose: () => void
}) {
  const { y } = Sheet.useContext()
  const onCloseRef = React.useRef(onClose)

  onCloseRef.current = onClose

  React.useEffect(() => {
    if (!enabled || !scroller) return

    let startX = 0
    let startY = 0
    let originSheetY = 0
    let lastY = 0
    let lastTime = 0
    let velocityY = 0
    let locked = false
    let dismissing = false
    let fingerOffsetY = 0
    const previousTouchAction = scroller.style.touchAction

    const reset = () => {
      locked = false
      dismissing = false
      scroller.style.touchAction = previousTouchAction
      window.removeEventListener('touchmove', onTouchMove, true)
      window.removeEventListener('touchend', onTouchEnd, true)
      window.removeEventListener('touchcancel', onTouchEnd, true)
      window.removeEventListener('mousemove', onMouseMove, true)
      window.removeEventListener('mouseup', onMouseUp, true)
    }

    const onMove = (clientX: number, clientY: number, event: Event) => {
      if (locked) return

      const offsetX = clientX - startX
      const offsetY = clientY - startY
      fingerOffsetY = offsetY
      const now = performance.now()
      const dt = now - lastTime
      if (dt > 0) velocityY = ((clientY - lastY) / dt) * 1000
      lastY = clientY
      lastTime = now

      if (!dismissing) {
        if (
          Math.abs(offsetX) > HORIZONTAL_LOCK_THRESHOLD &&
          Math.abs(offsetX) > Math.abs(offsetY)
        ) {
          locked = true
          return
        }
        if (offsetY <= 0) return
        if (offsetY >= Math.abs(offsetX) && event.cancelable) {
          event.preventDefault()
        }
        if (offsetY <= DISMISS_MOVE_THRESHOLD) return

        dismissing = true
        scroller.style.touchAction = 'none'
      }

      if (event.cancelable) event.preventDefault()
      event.stopPropagation()
      y.set(Math.max(originSheetY + offsetY, 0))
    }

    const onEnd = () => {
      if (!dismissing) {
        reset()
        return
      }

      const shouldClose =
        fingerOffsetY > SWIPE_DISTANCE_THRESHOLD ||
        velocityY > DRAG_VELOCITY_THRESHOLD

      swallowNextClick()

      if (shouldClose) {
        onCloseRef.current()
      } else {
        animate(y, 0, {
          type: 'tween',
          ease: SHEET_EASE,
          duration: SHEET_DURATION,
        })
      }

      locked = false
      dismissing = false
      scroller.style.touchAction = previousTouchAction
      window.removeEventListener('touchmove', onTouchMove, true)
      window.removeEventListener('touchend', onTouchEnd, true)
      window.removeEventListener('touchcancel', onTouchEnd, true)
      window.removeEventListener('mousemove', onMouseMove, true)
      window.removeEventListener('mouseup', onMouseUp, true)
    }

    const onTouchMove = (event: TouchEvent) => {
      const point = getTouchPoint(event)
      onMove(point.x, point.y, event)
    }

    const onTouchEnd = () => {
      onEnd()
    }

    const onMouseMove = (event: MouseEvent) => {
      onMove(event.clientX, event.clientY, event)
    }

    const onMouseUp = () => {
      onEnd()
    }

    const beginGesture = (
      clientX: number,
      clientY: number,
      target: EventTarget | null,
    ) => {
      if (isDragHandle(target) || isPickerColumn(target)) return false
      if (!isGestureFromTop(target, scroller)) return false

      startX = clientX
      startY = clientY
      lastY = clientY
      lastTime = performance.now()
      velocityY = 0
      originSheetY = y.get()
      locked = false
      dismissing = false
      return true
    }

    const onTouchStart = (event: TouchEvent) => {
      if (isEditableTarget(event.target)) return
      const point = getTouchPoint(event)
      if (!beginGesture(point.x, point.y, event.target)) return

      window.addEventListener('touchmove', onTouchMove, {
        capture: true,
        passive: false,
      })
      window.addEventListener('touchend', onTouchEnd, { capture: true })
      window.addEventListener('touchcancel', onTouchEnd, { capture: true })
    }

    const onMouseDown = (event: MouseEvent) => {
      if (event.button !== 0) return
      if (isEditableTarget(event.target)) return
      if (!beginGesture(event.clientX, event.clientY, event.target)) return

      window.addEventListener('mousemove', onMouseMove, true)
      window.addEventListener('mouseup', onMouseUp, true)
    }

    scroller.addEventListener('touchstart', onTouchStart, {
      capture: true,
      passive: true,
    })
    scroller.addEventListener('mousedown', onMouseDown, true)

    return () => {
      reset()
      scroller.removeEventListener('touchstart', onTouchStart, true)
      scroller.removeEventListener('mousedown', onMouseDown, true)
    }
  }, [enabled, scroller, y])
}

function SlideDialogHeaderBar({
  title,
  prefs,
  isLoading,
  showDragHandle = true,
  headerAction,
  type,
}: {
  title?: string
  prefs: RootState['systemModule']['prefs']
  isLoading: boolean
  showDragHandle?: boolean
  headerAction?: React.ReactNode
  type: SlideDialogType
}) {
  const { t } = useTranslation()

  return (
    <AppBar sx={{ position: 'relative' }}>
      <Toolbar className={`${prefs.favoriteColor}`}>
        <CustomButton
          isIcon={true}
          icon={<CloseIcon />}
          onClick={() => closeAllSlideDialogs(type)}
          tooltipTitle={t('common.close')}
          className='slide-dialog-close'
          variant='flat'
        />
        <MarqueeText
          sx={{ marginInlineStart: 2, flex: 1 }}
          variant='h6'
          component='div'
          className='bold-header'
        >
          {title ?? t('common.edit')}
        </MarqueeText>
        {showDragHandle && <div className='slide-drag-handle'></div>}
        {isLoading && <CircularProgress size={20} color='inherit' />}
        {headerAction}
      </Toolbar>
    </AppBar>
  )
}

function DashboardDrawer({
  open,
  onClose,
  onEntered,
  onExited,
  component,
  title,
  prefs,
  isLoading,
  zIndex,
  headerAction,
  tabBar,
  type,
}: {
  open: boolean
  onClose: () => void
  onEntered?: () => void
  onExited: () => void
  component: React.ReactElement
  title?: string
  prefs: RootState['systemModule']['prefs']
  isLoading: boolean
  zIndex: number
  headerAction?: React.ReactNode
  tabBar?: React.ReactNode
  type: SlideDialogType
}) {
  const isRtl = prefs.lang === 'he'
  const transitionMs = SHEET_DURATION * 1000
  const [scroller, setScroller] = React.useState<HTMLDivElement | null>(null)
  const [filtersSlot, setFiltersSlot] = React.useState<HTMLDivElement | null>(
    null,
  )
  const [footerSlot, setFooterSlot] = React.useState<HTMLDivElement | null>(
    null,
  )

  return (
    <Drawer
      anchor={isRtl ? 'left' : 'right'}
      open={open}
      onClose={(_, reason) => {
        if (reason === 'backdropClick') {
          closeAllSlideDialogs(type)
          return
        }
        onClose()
      }}
      elevation={0}
      transitionDuration={transitionMs}
      className='slide-dialog-drawer'
      // Body is flex-centered; MUI scroll-lock padding would shift the whole dashboard.
      disableScrollLock
      disableAutoFocus
      disableEnforceFocus
      disableRestoreFocus
      disableEscapeKeyDown
      slotProps={{
        paper: {
          className: `slide-dialog slide-dialog-drawer-paper ${
            prefs.favoriteColor || ''
          }`,
        },
        backdrop: {
          className: 'slide-dialog-drawer-backdrop',
        },
        transition: {
          onEntered,
          onExited,
        },
      }}
      sx={{ zIndex }}
    >
      <div className='slide-dialog-header'>
        <SlideDialogHeaderBar
          title={title}
          prefs={prefs}
          isLoading={isLoading}
          showDragHandle={false}
          headerAction={headerAction}
          type={type}
        />
      </div>
      {tabBar}
      <div className='slide-dialog-filters' ref={setFiltersSlot} />
      <div className='slide-dialog-content' ref={setScroller}>
        <SlideDialogScrollerContext.Provider value={scroller}>
          <SlideDialogFiltersContext.Provider value={filtersSlot}>
            <SlideDialogFooterContext.Provider value={footerSlot}>
              <div className='slide-dialog-body-inner'>{component}</div>
            </SlideDialogFooterContext.Provider>
          </SlideDialogFiltersContext.Provider>
        </SlideDialogScrollerContext.Provider>
      </div>
      <div className='slide-dialog-footer' ref={setFooterSlot} />
    </Drawer>
  )
}

function SlideDialogSheet({
  onClose,
  component,
  title,
  fadeWithSheet,
  enableSwipeToClose,
  prefs,
  isLoading,
  headerAction,
  tabBar,
  type,
}: {
  onClose: () => void
  component: React.ReactElement
  title?: string
  fadeWithSheet: boolean
  enableSwipeToClose: boolean
  prefs: RootState['systemModule']['prefs']
  isLoading: boolean
  headerAction?: React.ReactNode
  tabBar?: React.ReactNode
  type: SlideDialogType
}) {
  const { yProgress } = Sheet.useContext()
  const scrollerNode = React.useRef<HTMLDivElement | null>(null)
  const [scroller, setScroller] = React.useState<HTMLDivElement | null>(null)
  const [filtersSlot, setFiltersSlot] = React.useState<HTMLDivElement | null>(
    null,
  )
  const [footerSlot, setFooterSlot] = React.useState<HTMLDivElement | null>(
    null,
  )

  const scrollerRef = React.useMemo(
    () => ({
      get current() {
        return scrollerNode.current
      },
      set current(node: HTMLDivElement | null) {
        scrollerNode.current = node
        setScroller(node)
      },
    }),
    [],
  )

  useOverscrollDismiss({
    enabled: enableSwipeToClose,
    scroller,
    onClose,
  })

  return (
    <Sheet.Container
      className={`slide-dialog MuiPaper-root MuiDialog-paper ${
        prefs.isDarkMode ? 'dark-mode' : ''
      } ${prefs.favoriteColor || ''}`}
      style={{ opacity: fadeWithSheet ? yProgress : 1 }}
    >
      <Sheet.Header className='slide-dialog-header'>
        <SlideDialogHeaderBar
          title={title}
          prefs={prefs}
          isLoading={isLoading}
          headerAction={headerAction}
          type={type}
        />
      </Sheet.Header>
      {tabBar}
      <div className='slide-dialog-filters' ref={setFiltersSlot} />
      <Sheet.Content
        disableDrag
        className='slide-dialog-body'
        scrollRef={scrollerRef}
        scrollClassName={`slide-dialog-content ${
          prefs.isDarkMode ? 'dark-mode' : ''
        }`}
      >
        <SlideDialogScrollerContext.Provider value={scroller}>
          <SlideDialogFiltersContext.Provider value={filtersSlot}>
            <SlideDialogFooterContext.Provider value={footerSlot}>
              <div className='slide-dialog-body-inner'>{component}</div>
            </SlideDialogFooterContext.Provider>
          </SlideDialogFiltersContext.Provider>
        </SlideDialogScrollerContext.Provider>
      </Sheet.Content>
      <div className='slide-dialog-footer' ref={setFooterSlot} />
    </Sheet.Container>
  )
}

function getSheetLiftAmount(keyboardHeight: number) {
  if (keyboardHeight <= 0) return 0

  const activeElement = document.activeElement
  if (!(activeElement instanceof HTMLElement)) return 0

  const keyboardTop = window.innerHeight - keyboardHeight
  const { bottom } = activeElement.getBoundingClientRect()
  const overlap = bottom - keyboardTop

  return overlap > 0 ? overlap : 0
}

export function SlideDialog(props: SlideDialogProps) {
  const [isMounted, setIsMounted] = React.useState(props.open)

  if (props.open && !isMounted) {
    setIsMounted(true)
  }

  if (!props.open && !isMounted) return null

  return (
    <SlideDialogContent
      {...props}
      onUnmounted={() => {
        setIsMounted(false)
        props.onClosed?.()
      }}
    />
  )
}

function SlideDialogContent({
  open,
  onClose,
  onOpened,
  component,
  title,
  onSave,
  type = 'full',
  enableSwipeToClose = true,
  isFromAlertDialog = false,
  headerAction,
  tabs,
  onUnmounted,
}: SlideDialogProps & { onUnmounted: () => void }) {
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs,
  )

  const isLoading = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isLoading,
  )

  const isDashboard = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isDashboard,
  )

  const { zIndex, setHandleSave } = useSlideDialogLayer(
    open,
    isFromAlertDialog,
    onClose,
  )
  const [hasOpened, setHasOpened] = React.useState(false)
  const [contentTitle, setContentTitle] = React.useState<string | null>(null)
  const [contentAction, setContentAction] =
    React.useState<React.ReactNode>(null)
  const resolvedHeaderAction = contentAction ?? headerAction
  const [contentTabs, setContentTabs] = React.useState<SlideDialogTabs | null>(
    null,
  )
  const isTabbed = Array.isArray(component)
  const barTabs = contentTabs ?? (isTabbed ? tabs : undefined)
  const firstTab = barTabs?.options[0]?.value ?? ''
  const [tab, setTab] = React.useState(firstTab)

  React.useEffect(() => {
    if (open) return
    setTab(firstTab)
  }, [open, firstTab])

  function onTabChange(next: string) {
    if (contentTabs?.onChange) {
      contentTabs.onChange(next)
      return
    }
    setTab(next)
    tabs?.onChange?.(next)
  }

  const selectedTab = contentTabs?.value || tab || firstTab
  const activeComponent = isTabbed
    ? (component[getTabIndex(tabs?.options, selectedTab)] ?? component[0])
    : component
  const shownComponent =
    isTabbed && !contentTabs && activeComponent ? (
      <CustomTabPanel
        value={selectedTab}
        options={tabs?.options ?? []}
        disableAnimation={tabs?.disableAnimation}
        className='slide-dialog-tab-panel'
      >
        {activeComponent}
      </CustomTabPanel>
    ) : (
      activeComponent
    )
  const tabBar = barTabs?.options.length ? (
    <CustomTabs
      {...barTabs}
      className={`slide-dialog-tabs ${barTabs.className || ''}`.trim()}
      value={selectedTab}
      onChange={onTabChange}
    />
  ) : null

  const keyboardHeight = useKeyboardHeight()
  const sheetLift = getSheetLiftAmount(keyboardHeight)

  const handleSave = React.useCallback(async () => {
    try {
      await onSave?.()
      onClose()
    } catch (err) {
      console.log('err', err)
    }
  }, [onSave, onClose])

  React.useEffect(() => {
    setHandleSave(() => {
      void handleSave()
    })
  }, [handleSave, setHandleSave])

  const sheetLiftStyle =
    sheetLift > 0
      ? {
          transform: `translateY(-${sheetLift}px)`,
          marginBottom: `20px`,
          transition: 'transform 180ms ease',
          willChange: 'transform',
        }
      : {
          transform: 'translateY(0px)',
          transition: 'transform 180ms ease',
          willChange: 'transform',
        }

  if (isDashboard) {
    return (
      <SlideDialogTitleContext.Provider value={setContentTitle}>
        <SlideDialogHeaderActionContext.Provider value={setContentAction}>
          <SlideDialogTabsContext.Provider value={setContentTabs}>
            <DashboardDrawer
              open={open}
              onClose={onClose}
              onEntered={onOpened}
              onExited={() => {
                setHasOpened(false)
                onUnmounted()
              }}
              component={shownComponent}
              title={capitalizeFirstLetter(contentTitle ?? title ?? '')}
              prefs={prefs}
              isLoading={isLoading}
              zIndex={zIndex}
              headerAction={resolvedHeaderAction}
              tabBar={tabBar}
              type={type}
            />
          </SlideDialogTabsContext.Provider>
        </SlideDialogHeaderActionContext.Provider>
      </SlideDialogTitleContext.Provider>
    )
  }

  return (
    <Sheet
      unstyled
      // react-modal-sheet's keyboard avoidance smooth-scrolls the sheet on every
      // input focus, and on Chrome it reports the keyboard as open at height 0.
      // Off, it also stops forcing virtualKeyboard.overlaysContent, so each
      // platform keeps its native keyboard handling.
      avoidKeyboard={false}
      isOpen={open}
      onClose={onClose}
      onOpenEnd={() => {
        setHasOpened(true)
        onOpened?.()
      }}
      onCloseEnd={() => {
        setHasOpened(false)
        if (!open) onUnmounted()
      }}
      disableDrag={!enableSwipeToClose}
      disableDismiss={!enableSwipeToClose}
      detent={type === 'full' ? 'full' : 'default'}
      dragVelocityThreshold={DRAG_VELOCITY_THRESHOLD}
      dragCloseThreshold={DRAG_CLOSE_THRESHOLD}
      tweenConfig={{ ease: SHEET_EASE, duration: SHEET_DURATION }}
      className={`MuiDialog-root MuiDialog-container ${
        type === 'half' ? 'half-dialog' : 'full-dialog'
      } ${isDashboard ? 'dashboard' : ''}`}
      style={{
        zIndex,
        ...sheetLiftStyle,
        ...(isDashboard
          ? ({
              '--slide-dialog-dashboard-inset': `${stylesVariables.dashboardDialogLeft}px`,
            } as React.CSSProperties)
          : {}),
      }}
    >
      <SlideDialogTitleContext.Provider value={setContentTitle}>
        <SlideDialogHeaderActionContext.Provider value={setContentAction}>
          <SlideDialogTabsContext.Provider value={setContentTabs}>
            <SlideDialogSheet
              onClose={onClose}
              component={shownComponent}
              title={contentTitle ?? title}
              fadeWithSheet={hasOpened}
              enableSwipeToClose={enableSwipeToClose}
              prefs={prefs}
              isLoading={isLoading}
              headerAction={resolvedHeaderAction}
              tabBar={tabBar}
              type={type}
            />
          </SlideDialogTabsContext.Provider>
        </SlideDialogHeaderActionContext.Provider>
      </SlideDialogTitleContext.Provider>
      <Sheet.Backdrop
        unstyled={false}
        className='slide-dialog-backdrop'
        onTap={() => closeAllSlideDialogs(type)}
      />
    </Sheet>
  )
}
