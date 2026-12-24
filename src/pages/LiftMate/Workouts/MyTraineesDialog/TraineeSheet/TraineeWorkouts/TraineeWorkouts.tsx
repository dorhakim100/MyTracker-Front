import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { Add } from '@mui/icons-material'
import { CircularProgress, Typography } from '@mui/material'
import { RootState } from '../../../../../../store/store'
import { CustomButton } from '../../../../../../CustomMui/CustomButton/CustomButton'
import CustomSkeleton from '../../../../../../CustomMui/CustomSkeleton/CustomSkeleton'
import { DayController } from '../../../../../../components/DayController/DayController'
import { SlideDialog } from '../../../../../../components/SlideDialog/SlideDialog'
import { WorkoutSession } from '../../../../../../components/WorkoutSession/WorkoutSession'
import { WorkoutSearchDialog } from '../../../../../../components/WorkoutSearchDialog/WorkoutSearchDialog'
import { CustomIcon } from '../../../../../../CustomMui/CustomIcon/CustomIcon'
import workoutAnimation from '../../../../../../../public/gain-weight.json'
import Lottie from 'lottie-react'
import { EditWorkout } from '../../../../EditWorkout/EditWorkout'
import { WorkoutsList } from '../../../WorkoutsList'
import { workoutService } from '../../../../../../services/workout/workout.service'
import { statsService } from '../../../../../../services/stats/stats.service'
import { sessionService } from '../../../../../../services/session/session.service'
import { duplicateWorkout } from '../../../../../../store/actions/workout.action'
import {
  setActiveRoute,
  setSlideDirection,
} from '../../../../../../store/actions/system.actions'
import { setTraineeUser } from '../../../../../../store/actions/user.actions'
import {
  showErrorMsg,
  showSuccessMsg,
} from '../../../../../../services/event-bus.service'
import { getDateFromISO } from '../../../../../../services/util.service'
import { DAY_IN_MS } from '../../../../../../assets/config/times'
import { User } from '../../../../../../types/user/User'
import { Workout } from '../../../../../../types/workout/Workout'
import { SessionDay } from '../../../../../../types/workout/SessionDay'
import { traineeSheetNs } from '../locals'
import '../locals'
import SearchIcon from '@mui/icons-material/Search'
import QueryStatsIcon from '@mui/icons-material/QueryStats'

interface TraineeWorkoutsProps {
  trainee: User
  isViewOnly?: boolean
  onReady?: () => void
  onStatistics?: () => void
}

