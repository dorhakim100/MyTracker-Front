import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Divider, Typography } from '@mui/material'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { CustomToggle } from '../../CustomMui/CustomToggle/CustomToggle'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import type { ToggleOption } from '../../CustomMui/CustomToggle/CustomToggle'
import {
  bmrService,
  type Gender,
  type ActivityLevel,
} from '../../services/bmr/bmr.service'
import { BmrFormState } from '../../types/bmrForm/BmrForm'
import { CustomSelect } from '../../CustomMui/CustomSelect/CustomSelect'
import { getArrayOfNumbers } from '../../services/util.service'
import { genderOptions } from '../helpers/GenderOptions'
import { User } from '../../types/user/User'
import { capacitorService } from '../../services/capacitor.service'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import {
  displayLength,
  displayWeight,
  lengthPickerRange,
  storeLength,
  storeWeight,
  weightPickerRange,
} from '../../services/units/units.service'

export const getActivityOptions = (
  t: (key: string) => string
): ToggleOption[] => [
  { value: 'sedentary', label: t('bmr.none') },
  { value: 'light', label: t('bmr.low') },
  { value: 'moderate', label: t('bmr.medium') },
  { value: 'daily', label: t('bmr.high') },
]

interface Options {
  label: string
  values: ToggleOption[] | string[]
  onChange: (val: string) => void
  type: 'toggle' | 'select'
  key: keyof BmrFormState
  extra?: string
  className?: string
}

const DEFAULT_WEIGHT = 70
const DEFAULT_GENDER = 'male'
const DEFAULT_AGE = 25
const DEFAULT_HEIGHT = 170
const DEFAULT_ACTIVITY_LEVEL = 'sedentary'

interface BmrCardProps {
  sentUser: User | undefined
}

