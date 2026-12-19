import { useLayoutEffect, useRef } from 'react'
import { Chip } from '@mui/material'

interface TraineeStatusChipProps {
  label: string
  color: 'default' | 'success' | 'warning' | 'error'
  className: string
  onClick?: () => void
}

export function TraineeStatusChip({
  label,
  color,
  className,
  onClick,
}: TraineeStatusChipProps) {
  const chipRef = useRef<HTMLDivElement>(null)
  const prevWidthRef = useRef<number | null>(null)

  useLayoutEffect(() => {
    const chip = chipRef.current
    if (!chip) return

    const nextWidth = chip.offsetWidth
    const prevWidth = prevWidthRef.current
    prevWidthRef.current = nextWidth

    if (prevWidth == null || prevWidth === nextWidth) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    chip.style.width = `${prevWidth}px`
    chip.style.transition = 'width 220ms ease'
    requestAnimationFrame(() => {
      chip.style.width = `${nextWidth}px`
    })

    function onEnd() {
      if (!chip) return
      chip.style.width = ''
      chip.style.transition = ''
      chip.removeEventListener('transitionend', onEnd)
    }

    chip.addEventListener('transitionend', onEnd)
    return () => {
      if (!chip) return
      chip.removeEventListener('transitionend', onEnd)
      chip.style.width = ''
      chip.style.transition = ''
    }
  }, [label])

  return (
    <Chip
      ref={chipRef}
      label={label}
      size="small"
      color={color}
      variant="outlined"
      clickable={true}
      onClick={onClick}
      className={`trainee-status-chip ${className}`}
    />
  )
}
