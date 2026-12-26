import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'

import { CustomAlertDialog } from '../../CustomMui/CustomAlertDialog/CustomAlertDialog'
import { CustomDatePicker } from '../../CustomMui/CustomDatePicker/CustomDatePicker'
import { CustomIOSSwitch } from '../../CustomMui/CustomIOSSwitch/CustomIOSSwitch'
import { CustomTabPanel } from '../../CustomMui/CustomTabs/CustomTabs'
import { InfoHint } from '../InfoHint/InfoHint'
import { SaveCancel } from '../SaveCancel/SaveCancel'
import { CaloriesEdit } from '../CaloriesProgress/CaloriesEdit'
import { EditMacros } from '../MacrosProgress/EditMacros'
import { EditExtraMacros } from '../ExtraMacrosProgress/EditExtraMacros'
import { MacrosDistributionEdit } from '../MacrosDistribution/MacrosDistributionEdit'
import { useTrackedMacros } from '../../hooks/useTrackedMacros'
import {
  getExtraMacrosTitle,
  scaleExtraMacros,
} from '../../services/macros/extra-macros.service'
import { useSlideDialogTabs } from '../SlideDialog/slide-dialog-tabs'
import { dayService } from '../../services/day/day.service'
import {
  previousDayKey,
  standingDayGoal,
  startingDayGoal,
} from '../../services/day/day-goal.service'
import { israelTodayKey } from '../../services/health/activity-dates'
import { showErrorMsg, showSuccessMsg } from '../../services/event-bus.service'
import { goalService } from '../../services/goal/goal.service'
import { stampLoggedTodayGoalCalories } from '../../services/day/stamp-day-goal.service'
import { syncStepsWidget } from '../../services/widget/steps-widget.service'
import { setIsLoading } from '../../store/actions/system.actions'
import { syncUserStreaks } from '../../store/actions/streak.actions'
import {
  optimisticUpdateUser,
  updateUser,
} from '../../store/actions/user.actions'
import { RootState, store } from '../../store/store'
import type { Goal } from '../../types/goal/Goal'
import type { DayGoal } from '../../types/loggedToday/LoggedToday'
import type { User } from '../../types/user/User'
import { dayGoalEditNs } from './locals'
import './locals'

export type DayGoalField =
  | 'calories'
  | 'macros'
  | 'extraMacros'
  | 'distribution'

interface DayGoalEditProps {
  open: boolean
  onClose: () => void
  field: DayGoalField
  successMessage: string
  errorMessage: string
}

function labelForDate(key: string, lang: string) {
  const [year, month, day] = key.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day, 12))
  return date.toLocaleDateString(lang === 'he' ? 'he-IL' : 'en', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
}

function goalFromNumbers(standing: Goal, numbers: DayGoal): Goal {
  return {
    ...standing,
    dailyCalories: numbers.calories,
    macros: {
      ...standing.macros,
      calories: numbers.calories,
      protein: numbers.protein,
      carbs: numbers.carbs,
      fat: numbers.fat,
      ...scaleExtraMacros(numbers),
    },
  }
}

function numbersFromDraft(draft: Goal | Partial<Goal> | null): DayGoal | null {
  if (!draft?.macros) return null
  const calories = Math.round(Number(draft.dailyCalories) || 0)
  const protein = Math.round(Number(draft.macros.protein) || 0)
  const carbs = Math.round(Number(draft.macros.carbs) || 0)
  const fat = Math.round(Number(draft.macros.fat) || 0)
  if (![calories, protein, carbs, fat].every((n) => n >= 0)) return null
  return {
    calories,
    protein,
    carbs,
    fat,
    ...scaleExtraMacros(draft.macros, 1, 0),
  }
}