export function TraineeWorkouts({
  trainee,
  isViewOnly = false,
  onReady,
  onStatistics,
}: TraineeWorkoutsProps) {
  const { t } = useTranslation(traineeSheetNs)
  const { t: tApp } = useTranslation()
  const user = useSelector((state: RootState) => state.userModule.user)
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [selectedDay, setSelectedDay] = useState(new Date())
  const [sessionDay, setSessionDay] = useState<SessionDay | null>(null)
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(
    null,
  )
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [emptyLoading, setEmptyLoading] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSessionLoaded, setIsSessionLoaded] = useState(false)

  const selectedDate = getDateFromISO(selectedDay.toISOString())
  const isToday = selectedDate === getDateFromISO(new Date().toISOString())
  const activeWorkouts = useMemo(
    () => workouts.filter((workout) => workout.isActive),
    [workouts],
  )

  useEffect(() => {
    loadWorkouts()
  }, [trainee._id])

  useEffect(() => {
    loadSession()
  }, [trainee._id, selectedDate])

  useEffect(() => {
    if (!isLoading && isSessionLoaded) onReady?.()
  }, [isLoading, isSessionLoaded, onReady])

  async function loadWorkouts() {
    setIsLoading(true)
    try {
      const rows = await workoutService.query({ forUserId: trainee._id })
      setWorkouts(Array.isArray(rows) ? rows : [])
    } catch {
      showErrorMsg(tApp('messages.error.getWorkouts'))
    } finally {
      setIsLoading(false)
    }
  }

  async function loadSession() {
    try {
      const day = await sessionService.query({
        userId: trainee._id,
        date: selectedDate,
      })
      setSessionDay(day || null)
    } catch {
      showErrorMsg(tApp('messages.error.getSessionDay'))
    } finally {
      setIsSessionLoaded(true)
    }
  }

  async function restoreTrainerWorkouts() {
    if (!user?._id) return
    try {
      await workoutService.query({ forUserId: user._id })
    } catch {
      return
    }
  }

  async function onChanged() {
    await loadWorkouts()
    await restoreTrainerWorkouts()
  }

  async function onDuplicate(workout: Workout) {
    try {
      await duplicateWorkout(
        workout,
        trainee._id,
        tApp('workout.copyName', { name: workout.name }),
      )
      await onChanged()
      showSuccessMsg(tApp('messages.success.duplicateWorkout'))
    } catch {
      showErrorMsg(tApp('messages.error.duplicateWorkout'))
    }
  }

  async function afterPlay(session: SessionDay) {
    if (isToday) {
      setTraineeUser(trainee)
      setSlideDirection(-1)
      setActiveRoute('/')
      return
    }
    setSessionDay(session)
  }

  async function onStartWorkout(workout: Workout) {
    if (!workout._id) return
    try {
      setSelectedWorkoutId(workout._id)
      let day = sessionDay
      if (!day?._id) {
        day = await sessionService.save({
          date: selectedDate,
          userId: trainee._id,
        } as SessionDay & { userId: string })
      }
      if (!day?._id) return
      const played = await sessionService.playWorkout(
        { ...day, workoutId: workout._id },
        trainee._id,
      )
      await afterPlay(played)
    } catch {
      showErrorMsg(tApp('messages.error.startWorkout'))
    } finally {
      setSelectedWorkoutId(null)
    }
  }

  async function onPlayEmpty() {
    try {
      setEmptyLoading(true)
      const session = await sessionService.playEmptyWorkout(
        trainee._id,
        selectedDate,
      )
      await afterPlay(session)
    } catch {
      showErrorMsg(tApp('messages.error.playEmptyWorkout'))
    } finally {
      setEmptyLoading(false)
    }
  }

  function onDayChange(diff: number) {
    setSelectedDay(new Date(selectedDay.getTime() + diff * DAY_IN_MS))
  }

  async function loadSessionMarks(month: string) {
    const result = await statsService.getSessionDates(trainee._id, month)
    return result.dates || []
  }

  return (
    <div className="trainee-workouts">
      <div className="trainee-workouts-header">
        <Typography variant="h5" className="bold-header">
          {t('routines')}
        </Typography>
        {!isViewOnly && (
          <CustomButton
            text={t('newRoutine')}
            icon={<Add />}
            onClick={() => setIsEditOpen(true)}
          />
        )}
      </div>

      {onStatistics && (
        <div className="trainee-workouts-statistics">
          <CustomButton
            text={tApp("workout.statistics")}
            onClick={onStatistics}
            icon={<QueryStatsIcon />}
            variant="thin"
          />
        </div>
      )}

      {isLoading ? (
        <div className="workouts-list-container skeleton">
          {Array.from({
            length: trainee.activeWorkoutsCount ?? 2,
          }).map((_, index) => (
            <CustomSkeleton
              key={`trainee-workout-skeleton-${index}`}
              height="140px"
              width="100%"
              variant="rounded"
              isDarkMode={prefs.isDarkMode}
            />
          ))}
        </div>
      ) : (
        activeWorkouts.length > 0 && (
          <WorkoutsList
            workouts={activeWorkouts}
            onStartWorkout={onStartWorkout}
            selectedWorkoutId={selectedWorkoutId}
            isRenderStartButtons={!isViewOnly && !sessionDay?.workoutId}
            onReorderWorkouts={() => undefined}
            onDuplicateWorkout={onDuplicate}
            forUserId={trainee._id}
            skipStoreReload={true}
            onChanged={onChanged}
            isReadOnly={isViewOnly}
          />
        )
      )}

      <CustomButton
        text={t('pastRoutines')}
        fullWidth={true}
        onClick={() => setIsSearchOpen(true)}
        icon={<SearchIcon />}
      />

      <div className="trainee-workouts-date-header">
        <Typography variant="h6" className="bold-header">
          {tApp('workout.workoutByDate')}
        </Typography>
        {!isViewOnly && !sessionDay?.instructions && (
          <CustomButton
            text={tApp('workout.startEmptyWorkout')}
            onClick={onPlayEmpty}
            icon={
              emptyLoading ? (
                <CircularProgress size={20} color="inherit" />
              ) : (
                <Add />
              )
            }
          />
        )}
      </div>
      <DayController
        selectedDay={selectedDay}
        selectedDayDate={selectedDate}
        isToday={isToday}
        onDayChange={onDayChange}
        onDateChange={(date) => setSelectedDay(new Date(date))}
        datePickerVariant="flat"
        marksKey={trainee._id}
        loadMarks={loadSessionMarks}
      />
      {!sessionDay?.instructions && (
        <div
          className={`no-session-panel subtle-bg ${
            prefs.isDarkMode ? 'dark-mode' : ''
          }`}
          role="status"
        >
          <CustomIcon name="workout" size="xl" variant="medium" />
          <Typography variant="h6" className="bold-header">
            {tApp('workout.noWorkoutSessionThisDay')}
          </Typography>
          <Typography variant="body2" className="no-session-hint">
            {tApp('workout.noWorkoutSessionThisDayHint')}
          </Typography>
          <div className="animation-container">
            <Lottie animationData={workoutAnimation} loop={true} />
          </div>
        </div>
      )}
      {sessionDay?.instructions && (
        <WorkoutSession
          sessionDay={sessionDay}
          updateSessionDay={loadSession}
          hideActions={true}
        />
      )}

      <SlideDialog
        open={isEditOpen}
        onClose={() => {
          setIsEditOpen(false)
          onChanged()
        }}
        type="full"
        title={tApp('workout.createWorkout')}
        component={
          <EditWorkout
            forUserId={trainee._id}
            skipStoreReload={true}
            closeDialog={() => {
              setIsEditOpen(false)
              onChanged()
            }}
          />
        }
      />

      <WorkoutSearchDialog
        open={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        forUserId={trainee._id}
        trainerId={user?._id}
        copyToUserId={trainee._id}
        isTraineeScope={true}
        defaultPastOnly={true}
        allowCopy={!isViewOnly}
        onCopied={onChanged}
      />
    </div>
  )
}
