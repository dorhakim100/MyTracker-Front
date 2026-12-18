import { PropsWithChildren, useMemo } from 'react'
import { useSelector } from 'react-redux'
import { AnimatePresence, motion, Variants } from 'framer-motion'
import { RootState } from '../../store/store'

export type SlideMotionMode = 'slide' | 'zoom'

interface SlideAnimationProps {
  motionKey: string | number
  direction?: number
  mode?: SlideMotionMode
  duration?: number
  distance?: number
  fade?: boolean
  className?: string
  onClick?: () => void
  overflow?: 'hidden' | 'scroll'
}

const ZOOM_OUT = 1.06
const ZOOM_IN = 0.94

export function SlideAnimation({
  children,
  motionKey,
  direction = 1,
  mode = 'slide',
  duration = 0.25,
  distance = 360,
  fade = true,
  className,
  overflow = 'hidden',
  onClick,
}: PropsWithChildren<SlideAnimationProps>) {
  const isRtl = useSelector(
    (state: RootState) => state.systemModule.prefs.lang === 'he'
  )
  const effectiveDirection = useMemo(
    () => (mode === 'slide' && isRtl ? -direction : direction),
    [isRtl, direction, mode]
  )

  const variants: Variants =
    mode === 'zoom'
      ? {
          // direction > 0 = zoom out (broader), < 0 = zoom in (narrower)
          enter: (dir: number) => ({
            scale: dir > 0 ? ZOOM_OUT : ZOOM_IN,
            opacity: 0,
          }),
          center: { scale: 1, opacity: 1 },
          exit: (dir: number) => ({
            scale: dir > 0 ? ZOOM_IN : ZOOM_OUT,
            opacity: 0,
          }),
        }
      : {
          enter: (dir: number) => ({
            x: dir > 0 ? distance : -distance,
            ...(fade ? { opacity: 0 } : {}),
          }),
          center: { x: 0, ...(fade ? { opacity: 1 } : {}) },
          exit: (dir: number) => ({
            x: dir > 0 ? -distance : distance,
            ...(fade ? { opacity: 0 } : {}),
          }),
        }

  return (
    <AnimatePresence
      initial={false}
      custom={effectiveDirection}
      mode='wait'
    >
      <motion.div
        key={motionKey}
        custom={effectiveDirection}
        variants={variants}
        initial='enter'
        animate='center'
        exit='exit'
        transition={{ type: 'tween', duration }}
        className={className}
        style={{
          overflow,
          willChange: 'transform',
          position: 'relative',
          zIndex: 0,
          transformOrigin: 'center center',
        }}
        onClick={() => onClick?.()}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}