export function BmrCard({ sentUser }: BmrCardProps) {
  const { t } = useTranslation()
  const { weightUnit, heightUnit } = useUnitPrefs()
  const prefs = useSelector(
    (storeState: RootState) => storeState.systemModule.prefs
  )

  const user = useSelector(
    (storeState: RootState) => storeState.userModule.user
  )

  const isDashboard = useSelector(
    (storeState: RootState) => storeState.systemModule.isDashboard
  )

  const viewdUser = useMemo(() => {
    return sentUser || user
  }, [sentUser, user])

  const calculatedAge = useMemo(() => {
    if (!viewdUser?.details?.birthdate) return DEFAULT_AGE
    return (
      new Date().getFullYear() -
      new Date(viewdUser.details.birthdate).getFullYear()
    )
  }, [viewdUser])

  const [form, setForm] = useState<BmrFormState>({
    ...bmrService.getDefaultFormState(),
    weightKg: Math.round(viewdUser?.lastWeight?.kg || DEFAULT_WEIGHT) + '',
    gender: viewdUser?.details?.gender || DEFAULT_GENDER,
    ageYears: calculatedAge + '',
    heightCm: (viewdUser?.details?.height || DEFAULT_HEIGHT) + '',
    activity: viewdUser?.details?.activity || DEFAULT_ACTIVITY_LEVEL,
  })

  const bmr = useMemo(() => {
    const age = +form.ageYears
    const height = +form.heightCm
    const weight = +form.weightKg
    return bmrService.calculate({
      ageYears: age,
      gender: form.gender,
      heightCm: height,
      weightKg: weight,
    })
  }, [form, viewdUser])

  //   const activityBuffer = useMemo(() => {
  //     return bmrService.calculateActivityBuffer(bmr, form.activity)
  //   }, [bmr, form.activity])

  useEffect(() => {
    const weightKg = viewdUser?.lastWeight?.kg || DEFAULT_WEIGHT

    if (viewdUser)
      setForm({
        ...form,
        gender: viewdUser.details.gender,
        heightCm: viewdUser.details.height + '',
        weightKg: Math.round(weightKg) + '',
        activity: viewdUser.details.activity,
        ageYears: calculatedAge + '',
      })
  }, [viewdUser, calculatedAge])

  const tdee = useMemo(() => {
    return bmrService.calculateTDEE(bmr, form.activity)
  }, [bmr, form.activity])

  const options: Options[] = [
    {
      label: t('bmr.gender'),
      values: genderOptions,
      onChange: (val: string) => onChange('gender', val as Gender),
      type: 'toggle',
      className: 'full-width',

      key: 'gender',
    },
    {
      label: t('bmr.age'),
      onChange: (val: string) => onChange('ageYears', val),
      values: getArrayOfNumbers(1, 100, true) as string[],
      type: 'select',
      key: 'ageYears',
      className: 'first-column',
    },
    {
      label: t('bmr.height'),
      onChange: (val: string) =>
        onChange('heightCm', String(storeLength(+val, heightUnit))),
      values: getArrayOfNumbers(
        lengthPickerRange(100, 250, heightUnit).min,
        lengthPickerRange(100, 250, heightUnit).max,
        true
      ) as string[],
      type: 'select',
      key: 'heightCm',
      extra: heightUnit === 'ft' ? t('user.in') : t('user.cm'),
      className: 'second-column',
    },
    {
      label: t('bmr.weight'),
      onChange: (val: string) =>
        onChange('weightKg', String(storeWeight(+val, weightUnit))),
      values: getArrayOfNumbers(
        weightPickerRange(30, 250, weightUnit).min,
        weightPickerRange(30, 250, weightUnit).max,
        true
      ) as string[],
      type: 'select',
      key: 'weightKg',
      extra: weightUnit === 'lbs' ? t('user.lbs') : t('user.kg'),
      className: 'full-width',
    },
    {
      label: t('user.activity'),
      values: getActivityOptions(t),
      onChange: (val: string) => onChange('activity', val as ActivityLevel),
      type: 'toggle',
      key: 'activity',
      className: 'full-width',
    },
  ]

  function onChange<K extends keyof BmrFormState>(
    key: K,
    value: BmrFormState[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function onReset() {
    setForm(bmrService.getDefaultFormState())
  }

  return (
    <div
      //   variant='outlined'
      className={`bmr-card ${prefs.isDarkMode ? 'dark-mode' : ''} ${
        isDashboard ? 'dashboard' : ''
      }`}
    >
      {/* <Typography variant='h6'>BMR Calculator</Typography> */}

      <div className='bmr-form-container'>
        {options.map((option) => {
          if (option.type === 'select')
            return (
              <div
                className={`select-container ${option.className}`}
                key={`${option.key}-${option.label}`}
              >
                <CustomSelect
                  tooltipTitle={t('common.editOption', {
                    option: option.label,
                  })}
                  label={option.label}
                  values={option.values as string[]}
                  value={
                    option.key === 'heightCm'
                      ? String(
                          Math.round(displayLength(+form.heightCm, heightUnit))
                        )
                      : option.key === 'weightKg'
                        ? String(
                            Math.round(
                              displayWeight(+form.weightKg, weightUnit)
                            )
                          )
                        : form[option.key as keyof BmrFormState]
                  }
                  onChange={(val) => option.onChange(val)}
                  extra={option.extra}
                  className={`${option.className} ${prefs.favoriteColor}`}
                />
              </div>
            )

          if (option.type === 'toggle')
            return (
              <div
                className={`toggle-container ${option.className}`}
                key={`${option.key}-${option.label}`}
              >
                <Typography variant='body1'>{option.label}</Typography>
                <CustomToggle
                  value={form[option.key as keyof BmrFormState]}
                  options={option.values as ToggleOption[]}
                  onChange={async (val) => {
                    onChange(option.key as keyof BmrFormState, val)
                    capacitorService.vibrate('Light')
                  }}
                />
              </div>
            )
        })}
      </div>

      <Divider className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`} />

      <div className='bmr-result-grid'>
        <div className='bmr-result-row'>
          <Typography variant='body1'>{t('bmr.title')}</Typography>
          <Typography
            variant='h6'
            className='bmr-value'
          >
            {bmr ? `${bmr} kcal` : '--'}
          </Typography>
        </div>
        {/* <div className='bmr-result-row'>
          <Typography variant='body1'>Activity buffer</Typography>
          <Typography variant='h6' className='bmr-value'>
            {bmr ? `+${activityBuffer} kcal` : '--'}
          </Typography>
        </div> */}
        <div className='bmr-result-row total'>
          <Typography variant='body1'>
            {t('bmr.dailyCaloriesBurned')}
          </Typography>
          <Typography
            variant='h5'
            className='bmr-value'
          >
            {bmr ? `${tdee} kcal` : '--'}
          </Typography>
        </div>
      </div>

      <CustomButton
        text={t('bmr.reset')}
        onClick={onReset}
        fullWidth
      />
    </div>
  )
}
