import { useTranslation } from 'react-i18next'
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useSelector } from 'react-redux'
import { CircularProgress } from '@mui/material'
import { he } from 'date-fns/locale'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import {
  CustomButton,
  type CustomButtonVariant,
} from '../CustomButton/CustomButton'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { MobileDatePicker } from '@mui/x-date-pickers/MobileDatePicker'
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns'
import {
  PickersDay,
  type PickersDayProps,
} from '@mui/x-date-pickers/PickersDay'
import {
  PickersLayout,
  type PickersLayoutProps,
} from '@mui/x-date-pickers/PickersLayout'
import { RootState } from '../../store/store'

interface CustomDatePickerProps {
  value?: string // ISO (yyyy-mm-dd)
  onChange: (isoDate: string) => void
  ariaLabel?: string
  className?: string
  variant?: CustomButtonVariant
  /** Blocks every day before today. Today stays selectable. */
  disablePast?: boolean
  /** Blocks every day after today. Today stays selectable. */
  disableFuture?: boolean
  size?: 'small' | 'medium'
  open?: boolean
  onClose?: () => void
  hideButton?: boolean
  marksKey?: string
  loadMarks?: (month: string) => Promise<string[]>
  views?: Array<'year' | 'month' | 'day'>
  openTo?: 'year' | 'month' | 'day'
}

const MarksLoaderContext = createContext(false)
const MarkedDatesContext = createContext<string[]>([])

function toIsoDateOnly(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function monthKey(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

function shiftMonth(month: string, diff: number) {
  const [year, monthNumber] = month.split('-').map(Number)
  return monthKey(new Date(year, monthNumber - 1 + diff, 1))
}

function MarkedDay(props: PickersDayProps) {
  const markedDates = useContext(MarkedDatesContext)
  const iso = toIsoDateOnly(props.day)
  const isMarked = markedDates.includes(iso)
  return (
    <PickersDay
      {...props}
      className={`${props.className || ''}${isMarked ? ' is-marked' : ''}`}
    />
  )
}

function MarksLayout(props: PickersLayoutProps<Date | null>) {
  const isMarksLoading = useContext(MarksLoaderContext)
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)

  return (
    <div className='custom-date-picker-layout'>
      <PickersLayout {...props} />
      {isMarksLoading && (
        <div
          className='custom-date-picker-marks-loader'
          role='status'
        >
          <CircularProgress
            size={22}
            className={prefs.favoriteColor}
          />
        </div>
      )}
    </div>
  )
}

export function CustomDatePicker({
  value,
  onChange,
  ariaLabel,
  className,
  variant = 'medium',
  disablePast = false,
  disableFuture = false,
  size = 'medium',
  open: openProp,
  onClose,
  hideButton = false,
  marksKey,
  loadMarks,
  views,
  openTo,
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
  const [visibleMonth, setVisibleMonth] = useState(() => monthKey(dateValue))
  const [markedDates, setMarkedDates] = useState<string[]>([])
  const [loadedMonths, setLoadedMonths] = useState<string[]>([])
  const loadMarksRef = useRef(loadMarks)
  const loadedMonthsRef = useRef<string[]>([])
  const loadingMonthsRef = useRef<string[]>([])
  const marksByMonthRef = useRef<Record<string, string[]>>({})

  loadMarksRef.current = loadMarks

  const isMarksLoading = Boolean(
    loadMarks && open && !loadedMonths.includes(visibleMonth),
  )

  useEffect(() => {
    loadedMonthsRef.current = []
    loadingMonthsRef.current = []
    marksByMonthRef.current = {}
    setMarkedDates([])
    setLoadedMonths([])
  }, [marksKey])

  useEffect(() => {
    setVisibleMonth(monthKey(dateValue))
  }, [dateValue])

  useEffect(() => {
    if (!open || !loadMarksRef.current) return
    async function loadVisibleMarks() {
      try {
        await loadAround(visibleMonth)
      } catch {
        return
      }
    }
    loadVisibleMarks()
  }, [open, visibleMonth, marksKey])

  async function loadMonth(month: string) {
    const loader = loadMarksRef.current
    if (!loader) return
    if (loadedMonthsRef.current.includes(month)) return
    if (loadingMonthsRef.current.includes(month)) return

    loadingMonthsRef.current = [...loadingMonthsRef.current, month]

    try {
      const dates = await loader(month)
      marksByMonthRef.current[month] = dates
      loadedMonthsRef.current = [...loadedMonthsRef.current, month]
      setLoadedMonths(loadedMonthsRef.current)
      setMarkedDates(Object.values(marksByMonthRef.current).flat())
    } catch {
      marksByMonthRef.current[month] = []
      loadedMonthsRef.current = [...loadedMonthsRef.current, month]
      setLoadedMonths(loadedMonthsRef.current)
    } finally {
      loadingMonthsRef.current = loadingMonthsRef.current.filter(
        (item) => item !== month,
      )
    }
  }

  async function loadAround(month: string) {
    await Promise.all([
      loadMonth(shiftMonth(month, -1)),
      loadMonth(month),
      loadMonth(shiftMonth(month, 1)),
    ])
  }

  async function onOpen() {
    setOpenState(true)
    setVisibleMonth(monthKey(dateValue))
    if (loadMarksRef.current) await loadAround(monthKey(dateValue))
  }

  function closePicker() {
    setOpenState(false)
    onClose?.()
  }

  async function onMonthChange(month: Date) {
    const nextMonth = monthKey(month)
    setVisibleMonth(nextMonth)
    if (loadMarksRef.current) await loadAround(nextMonth)
  }

  async function onYearChange(year: Date) {
    const nextMonth = `${year.getFullYear()}-${visibleMonth.slice(5)}`
    setVisibleMonth(nextMonth)
    if (loadMarksRef.current) await loadAround(nextMonth)
  }

  return (
    <MarksLoaderContext.Provider value={isMarksLoading}>
      <MarkedDatesContext.Provider value={markedDates}>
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
            disableFuture={disableFuture}
            views={views}
            openTo={openTo}
            closeOnSelect={openTo === 'year'}
            onChange={(newDate: Date | null) => {
              if (!newDate) return
              const iso = toIsoDateOnly(newDate)

              onChange(iso)
              closePicker()
            }}
            open={open}
            onClose={closePicker}
            onMonthChange={onMonthChange}
            onYearChange={onYearChange}
            slots={
              loadMarks
                ? {
                    day: MarkedDay,
                    layout: MarksLayout,
                  }
                : undefined
            }
            slotProps={{ textField: { style: { display: 'none' } } }}
            localeText={{
              cancelButtonLabel: t('common.cancel'),
              okButtonLabel: t('common.save'),
            }}
            className={`${className || ''}`}
          />
        </LocalizationProvider>
      </MarkedDatesContext.Provider>
    </MarksLoaderContext.Provider>
  )
}
