import { CSSProperties, ReactElement, useEffect, useState } from 'react'
import {
  resolveFillColor,
  usesNeutralTrack,
  type FillProgressColor,
} from '../fillColors'

export type { FillProgressColor }

interface FillProgressProps {
  children: ReactElement
  /** 0–100. The bar fills this much of the chosen edge. */
  value: number
  position?: 'inline-start' | 'inline-end' | 'top' | 'bottom'
  size?: 's' | 'm' | 'l'
  color?: FillProgressColor
  className?: string
  display?: boolean
  display100?: boolean
  /** Pulses the part of the bar between `pulseFrom` and `value`. */
  pulseAnimation?: boolean
  /** 0–100. The value before the pending change. */
  pulseFrom?: number
}

function toFillRatio(value: number) {
  if (!Number.isFinite(value) || value <= 0) return 0
  if (value >= 100) return 1
  return value / 100
}

export function FillProgress({
  children,
  value,
  position = 'inline-start',
  size = 'm',
  color = 'success',
  className = '',
  display = true,
  display100 = display,
  pulseAnimation = false,
  pulseFrom = 0,
}: FillProgressProps) {
  const fillColor = resolveFillColor(color)
  const neutralTrack = usesNeutralTrack(color)

  const [afterMountValue, setAfterMountValue] = useState(display ? value : 0)

  useEffect(() => {
    if (display) {
      setAfterMountValue(value)
    } else {
      setAfterMountValue(0)
    }
  }, [value, display])

  const valueRatio = toFillRatio(afterMountValue)
  const isPulsing = pulseAnimation && display
  const pulseFromRatio = isPulsing ? toFillRatio(pulseFrom) : valueRatio

  return (
    <div
      className={`fill-progress-container ${position} size-${size}${
        neutralTrack ? ' neutral-track' : ''
      }${className ? ` ${className}` : ''}`}
      style={
        {
          '--fill-ratio': Math.min(valueRatio, pulseFromRatio),
          '--pulse-ratio': Math.max(valueRatio, pulseFromRatio),
          '--fill-color': fillColor.light,
          '--fill-color-dark': fillColor.dark,
        } as CSSProperties
      }
    >
      {children}
      <span
        className='fill-progress-clip'
        aria-hidden='true'
      >
        {display100 && <span className='fill-progress-track' />}
        {isPulsing && <span className='fill-progress-bar fill-progress-pulse' />}
        <span className='fill-progress-bar' />
      </span>
    </div>
  )
}
