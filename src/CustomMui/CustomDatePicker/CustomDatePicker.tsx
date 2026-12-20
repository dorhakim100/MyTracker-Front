import { useTranslation } from 'react-i18next'
import { useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import { he } from 'date-fns/locale'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import {
  CustomButton,
  type CustomButtonVariant,
} from '../CustomButton/CustomButton'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { MobileDatePicker } from '@mui/x-date-pickers/MobileDatePicker'
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns'
import { RootState } from '../../store/store'

interface CustomDatePickerProps {
  value?: string // ISO (yyyy-mm-dd)
  onChange: (isoDate: string) => void
  ariaLabel?: string
  className?: string
  variant?: CustomButtonVariant
  /** Blocks every day before today. Today stays selectable. */
  disablePast?: boolean
  size?: 'small' | 'medium'
  open?: boolean
  onClose?: () => void
  hideButton?: boolean
}

export function CustomDatePicker({
  value,
  onChange,
  ariaLabel,
  className,
  variant = 'medium',
  disablePast = false,
  size = 'medium',
  open: openProp,
  onClose,
  hideButton = false,
}: CustomDatePickerProps) {
  const { t } = useTranslation()
  const lang = useSelector((state: RootState) => state.systemModule.prefs.lang)
  const [openState, setOpenState] = useState(false)
  const open = openProp ?? openState
  const localIso = useMemo(
    () => value || new Date().toISOString().split('T')[0],
    [value],
  )

  const dateValue = useMemo(() => new Date(localIso), [localIso])

  function toIsoDateOnly(date: Date) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  function onOpen() {
    setOpenState(true)
  }

  function closePicker() {
    setOpenState(false)
    onClose?.()
  }

  return (
    <LocalizationProvider
      dateAdapter={AdapterDateFns}
      adapterLocale={lang === 'he' ? he : undefined}
    >
      {!hideButton && (
        <CustomButton
          isIcon
          icon={<CalendarMonthIcon />}
          ariaLabel={ariaLabel || 'open date picker'}
          onClick={onOpen}
          variant={variant}
          size={size}
          className={`custom-date-picker-button${
            variant === 'flat' ? '' : className ? ` ${className}` : ''
          }`}
          tooltipTitle={t('common.selectDate')}
        />
      )}

      <MobileDatePicker
        value={dateValue}
        disablePast={disablePast}
        onChange={(newDate: Date | null) => {
          if (!newDate) return
          const iso = toIsoDateOnly(newDate)

          onChange(iso)
          closePicker()
        }}
        open={open}
        onClose={closePicker}
        slotProps={{ textField: { style: { display: 'none' } } }}
        localeText={{
          cancelButtonLabel: t('common.cancel'),
          okButtonLabel: t('common.save'),
        }}
        className={`${className || ''}`}
      />
    </LocalizationProvider>
  )
}
