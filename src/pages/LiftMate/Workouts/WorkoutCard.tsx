import { useMemo, useCallback, useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Card,
  Chip,
  CircularProgress,
  DialogActions,
  Divider,
  Typography,
} from '@mui/material'

import { Workout } from '../../../types/workout/Workout'
import { useSelector } from 'react-redux'
import { RootState } from '../../../store/store'

import { CustomButton } from '../../../CustomMui/CustomButton/CustomButton'
import { capitalizeFirstLetter } from '../../../services/util.service'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'

import { CustomOptionsMenu } from '../../../CustomMui/CustomOptionsMenu/CustomOptionsMenu'
import { DropdownOption } from '../../../types/DropdownOption'
import { PlayArrow } from '@mui/icons-material'
import ViewWeekIcon from '@mui/icons-material/ViewWeek'
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter'
import Edit from '@mui/icons-material/Edit'
import Delete from '@mui/icons-material/Delete'
import IndeterminateCheckBoxIcon from '@mui/icons-material/IndeterminateCheckBox'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import {
  removeWorkout,
  toggleActivateWorkout,
} from '../../../store/actions/workout.action'
import { workoutService } from '../../../services/workout/workout.service'
import {
  showErrorMsg,
  showSuccessMsg,
} from '../../../services/event-bus.service'
import { CustomAlertDialog } from '../../../CustomMui/CustomAlertDialog/CustomAlertDialog'
import { SlideDialog } from '../../../components/SlideDialog/SlideDialog'
import { WorkoutDetails } from '../../../components/WorkoutDetails/WorkoutDetails'
import { RoutineDetails } from '../../../components/RoutineDetails/RoutineDetails'
import { EditWorkout } from '../EditWorkout/EditWorkout'
import { Badge } from '@mui/material'

import DoneAllIcon from '@mui/icons-material/DoneAll'
import { getWorkoutMuscles } from '../../../services/exersice-search/exersice-search'
import { BodyPartBadges } from '../../../components/BodyPartBadge/BodyPartBadge'
import EditIcon from '@mui/icons-material/Edit'
import { capacitorService } from '../../../services/capacitor.service'
import { MarqueeText } from '../../../components/MarqueeText/MarqueeText'
import { ChatUnreadBadge } from '../../../CustomMui/ChatUnreadBadge/ChatUnreadBadge'
import { useUnreadSummary } from '../../../hooks/useUnreadSummary'
import { useChatRole } from '../../../hooks/useChatRole'
import { FillProgress } from '../../../CustomMui/FillProgress/FillProgress'
import { workoutSearchNs } from '../../../components/WorkoutSearchDialog/locals'
import '../../../components/WorkoutSearchDialog/locals'
interface WorkoutCardProps {
  workout: Workout
  className?: string
  onStartWorkout: (workout: Workout) => void
  selectedWorkoutId: string | null
  isRenderStartButtons: boolean
  onReorderWorkouts: (workouts: Workout[]) => void
  workouts: Workout[]
  onDuplicateWorkout: (workout: Workout) => Promise<void>
  forUserId?: string
  skipStoreReload?: boolean
  onChanged?: () => void
  isSearchLayout?: boolean
  isReadOnly?: boolean
  onCopy?: (workout: Workout) => void
  onOpen?: (workout: Workout) => void
  displayProgress?: boolean
}

