import { forwardRef, type ComponentPropsWithRef } from 'react'
import CircularProgress from '@mui/material/CircularProgress'
import { styled } from '@mui/material/styles'
import Switch, { SwitchProps } from '@mui/material/Switch'

declare module '@mui/material/Switch' {
  interface SwitchThumbSlotPropsOverrides {
    isLoading?: boolean
  }
}

type SwitchThumbProps = ComponentPropsWithRef<'span'> & {
  isLoading?: boolean
  ownerState?: unknown
  sx?: unknown
  as?: unknown
  component?: unknown
}

const SwitchThumb = forwardRef<HTMLSpanElement, SwitchThumbProps>(
  function SwitchThumb(
    {
      isLoading,
      ownerState: _ownerState,
      sx: _sx,
      as: _as,
      component: _component,
      ...props
    },
    ref
  ) {
    return (
      <span
        {...props}
        ref={ref}
      >
        {isLoading ? (
          <CircularProgress
            className={`custom-ios-switch-loader`}
            size={12}
            thickness={6}
            aria-hidden
          />
        ) : null}
      </span>
    )
  }
)

type CustomIOSSwitchProps = SwitchProps & {
  color?: string
  isLoading?: boolean
}

export const CustomIOSSwitch = styled(
  ({
    color: _favoriteColor,
    isLoading,
    className,
    onClick,
    onChange,
    ...props
  }: CustomIOSSwitchProps) => (
    <Switch
      focusVisibleClassName='.Mui-focusVisible'
      disableRipple
      {...props}
      className={[className, isLoading ? 'is-loading' : '']
        .filter(Boolean)
        .join(' ')}
      color='default'
      aria-busy={isLoading || undefined}
      slots={{ thumb: SwitchThumb }}
      slotProps={{ thumb: { isLoading } }}
      onClick={(event) => {
        if (isLoading) return
        onClick?.(event)
      }}
      onChange={(event, checked) => {
        if (isLoading) return
        onChange?.(event, checked)
      }}
    />
  )
)(({ theme }) => {
  return {
    width: 42,
    height: 26,
    padding: 0,
    '&.is-loading': {
      pointerEvents: 'none',
    },
    '& .MuiSwitch-switchBase': {
      padding: 0,
      margin: 2,
      transitionDuration: '300ms',
      '.MuiSwitch-thumb': {
        borderRadius: '100%',
      },
      '&.Mui-checked': {
        transform: 'translateX(16px)',
        color: '#fff',
        '& .MuiSwitch-thumb': {
          backgroundColor: '#fff',
        },
        '& + .MuiSwitch-track': {
          backgroundColor:
            'color-mix(in srgb, var(--accent) var(--chrome-tint-strong), transparent)',
          opacity: 1,
          border: 0,
          boxShadow:
            'inset 0 0 0 1.5px color-mix(in srgb, var(--accent) var(--chrome-ring), transparent)',
        },
        '&.Mui-disabled + .MuiSwitch-track': {
          opacity: 0.5,
        },
      },
      '&.Mui-focusVisible .MuiSwitch-thumb': {
        color: 'var(--accent)',
        border: '6px solid #fff',
      },
      '&.Mui-disabled .MuiSwitch-thumb': {
        color: theme.palette.grey[100],
        ...theme.applyStyles('dark', {
          color: theme.palette.grey[600],
        }),
      },
      '&.Mui-disabled + .MuiSwitch-track': {
        opacity: 0.7,
        ...theme.applyStyles('dark', {
          opacity: 0.3,
        }),
      },
    },
    '& .MuiSwitch-thumb': {
      boxSizing: 'border-box',
      width: 22,
      height: 22,
      backgroundColor: '#fff',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    '& .custom-ios-switch-loader': {
      color: 'var(--accent)',
    },
    '& .MuiSwitch-track': {
      borderRadius: 26 / 2,
      backgroundColor: '#E9E9EA',
      opacity: 1,
      transition: theme.transitions.create(['background-color'], {
        duration: 500,
      }),
      ...theme.applyStyles('dark', {
        backgroundColor: '#39393D',
      }),
    },
  }
})
