import { Button, IconButton, Tooltip } from '@mui/material'
import type { SxProps, Theme } from '@mui/material/styles'
import type { ReactNode, MouseEvent } from 'react'
import { useSelector } from 'react-redux'
import { BorderBeam } from 'border-beam'
import { RootState } from '../../store/store'
import { ClickAnimation } from '../../components/ClickAnimation/ClickAnimation'

import { capacitorService } from '../../services/capacitor.service'

export type CustomButtonVariant =
  | 'subtle'
  | 'medium'
  | 'strong'
  | 'flat'
  | 'thin'
  | 'black'
  | 'white'

export type BeamSpeed = 'slow' | 'medium' | 'fast'

export const beamDuration: Record<BeamSpeed, number> = {
  slow: 5,
  medium: 3,
  fast: 1.96,
}

interface CustomButtonProps {
  text?: string
  className?: string
  isIcon?: boolean
  icon?: ReactNode
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void
  disabled?: boolean
  backgroundColor?: string
  ariaLabel?: string
  size?: 'small' | 'medium' | 'large'
  fullWidth?: boolean
  sx?: SxProps<Theme>
  isIconReverse?: boolean
  tooltipTitle?: string
  shouldVibrate?: boolean
  variant?: CustomButtonVariant
  borderIcon?: boolean
  wrapperClassName?: string
  aiButton?: boolean
  beamSpeed?: BeamSpeed
}

export function CustomButton({
  text,
  className,
  isIcon = false,
  icon,
  onClick,
  disabled = false,
  backgroundColor,
  ariaLabel,
  size = 'medium',
  fullWidth = false,
  sx,
  isIconReverse = false,
  tooltipTitle,
  shouldVibrate = true,
  variant,
  borderIcon = false,
  wrapperClassName,
  aiButton = false,
  beamSpeed = 'medium',
}: CustomButtonProps) {
  const resolvedVariant = variant ?? (isIcon ? 'medium' : 'strong')
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs,
  )
  const isNeutral = resolvedVariant === 'black' || resolvedVariant === 'white'
  const colorClass = isNeutral ? '' : prefs.favoriteColor || ''
  const beamTheme: 'dark' | 'light' =
    resolvedVariant === 'black'
      ? 'dark'
      : resolvedVariant === 'white'
        ? 'light'
        : prefs.isDarkMode
          ? 'dark'
          : 'light'

  const isDashboard = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isDashboard,
  )

  // const resolvedBg = backgroundColor || prefs.favoriteColor || undefined
  const resolvedBg = backgroundColor || undefined

  function withBeam(node: ReactNode) {
    if (!aiButton) return node
    return (
      <BorderBeam
        borderRadius={isIcon ? 999 : 10}
        theme={beamTheme}
        active={!disabled}
        duration={beamDuration[beamSpeed]}
        className={`custom-button-beam${fullWidth ? ' full-width' : ''}`}
      >
        {node}
      </BorderBeam>
    )
  }

  return (
    <ClickAnimation
      disabled={isDashboard ? true : disabled}
      className={`custom-button-wrapper variant-${resolvedVariant} ${
        wrapperClassName || ''
      } ${borderIcon ? 'border-icon' : ''} ${
        prefs.isDarkMode ? 'dark-mode' : ''
      } ${disabled ? 'disabled' : ''} ${colorClass} ${
        aiButton && fullWidth ? 'full-width' : ''
      }`}
    >
      {isIcon ? (
        <Tooltip
          title={
            tooltipTitle ||
            ariaLabel ||
            (typeof text === 'string' ? text : 'button')
          }
          disableHoverListener={tooltipTitle && isDashboard ? false : true}
          disableTouchListener={tooltipTitle && isDashboard ? false : true}
          disableFocusListener={tooltipTitle && isDashboard ? false : true}
        >
          <span style={{ display: 'inline-flex' }}>
            {withBeam(
              <IconButton
                aria-label={
                  ariaLabel || (typeof text === 'string' ? text : 'button')
                }
                onClick={async (e) => {
                  onClick?.(e)
                  if (shouldVibrate) {
                    capacitorService.vibrate('Light')
                  }
                }}
                disabled={disabled}
                size={size}
                className={`custom-button variant-${resolvedVariant} icon-button ${
                  className || ''
                } ${resolvedVariant === 'flat' || isNeutral ? '' : colorClass}`}
                sx={{
                  backgroundColor: resolvedBg,
                  color: resolvedBg ? '#fff' : undefined,
                  borderRadius: 999,
                  touchAction: 'manipulation',
                  WebkitTapHighlightColor: 'transparent',
                  '&:hover': {
                    backgroundColor: resolvedBg,
                    filter: resolvedBg ? 'brightness(0.95)' : undefined,
                  },
                  '&:active': {
                    transform: 'scale(0.98)',
                  },
                  '&:focus': { outline: 'none' },
                  ...sx,
                }}
              >
                {icon}
              </IconButton>,
            )}
          </span>
        </Tooltip>
      ) : (
        withBeam(
          <Button
            variant="contained"
            size={size}
            fullWidth={fullWidth}
            aria-label={
              ariaLabel || (typeof text === 'string' ? text : 'button')
            }
            onClick={async (e) => {
              onClick?.(e)
              if (shouldVibrate) {
                capacitorService.vibrate('Light')
              }
            }}
            disabled={disabled}
            className={`custom-button variant-${resolvedVariant} ${
              className || ''
            } ${colorClass} ${disabled ? 'disabled' : ''} ${
              prefs.isDarkMode ? 'dark-mode' : ''
            } ${isDashboard ? 'dashboard' : ''}`}
          >
            {icon && isIconReverse && icon}
            {text}
            {icon && !isIconReverse && icon}
          </Button>,
        )
      )}
    </ClickAnimation>
  )
}