export function DayGoalEdit({
  open,
  onClose,
  field: fieldProp,
  successMessage,
  errorMessage,
}: DayGoalEditProps) {
  const { t } = useTranslation(dayGoalEditNs)
  const { t: tCommon } = useTranslation()
  const lang = useSelector((state: RootState) => state.systemModule.prefs.lang)
  const favoriteColor = useSelector(
    (state: RootState) => state.systemModule.prefs.favoriteColor,
  )

  const trackedMacros = useTrackedMacros()
  const [forDate, setForDate] = useState(true)
  const [date, setDate] = useState(israelTodayKey)
  const [field, setField] = useState<DayGoalField>(fieldProp)
  const [shownGoal, setShownGoal] = useState<Goal | null>(null)
  const [seedKey, setSeedKey] = useState(0)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const goalRef = useRef<Goal | Partial<Goal>>({})
  const forDateRef = useRef(forDate)
  const fieldRef = useRef(field)
  forDateRef.current = forDate
  fieldRef.current = field

  const onFieldChange = useCallback((next: string) => {
    if (
      next !== 'calories' &&
      next !== 'macros' &&
      next !== 'extraMacros' &&
      next !== 'distribution'
    )
      return
    if (next === fieldRef.current) return
    const draft = goalRef.current
    if (draft?.macros) setShownGoal(draft as Goal)
    setField(next)
  }, [])

  const tabOptions = useMemo(
    () => [
      { value: 'calories' as const, label: tCommon('macros.calories') },
      { value: 'macros' as const, label: tCommon('macros.macros') },
      ...(trackedMacros.length
        ? [
            {
              value: 'extraMacros' as const,
              label: tCommon(getExtraMacrosTitle(trackedMacros)),
            },
          ]
        : []),
      { value: 'distribution' as const, label: tCommon('macros.distribution') },
    ],
    [tCommon, trackedMacros],
  )

  const dialogTabs = useMemo(
    () => ({
      options: tabOptions,
      variant: 'fullWidth' as const,
      value: field,
      onChange: onFieldChange,
    }),
    [field, onFieldChange, tabOptions],
  )

  useSlideDialogTabs(dialogTabs)

  useEffect(() => {
    if (!open) return
    setField(fieldProp)
    setForDate(true)
    setDate(israelTodayKey())
    setConfirmOpen(false)
    setShownGoal(null)
  }, [open, fieldProp])

  useEffect(() => {
    if (!open) return
    const current = store.getState().userModule.user
    if (!current?._id || !current.currGoal) return
    let cancelled = false
    setLoading(true)
    const userId = current._id
    const standing = current.currGoal

    dayService
      .findDay(userId, date)
      .then(async (selected) => {
        const previous = await dayService.findDay(userId, previousDayKey(date))
        if (cancelled) return null
        return startingDayGoal(
          selected?.dayGoal,
          previous?.dayGoal,
          standingDayGoal(standing),
        )
      })
      .then((numbers) => {
        if (cancelled || !numbers) return
        const next = goalFromNumbers(standing, numbers)
        goalRef.current = next
        setShownGoal(next)
        setSeedKey((key) => key + 1)
        setLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setLoading(false)
        showErrorMsg(errorMessage)
      })

    return () => {
      cancelled = true
    }
  }, [open, date, errorMessage])

  function requestSave() {
    if (forDateRef.current) {
      saveDate().catch(() => showErrorMsg(errorMessage))
      return
    }
    setConfirmOpen(true)
    return false
  }

  async function saveDate() {
    const current = store.getState().userModule.user
    const numbers = numbersFromDraft(goalRef.current)
    if (!current?._id || !numbers) return
    const previous = current
    try {
      setIsLoading(true)
      const saved = await dayService.saveDayGoal(current._id, date, numbers)
      if (date === israelTodayKey()) {
        const sameDay = current.loggedToday?.date === date
        const loggedToday = {
          ...(sameDay ? current.loggedToday : { logs: [], calories: 0 }),
          _id: sameDay ? current.loggedToday?._id : saved?._id,
          date,
          dayGoal: numbers,
        }
        optimisticUpdateUser({ ...current, loggedToday })
        syncUserStreaks()
        await syncStepsWidget()
      }
      onClose()
      showSuccessMsg(successMessage)
    } catch {
      optimisticUpdateUser(previous)
      showErrorMsg(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  async function saveStanding() {
    const current = store.getState().userModule.user
    const numbers = numbersFromDraft(goalRef.current)
    if (!current?.currGoal || !numbers) return
    const previous = current
    try {
      setIsLoading(true)
      setConfirmOpen(false)
      const savedGoal = await goalService.save({
        ...current.currGoal,
        dailyCalories: numbers.calories,
        macros: {
          ...current.currGoal.macros,
          calories: numbers.calories,
          protein: numbers.protein,
          carbs: numbers.carbs,
          fat: numbers.fat,
          ...scaleExtraMacros(numbers),
        },
      })
      let nextUser: User = { ...current, currGoal: savedGoal }
      nextUser = await stampLoggedTodayGoalCalories(
        nextUser,
        savedGoal.dailyCalories,
      )
      optimisticUpdateUser(nextUser)
      await updateUser(nextUser)
      syncUserStreaks()
      onClose()
      showSuccessMsg(successMessage)
    } catch {
      optimisticUpdateUser(previous)
      showErrorMsg(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  // return <CircularProgress size={50} className={`loader ${favoriteColor}`} />

  return (
    <div className="day-goal-edit">
      <div className="day-goal-edit-container">
        <div className="date-label">
          <Typography variant="body1">
            {forDate ? labelForDate(date, lang) : t('changeGoal')}
          </Typography>
          <Typography variant="caption" className="date-scope">
            {t(forDate ? 'onlyThisDate' : 'fromToday')}
          </Typography>
        </div>
        {forDate && (
          <CustomDatePicker
            value={date}
            onChange={setDate}
            disablePast
            variant="flat"
          />
        )}
        <CustomIOSSwitch
          color={favoriteColor}
          checked={forDate}
          onChange={(_, checked) => setForDate(checked)}
          inputProps={{ 'aria-label': t('hintTitle') }}
        />
        <InfoHint title={t('hintTitle')} description={t('hint')} />
      </div>
      {open && !loading && shownGoal && (
        <CustomTabPanel
          value={field}
          options={tabOptions}
          className="slide-dialog-tab-panel"
        >
          <div key={seedKey} className="day-goal-editor">
            {field === 'calories' && (
              <CaloriesEdit
                goalToEdit={shownGoal}
                goalRef={goalRef}
                onCancel={onClose}
                onSave={requestSave}
              />
            )}
            {field === 'macros' && (
              <EditMacros
                goalToEdit={shownGoal}
                goalRef={goalRef}
                onCancel={onClose}
                onSave={requestSave}
              />
            )}
            {field === 'extraMacros' && (
              <EditExtraMacros
                macros={trackedMacros}
                goalToEdit={shownGoal}
                goalRef={goalRef}
                onCancel={onClose}
                onSave={requestSave}
              />
            )}
            {field === 'distribution' && (
              <MacrosDistributionEdit
                goalToEdit={shownGoal}
                goalRef={goalRef}
                onCancel={onClose}
                onSave={requestSave}
              />
            )}
          </div>
        </CustomTabPanel>
      )}
      {open && loading && (
        <CircularProgress size={50} className={`loader ${favoriteColor}`} />
      )}
      <CustomAlertDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={t('confirmTitle')}
        className="day-goal-confirm-dialog"
      >
        <div className="day-goal-confirm">
          <Typography variant="body2">{t('confirmBody')}</Typography>
          <SaveCancel
            onCancel={() => setConfirmOpen(false)}
            onSave={() => {
              saveStanding().catch(() => showErrorMsg(errorMessage))
            }}
            saveText={t('updateGoal')}
          />
        </div>
      </CustomAlertDialog>
    </div>
  )
}
