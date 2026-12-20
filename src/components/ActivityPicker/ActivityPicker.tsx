import { Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { RadioPicker } from '../RadioPicker/RadioPicker'
import { InfoHint } from '../InfoHint/InfoHint'
import type { ActivityLevel } from '../../services/bmr/bmr.service'
import { activityPickerNs } from './locals'
import './locals'

export const ACTIVITY_LEVELS: ActivityLevel[] = [
  'sedentary',
  'light',
  'moderate',
  'daily',
  'very_intense',
]

const ACTIVITY_COPY: Record<
  ActivityLevel,
  { label: string; hint: string } | undefined
> = {
  bmr: undefined,
  sedentary: { label: 'sedentary', hint: 'sedentaryHint' },
  light: { label: 'light', hint: 'lightHint' },
  moderate: { label: 'moderate', hint: 'moderateHint' },
  daily: { label: 'daily', hint: 'dailyHint' },
  very_intense: { label: 'veryIntense', hint: 'veryIntenseHint' },
}

type ActivityPickerProps = {
  value?: ActivityLevel
  onChange: (value: ActivityLevel) => void
  showLabel?: boolean
}

export function isActivityLevel(value: unknown): value is ActivityLevel {
  return ACTIVITY_LEVELS.includes(value as ActivityLevel)
}

export function ActivityPicker({
  value,
  onChange,
  showLabel = true,
}: ActivityPickerProps) {
  const { t } = useTranslation(activityPickerNs)

  return (
    <div className="activity-picker-container">
      {showLabel && (
        <div className="activity-picker-header">
          <InfoHint
            title={t('activityInfoTitle')}
            description={t('activityInfo')}
          />
          <Typography variant="body2">{t('activity')}</Typography>
        </div>
      )}
      <RadioPicker
        ariaLabel={t('activity')}
        value={value}
        options={ACTIVITY_LEVELS.map((activity) => {
          const copy = ACTIVITY_COPY[activity]
          return {
            value: activity,
            label: t(copy?.label || activity),
            hint: copy ? t(copy.hint) : undefined,
          }
        })}
        onChange={(next) => onChange(next as ActivityLevel)}
      />
    </div>
  )
}
