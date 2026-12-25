import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { CustomToggle } from '../../../CustomMui/CustomToggle/CustomToggle'
import { CustomDatePicker } from '../../../CustomMui/CustomDatePicker/CustomDatePicker'
import { ClockPicker } from '../../Pickers/ClockPicker'
import { PickerSelect } from '../../Pickers/PickerSelect'
import { SlideDialog } from '../../SlideDialog/SlideDialog'
import {
  ActivityPicker,
  isActivityLevel,
} from '../../ActivityPicker/ActivityPicker'
import { useUnitPrefs } from '../../../hooks/useUnitPrefs'
import {
  cmToFeetInches,
  displayWeight,
  feetInchesToCm,
  feetPickerValues,
  formatHeight,
  pickerNumbers,
  storeWeight,
  weightPickerRange,
} from '../../../services/units/units.service'
import type { ActivityLevel, Gender } from '../../../services/bmr/bmr.service'
import type { OnboardingBody } from '../../../services/onboarding/onboarding-draft.service'
import type { RootState } from '../../../store/store'
import { aboutYouNs } from './locals'
import './locals'

const HEIGHT_MIN = 120
const HEIGHT_MAX = 230
const WEIGHT_MIN = 30
const WEIGHT_MAX = 250
const HEIGHT_START = 170
const WEIGHT_START = 70

function readNumber(value: unknown) {
  const number = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(number) ? number : undefined
}

function toLocalIso(timestamp: number) {
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function fromIso(iso: string) {
  const [year, month, day] = iso.split('-').map(Number)
  if (!year || !month || !day) return undefined
  return new Date(year, month - 1, day).getTime()
}

export function isAboutYouValid(body: OnboardingBody) {
  if (body.gender !== 'male' && body.gender !== 'female') return false
  const birthdate = readNumber(body.birthdate)
  const height = readNumber(body.height)
  const weight = readNumber(body.weightKg)
  if (birthdate === undefined || height === undefined || weight === undefined)
    return false
  if (!isActivityLevel(body.activity)) return false
  if (height < HEIGHT_MIN || height > HEIGHT_MAX) return false
  if (weight < WEIGHT_MIN || weight > WEIGHT_MAX) return false
  return true
}

type AboutYouProps = {
  body: OnboardingBody
  onChange: (body: Partial<OnboardingBody>) => void
}

export function AboutYou({ body, onChange }: AboutYouProps) {
  const { t } = useTranslation(aboutYouNs)
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const { weightUnit, heightUnit } = useUnitPrefs()
  const [picker, setPicker] = useState<'height' | 'weight' | null>(null)
  const [dateOpen, setDateOpen] = useState(false)
  const lastPicker = useRef<'height' | 'weight'>('height')
  if (picker) lastPicker.current = picker
  const measure = picker ?? lastPicker.current

  const weightRange = weightPickerRange(WEIGHT_MIN, WEIGHT_MAX, weightUnit)
  const heights = useMemo(() => pickerNumbers(HEIGHT_MIN, HEIGHT_MAX), [])
  const weights = useMemo(
    () => pickerNumbers(weightRange.min, weightRange.max),
    [weightRange.min, weightRange.max],
  )
  const shownHeight =
    body.height == null
      ? undefined
      : heightUnit === 'ft'
        ? formatHeight(body.height, heightUnit)
        : body.height
  const shownWeight =
    body.weightKg == null ? undefined : displayWeight(body.weightKg, weightUnit)
  const heightFeet = cmToFeetInches(body.height ?? HEIGHT_START)

  const birthLabel = body.birthdate
    ? new Date(body.birthdate).toLocaleDateString(
        prefs.lang === 'he' ? 'he-IL' : 'en-US',
        { day: 'numeric', month: 'short', year: 'numeric' },
      )
    : undefined

  return (
    <div className='about-you-container'>
      <CustomToggle
        value={body.gender || ''}
        variant='segment'
        ariaLabel={t('gender')}
        options={[
          { value: 'male', label: t('male') },
          { value: 'female', label: t('female') },
        ]}
        onChange={(value) => onChange({ gender: value as Gender })}
      />
      <PickerSelect
        className={`${prefs.favoriteColor} ${
          prefs.isDarkMode ? 'dark-mode' : ''
        }`}
        openClock={() => setDateOpen(true)}
        option={{ label: t('birthdate'), key: 'birthdate' }}
        value={birthLabel}
        placeholder={'\u00a0'}
        minWidth={140}
      />
      <CustomDatePicker
        hideButton
        open={dateOpen}
        onClose={() => setDateOpen(false)}
        value={body.birthdate ? toLocalIso(body.birthdate) : ''}
        ariaLabel={t('birthdate')}
        onChange={(date) => {
          const birthdate = fromIso(date)
          if (birthdate) onChange({ birthdate })
        }}
      />
      <div className='about-you-measures'>
        <PickerSelect
          className={`${prefs.favoriteColor} ${
            prefs.isDarkMode ? 'dark-mode' : ''
          }`}
          openClock={() => setPicker('height')}
          option={{ label: t('height'), key: 'height' }}
          value={shownHeight}
          placeholder={'\u00a0'}
          afterString={heightUnit === 'ft' ? undefined : t('cm')}
          minWidth={140}
        />
        <PickerSelect
          className={`${prefs.favoriteColor} ${
            prefs.isDarkMode ? 'dark-mode' : ''
          }`}
          openClock={() => setPicker('weight')}
          option={{ label: t('weight'), key: 'weight' }}
          value={shownWeight}
          placeholder={'\u00a0'}
          afterString={t(weightUnit === 'lbs' ? 'lbs' : 'kg')}
          minWidth={140}
        />
      </div>
      <ActivityPicker
        value={body.activity}
        onChange={(activity: ActivityLevel) => onChange({ activity })}
      />
      <SlideDialog
        open={picker !== null}
        onClose={() => setPicker(null)}
        title={`${t(measure)} (${
          measure === 'weight'
            ? t(weightUnit === 'lbs' ? 'lbs' : 'kg')
            : heightUnit === 'ft'
              ? t('ft')
              : t('cm')
        })`}
        type='half'
        component={
          measure === 'height' && heightUnit === 'ft' ? (
            <ClockPicker
              key='height-ft'
              columns={[
                {
                  name: 'feet',
                  values: feetPickerValues(HEIGHT_MIN, HEIGHT_MAX),
                  format: (value) => `${value}'`,
                },
                {
                  name: 'inches',
                  values: pickerNumbers(0, 11),
                  format: (value) => `${value}"`,
                },
              ]}
              columnValues={heightFeet}
              onSaveValues={(values) =>
                onChange({
                  height: feetInchesToCm(values.feet, values.inches),
                })
              }
              onClose={() => setPicker(null)}
              isButtonsVisible={false}
            />
          ) : (
            <ClockPicker
              key={measure}
              value={
                measure === 'weight'
                  ? displayWeight(body.weightKg ?? WEIGHT_START, weightUnit)
                  : (body.height ?? HEIGHT_START)
              }
              onChange={(_, next) => {
                const rounded = Math.round(next)
                onChange(
                  measure === 'weight'
                    ? { weightKg: storeWeight(rounded, weightUnit) }
                    : { height: rounded },
                )
              }}
              onClose={() => setPicker(null)}
              isAfterValue={false}
              isButtonsVisible={false}
              valuesToDisplay={measure === 'weight' ? weights : heights}
              minValue={measure === 'weight' ? weightRange.min : HEIGHT_MIN}
              maxValue={measure === 'weight' ? weightRange.max : HEIGHT_MAX}
            />
          )
        }
      />
    </div>
  )
}