export function WorkoutCard({
  workout,
  className,
  onStartWorkout,
  selectedWorkoutId,
  isRenderStartButtons = true,
  onReorderWorkouts,
  workouts,
  onDuplicateWorkout,
  forUserId,
  skipStoreReload = false,
  onChanged,
  isSearchLayout = false,
  isReadOnly = false,
  onCopy,
  onOpen,
  displayProgress = true,
}: WorkoutCardProps) {
  const { t } = useTranslation()
  const { t: tSearch } = useTranslation(workoutSearchNs)
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs,
  )

  const isLoading = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isLoading,
  )

  const isDashboard = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isDashboard,
  )
  const [isDeleteOpen, setIsDeleteOpen] = useState<boolean>(false)
  const chatRole = useChatRole(false, forUserId || workout.forUserId)
  const { getWorkoutCount } = useUnreadSummary(chatRole)

  const [slideOptions, setSlideOptions] = useState<{
    open: boolean
    type: 'routine' | 'details' | 'edit' | null
  }>({ open: false, type: null })

  const onOpenRoutine = useCallback(async () => {
    capacitorService.vibrate('Light')
    if (onOpen) {
      onOpen(workout)
      return
    }
    setSlideOptions({ open: true, type: 'routine' })
  }, [onOpen, workout])

  const onViewDetails = useCallback(async () => {
    capacitorService.vibrate('Light')
    setSlideOptions({ open: true, type: 'details' })
  }, [])

  const onEdit = useCallback(async () => {
    capacitorService.vibrate('Light')
    setSlideOptions({ open: true, type: 'edit' })
  }, [])

  const onCloseSlide = useCallback(() => {
    setSlideOptions({ open: false, type: null })
  }, [])

  const onCloseEdit = useCallback(() => {
    onCloseSlide()
    onChanged?.()
  }, [onCloseSlide, onChanged])

  const onDelete = useCallback(async () => {
    try {
      if (!workout._id) return showErrorMsg(t('messages.error.deleteWorkout'))
      capacitorService.vibrate('Light')
      if (skipStoreReload) {
        await workoutService.remove(workout._id)
        onChanged?.()
      } else {
        await removeWorkout(workout._id)
      }
      showSuccessMsg(t('messages.success.deleteWorkout'))
      setIsDeleteOpen(false)
    } catch {
      showErrorMsg(t('messages.error.deleteWorkout'))
    }
  }, [workout._id, t])

  const onDuplicate = useCallback(async () => {
    capacitorService.vibrate('Light')
    await onDuplicateWorkout(workout)
  }, [onDuplicateWorkout, workout])

  const options: DropdownOption[] = useMemo(
    () => [
      {
        title: t('workout.workoutDetails'),
        icon: <FitnessCenterIcon />,
        onClick: onViewDetails,
      },
      {
        title: t('workout.routineDetails'),
        icon: <ViewWeekIcon />,
        onClick: onOpenRoutine,
      },
      {
        title: t('workout.editRoutine'),
        icon: <Edit />,
        onClick: onEdit,
      },
      {
        title: t('workout.duplicateWorkout'),
        icon: <ContentCopyIcon />,
        onClick: onDuplicate,
      },
      {
        title: t('workout.deactivate'),
        icon: <IndeterminateCheckBoxIcon />,
        onClick: async () => {
          capacitorService.vibrate('Light')
          if (skipStoreReload) {
            workoutService
              .save({ ...workout, isActive: !workout.isActive })
              .then(() => onChanged?.())
              .catch(() => showErrorMsg(t('messages.error.saveWorkout')))
          } else {
            toggleActivateWorkout(workout)
            const newWorkouts = workouts.filter(
              (w: Workout) => w._id !== workout._id,
            )
            onReorderWorkouts(newWorkouts)
          }
        },
      },
      {
        title: t('common.delete'),
        icon: <Delete />,
        onClick: async () => {
          capacitorService.vibrate('Light')
          setIsDeleteOpen(true)
        },
      },
    ],
    [
      onOpenRoutine,
      onViewDetails,
      onEdit,
      onDuplicate,
      workout,
      workouts,
      onReorderWorkouts,
      t,
    ],
  )

  const getSlideTitle = () => {
    if (slideOptions.type === 'routine') {
      return workout.name
    }
    if (slideOptions.type === 'details') {
      return t('workout.workoutDetails')
    }
    if (slideOptions.type === 'edit') {
      return t('common.editOption', { option: workout.name })
    }
    return null
  }

  const getSlideComponent = () => {
    if (slideOptions.type === 'routine') {
      return (
        <RoutineDetails
          workout={workout}
          forUserId={forUserId || workout.forUserId}
          skipStoreReload={skipStoreReload}
          onChanged={onChanged}
        />
      )
    }
    if (slideOptions.type === 'details') {
      return <WorkoutDetails workout={workout} />
    }
    if (slideOptions.type === 'edit') {
      return (
        <EditWorkout
          selectedWorkout={workout}
          forUserId={forUserId || workout.forUserId}
          skipStoreReload={skipStoreReload}
          closeDialog={onCloseEdit}
        />
      )
    }
    return null
  }

  function renderAvailableWorkoutButton() {
    if (!isDashboard)
      return (
        <CustomButton
          text={t('workout.startRoutine')}
          fullWidth={true}
          onClick={(ev) => {
            ev.stopPropagation()
            onStartWorkout(workout)
          }}
          className='start-workout-button'
          icon={
            isLoading && selectedWorkoutId === workout._id ? (
              <CircularProgress size={20} color='inherit' />
            ) : (
              <PlayArrow />
            )
          }
        />
      )
  }

  const timesPerWeek = workout.timesPerWeek || 1
  const doneTimes = workout.doneTimes ?? 0
  const weekFill = !workout.isNewInstructions
    ? 100
    : (doneTimes / timesPerWeek) * 100
  const weekComplete = !workout.isNewInstructions
  const wasWeekComplete = useRef(weekComplete)
  const [weekPop, setWeekPop] = useState(false)

  useEffect(() => {
    if (!wasWeekComplete.current && weekComplete) setWeekPop(true)
    wasWeekComplete.current = weekComplete
  }, [weekComplete])

  const renderTimes = () => {
    if (workout.isNewInstructions && workout.doneTimes === 0) {
      return (
        <Badge
          badgeContent={t('common.new')}
          className={`${prefs.favoriteColor} new-workout-badge`}
        >
          <span>
            {workout.doneTimes} / {workout.timesPerWeek}
          </span>
        </Badge>
      )
    }

    if (!workout.isNewInstructions)
      return (
        <DoneAllIcon
          className={`week-done ${weekPop ? 'week-complete-pop' : ''}`}
        />
      )

    return (
      <span>
        {workout.doneTimes} / {workout.timesPerWeek}
      </span>
    )
  }

  return (
    <>
      <FillProgress
        value={weekFill}
        className='workout-card-fill'
        display={displayProgress}
      >
        <Card
          className={`workout-card-container pointer ${className} ${
            prefs.isDarkMode ? 'dark-mode' : ''
          }`}
          onClick={onOpenRoutine}
        >
          <div
            className={`header-container ${
              isSearchLayout ? 'search-layout' : ''
            }`}
          >
            <div className='workout-title'>
              {!isSearchLayout && (
                <MarqueeText variant='h6' className='workout-name'>
                  {workout.name}
                </MarqueeText>
              )}
              {!isSearchLayout && workout.weekNumber != null && (
                <span className='workout-week'>
                  {t('workout.week')} {workout.weekNumber}
                </span>
              )}
              {isSearchLayout && workout.owner?.details.fullname && (
                <span className='workout-owner'>
                  {tSearch('user')}: {workout.owner.details.fullname}
                </span>
              )}
            </div>
            {!isSearchLayout && (
              <span className='workout-unread'>
                <ChatUnreadBadge
                  count={getWorkoutCount(workout._id)}
                  variant='inline'
                  className={prefs.favoriteColor}
                />
              </span>
            )}
            {!isSearchLayout && (
              <span className='workout-times'>{renderTimes()}</span>
            )}
            {isSearchLayout && onCopy && (
              <CustomButton
                isIcon={true}
                icon={<ContentCopyIcon />}
                variant='flat'
                onClick={(event) => {
                  event.stopPropagation()
                  onCopy(workout)
                }}
              />
            )}
            {!isSearchLayout && !isReadOnly && (
              <CustomOptionsMenu
                options={options}
                triggerElement={
                  <CustomButton
                    isIcon={true}
                    icon={<MoreHorizIcon />}
                    variant='flat'
                  />
                }
              />
            )}
          </div>
          <BodyPartBadges
            bodyParts={getWorkoutMuscles(workout)}
            className='muscle-groups-list'
            size='m'
          />
          <Divider
            className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`}
          />
          <MarqueeText variant='body2' className='exercises-list opacity-70'>
            {workout.exercises
              .map((exercise) => capitalizeFirstLetter(exercise.name))
              .join(', ')}
          </MarqueeText>
          {isSearchLayout && (workout.isMine || !workout.isActive) && (
            <div className='workout-search-badges'>
              {workout.isMine && (
                <Chip
                  size='small'
                  className={`workout-search-chip ${prefs.favoriteColor}`}
                  label={tSearch('myWorkout')}
                />
              )}
              {workout.isMine && !workout.isActive && (
                <Chip
                  size='small'
                  className='workout-search-chip inactive'
                  label={tSearch('inactive')}
                />
              )}
            </div>
          )}

          {workout.isNewInstructions &&
            isRenderStartButtons &&
            !isSearchLayout &&
            !isReadOnly && (
              <>
                <Divider
                  className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`}
                />
                {renderAvailableWorkoutButton()}
              </>
            )}
          {isDashboard && !isSearchLayout && !isReadOnly && (
            <div className='dashboard-actions-container'>
              <CustomButton
                text={t('workout.editRoutine')}
                fullWidth={true}
                onClick={(ev) => {
                  ev.stopPropagation()
                  onEdit()
                }}
                className='start-workout-button'
                icon={<EditIcon />}
              />
            </div>
          )}
        </Card>
      </FillProgress>
      <CustomAlertDialog
        open={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title={t('workout.deleteWorkout')}
      >
        <div className='modal-delete-workout-container'>
          <Typography variant='body1'>
            {t('workout.deleteWorkoutConfirm')}
          </Typography>
          <DialogActions>
            <CustomButton
              text={t('common.cancel')}
              fullWidth={true}
              onClick={() => setIsDeleteOpen(false)}
            />
            <CustomButton
              text={t('common.delete')}
              fullWidth={true}
              onClick={onDelete}
              className={`${prefs.favoriteColor} delete-account-button`}
            />
          </DialogActions>
        </div>
      </CustomAlertDialog>
      <SlideDialog
        open={slideOptions.open}
        onClose={onCloseSlide}
        title={getSlideTitle() || ''}
        component={getSlideComponent() || <></>}
        type='full'
      />
    </>
  )
}
