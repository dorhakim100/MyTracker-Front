import { useTranslation } from 'react-i18next'
import { IconButton, Tooltip } from '@mui/material'
import { useSelector } from 'react-redux'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'

import { RootState } from '../../store/store'
import { TimesContainer } from '../TimesContainer/TimesContainer'
import { CustomDatePicker } from '../../CustomMui/CustomDatePicker/CustomDatePicker'
import { capacitorService } from '../../services/capacitor.service'

interface DayControllerProps {
  selectedDay: Date
  selectedDayDate: string
  isToday: boolean
  onDayChange: (diff: number) => void
  onDateChange: (date: string) => void
  datePickerVariant?: 'flat' | 'medium'
  datePickerSize?: 'small' | 'medium'
  marksKey?: string
  loadMarks?: (month: string) => Promise<string[]>
}

export function DayController({
  selectedDay,
  selectedDayDate,
  isToday,
  onDayChange,
  onDateChange,
  datePickerVariant = 'flat',
  datePickerSize = 'medium',
  marksKey,
  loadMarks,
}: DayControllerProps) {
  const { t } = useTranslation()
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs,
  )
  const isDashboard = useSelector(
    (state: RootState) => state.systemModule.isDashboard,
  )
  return (
    <div className='day-controller-container'>
      <Tooltip
        title={t('day.previousDay')}
        disableHoverListener={!isDashboard}
        disableTouchListener={!isDashboard}
        disableFocusListener={!isDashboard}
      >
        <IconButton
          onClick={async () => {
            onDayChange(-1)
            capacitorService.vibrate('Light')
          }}
        >
          {prefs.lang === 'he' ? <ArrowForwardIcon /> : <ArrowBackIcon />}
        </IconButton>
      </Tooltip>
      <div
        className={`time-controls-container ${
          isToday ? `today ${prefs.favoriteColor}` : ''
        } ${prefs.isDarkMode ? 'dark-mode' : ''}`}
      >
        <TimesContainer isClock={false} selectedDay={selectedDay} />
        <CustomDatePicker
          value={selectedDayDate}
          onChange={onDateChange}
          variant={datePickerVariant}
          size={datePickerSize}
          marksKey={marksKey}
          loadMarks={loadMarks}
        />
      </div>
      <Tooltip
        title={t('day.nextDay')}
        disableHoverListener={!isDashboard}
        disableTouchListener={!isDashboard}
        disableFocusListener={!isDashboard}
      >
        <IconButton
          onClick={async () => {
            onDayChange(1)
            capacitorService.vibrate('Light')
          }}
        >
          {prefs.lang === 'he' ? <ArrowBackIcon /> : <ArrowForwardIcon />}
        </IconButton>
      </Tooltip>
    </div>
  )
}
