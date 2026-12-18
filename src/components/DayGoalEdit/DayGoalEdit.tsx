import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'

import { CustomAlertDialog } from '../../CustomMui/CustomAlertDialog/CustomAlertDialog'
import { CustomDatePicker } from '../../CustomMui/CustomDatePicker/CustomDatePicker'
import { CustomIOSSwitch } from '../../CustomMui/CustomIOSSwitch/CustomIOSSwitch'
import { InfoHint } from '../InfoHint/InfoHint'
import { SaveCancel } from '../SaveCancel/SaveCancel'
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

interface EditorSlot {
  goalToEdit: Goal
  goalRef: React.RefObject<Goal | Partial<Goal>>
  onSave: () => void
  onCancel: () => void
}

interface DayGoalEditProps {
  open: boolean
  onClose: () => void
  successMessage: string
  errorMessage: string
  renderEditor: (slot: EditorSlot) => React.ReactNode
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
  return { calories, protein, carbs, fat }
}

export function DayGoalEdit({
  open,
  onClose,
  successMessage,
  errorMessage,
  renderEditor,
}: DayGoalEditProps) {
  const { t } = useTranslation(dayGoalEditNs)
  const lang = useSelector((state: RootState) => state.systemModule.prefs.lang)
  const favoriteColor = useSelector(
    (state: RootState) => state.systemModule.prefs.favoriteColor,
  )

  const [forDate, setForDate] = useState(true)
  const [date, setDate] = useState(israelTodayKey)
  const [seedGoal, setSeedGoal] = useState<Goal | null>(null)
  const [seedKey, setSeedKey] = useState(0)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const goalRef = useRef<Goal | Partial<Goal>>({})
  const forDateRef = useRef(forDate)
  forDateRef.current = forDate

  useEffect(() => {
    if (!open) return
    setForDate(true)
    setDate(israelTodayKey())
    setConfirmOpen(false)
  }, [open])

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
        setSeedGoal(next)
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
        <Typography variant="body1" className="date-label">
          {forDate ? labelForDate(date, lang) : t('changeGoal')}
        </Typography>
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
      {open && !loading && seedGoal && (
        <div key={seedKey} className="day-goal-editor">
          {renderEditor({
            goalToEdit: seedGoal,
            goalRef,
            onSave: requestSave,
            onCancel: onClose,
          })}
        </div>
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
