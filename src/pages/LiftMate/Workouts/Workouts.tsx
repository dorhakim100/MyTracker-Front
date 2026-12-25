import { useState, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import {
  handleSessionDayChange,
  loadWorkouts,
  loadPastWorkouts,
  removeWorkout,
  toggleActivateWorkout,
  duplicateWorkout,
  setSelectedSessionDay,
  playWorkout,
  setTodaySessionDay,
  playEmptyWorkout,
} from '../../../store/actions/workout.action'

import { SlideDialog } from '../../../components/SlideDialog/SlideDialog'
import { CustomButton } from '../../../CustomMui/CustomButton/CustomButton'
import { EditWorkout } from '../EditWorkout/EditWorkout'
import { CustomList } from '../../../CustomMui/CustomList/CustomList'

import { RootState } from '../../../store/store'

import { Workout } from '../../../types/workout/Workout'
import {
  capitalizeFirstLetter,
  getDateFromISO,
  muscleChartId,
  muscleColor,
} from '../../../services/util.service'
import { DeleteAction } from '../../../components/DeleteAction/DeleteAction'
import {
  showErrorMsg,
  showSuccessMsg,
} from '../../../services/event-bus.service'
import { Avatar, CircularProgress, Divider, Typography } from '@mui/material'
import { Add, Delete, Edit } from '@mui/icons-material'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import { workoutService } from '../../../services/workout/workout.service'
import { statsService } from '../../../services/stats/stats.service'
import { DAY_IN_MS } from '../../../assets/config/times'
import { WorkoutsList } from './WorkoutsList'
import { ExercisesExplorer } from './ExercisesExplorer/ExercisesExplorer'
import { CustomOptionsMenu } from '../../../CustomMui/CustomOptionsMenu/CustomOptionsMenu'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'
import { DropdownOption } from '../../../types/DropdownOption'
import CheckBoxIcon from '@mui/icons-material/CheckBox'
import { DayController } from '../../../components/DayController/DayController'
import { SlideAnimation } from '../../../components/SlideAnimation/SlideAnimation'
import { WorkoutSession } from '../../../components/WorkoutSession/WorkoutSession'
import {
  setIsLoading,
  setActiveRoute,
  setSlideDirection,
} from '../../../store/actions/system.actions'
import CustomSkeleton from '../../../CustomMui/CustomSkeleton/CustomSkeleton'
import { CustomSelect } from '../../../CustomMui/CustomSelect/CustomSelect'
import { SkeletonList } from '../../../components/SkeletonList/SkeletonList'
import { useUnreadSummary } from '../../../hooks/useUnreadSummary'
import { useDirectUnread } from '../../../hooks/useDirectUnread'
import { useDirectInbox } from '../../../hooks/useDirectInbox'
import { CustomIcon } from '../../../CustomMui/CustomIcon/CustomIcon'
import { MyTraineesDialog } from './MyTraineesDialog/MyTraineesDialog'
import { WorkoutSearchDialog } from '../../../components/WorkoutSearchDialog/WorkoutSearchDialog'
import { TraineeSheet } from './MyTraineesDialog/TraineeSheet/TraineeSheet'
import { TrainerPerson } from '../../../types/trainerRequest/TrainerRequest'
import { usePwaDetect } from '../../../hooks/usePwaDetect'
import workoutAnimation from '../../../../public/gain-weight.json'
import Lottie from 'lottie-react'
import { TrainerRequest } from '../../../types/trainerRequest/TrainerRequest'
import { TrainerRequestCard } from '../../../components/TrainerRequestCard/TrainerRequestCard'
import { userService } from '../../../services/user/user.service'
import {
  refetchPendingRequestNotice,
  subscribePendingRequests,
} from '../../../services/trainerRequest/pending-request.store'
import {
  APPROVED_STATUS,
  REJECTED_STATUS,
  STORED_REJECTED_STATUS,
} from '../../../assets/config/request-statuses'
import { indexedDbService } from '../../../services/indexeddb.service'
import { ACTIVE_WORKOUTS_ORDER_STORE_NAME } from '../../../constants/store.constants'
import { PullToRefreshWrapper } from '../../../components/PullToRefreshWrapper/PullToRefreshWrapper'
import {
  DEFAULT_PAST_ROUTINES_RANGE,
  PAST_ROUTINES_RANGES,
  PAST_ROUTINES_RANGE_VALUES,
  PastRoutinesRange,
} from '../../../types/workoutFilter/WorkoutFilter'
import { RoutineDetails } from '../../../components/RoutineDetails/RoutineDetails'
import { WorkoutDetails } from '../../../components/WorkoutDetails/WorkoutDetails'
import ExploreIcon from '@mui/icons-material/Explore'
import QueryStatsIcon from '@mui/icons-material/QueryStats'
import ManageSearchIcon from '@mui/icons-material/ManageSearch'
import { Statistics } from './Statistics/Statistics'
import { statisticsNs } from './Statistics/locals'
import { ScrollHint } from '../../../components/ScrollHint/ScrollHint'
const EDIT = 'edit'
const DETAILS = 'details'
const ROUTINES = 'routines'
const EXERCISES = 'exercises'
const STATISTICS = 'statistics'

function routineChartId(workout: Workout) {
  const names = [
    ...workout.muscleGroups,
    ...workout.exercises.flatMap((exercise) => exercise.muscleGroups || []),
  ]

  for (const name of names) {
    const id = muscleChartId(name)
    if (id) return id
  }

  return null
}

type dialogType =
  | typeof EDIT
  | typeof DETAILS
  | typeof ROUTINES
  | typeof EXERCISES
  | typeof STATISTICS

interface dialogOptions {
  open: boolean
  type: dialogType | null
}

export function Workouts() {
  const { t } = useTranslation()
  const { t: tStatistics } = useTranslation(statisticsNs)
  const user = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.user,
  )

  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs,
  )

  const traineeUser = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.traineeUser,
  )

  const timer = useSelector((state: RootState) => state.workoutModule.timer)

  const workouts = useSelector(
    (stateSelector: RootState) => stateSelector.workoutModule.workouts,
  )

  const sessionDay = useSelector(
    (state: RootState) => state.workoutModule.sessionDay,
  )

  const isDashboard = useSelector(
    (state: RootState) => state.systemModule.isDashboard,
  )

  const [selectedDay, setSelectedDay] = useState(new Date())
  const [selectedDayDate] = useState(new Date().toISOString())

  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(
    null,
  )

  const [sessionFilter, setSessionFilter] = useState({
    userId: traineeUser?._id || user?._id || '',
    date: selectedDayDate,
  })

  const [dialogOptions, setDialogOptions] = useState<dialogOptions>({
    open: false,
    type: null,
  })
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null)
  const [emptyWorkoutLoading, setEmptyWorkoutLoading] = useState(false)
  const [direction, setDirection] = useState(1)
  const [isPageLoading, setIsPageLoading] = useState(false)
  const [selectedPastRange, setSelectedPastRange] = useState<PastRoutinesRange>(
    DEFAULT_PAST_ROUTINES_RANGE,
  )

  const [requests, setRequests] = useState<TrainerRequest[]>([])
  const [isTraineesOpen, setIsTraineesOpen] = useState(false)
  const [isWorkoutSearchOpen, setIsWorkoutSearchOpen] = useState(false)
  const [trainerPerson, setTrainerPerson] = useState<TrainerPerson | null>(null)
  const { platform } = usePwaDetect()
  const isMobile = platform !== 'desktop'
  const { total: traineesUnreadTotal } = useUnreadSummary('trainer')
  const { getUserCount } = useDirectUnread()
  const inboxRows = useDirectInbox()
  const relatedDirectUnread = inboxRows.reduce(
    (sum, row) => sum + (row.related ? row.unreadCount : 0),
    0,
  )

  const [areWorkoutsLoading, setAreWorkoutsLoading] = useState(false)
  const [arePastWorkoutsLoading, setArePastWorkoutsLoading] = useState(false)
  const hasLoadedWorkoutsRef = useRef(false)
  const isToday = useMemo(() => {
    const isToday =
      getDateFromISO(sessionFilter?.date) ===
      getDateFromISO(new Date().toISOString())

    return isToday
  }, [sessionDay?.date, sessionFilter])

  const activeWorkouts = useMemo(() => {
    return workouts.filter((workout) => workout.isActive)
  }, [workouts])

  const inactiveWorkouts = useMemo(() => {
    return workouts.filter((workout) => !workout.isActive)
  }, [workouts])

  const [reorderedWorkouts, setReorderedWorkouts] =
    useState<Workout[]>(activeWorkouts)
  useEffect(() => {
    if (isToday && sessionDay) {
      setTodaySessionDay(sessionDay)
    }
  }, [sessionDay])

  const [selectedWorkoutForOptions, setSelectedWorkoutForOptions] =
    useState<Workout | null>(null)

  const pastWorkoutOptions: DropdownOption[] = [
    {
      title: t('common.activate'),
      icon: <CheckBoxIcon />,
      onClick: () => {
        if (selectedWorkoutForOptions) {
          toggleActivateWorkout(selectedWorkoutForOptions)
          onReorderWorkouts([...reorderedWorkouts, selectedWorkoutForOptions])
        }
      },
    },
    {
      title: t('common.edit'),
      icon: <Edit />,
      onClick: () => {
        if (selectedWorkoutForOptions) {
          onOpenEdit(selectedWorkoutForOptions)
        }
      },
    },
    {
      title: t('workout.duplicateWorkout'),
      icon: <ContentCopyIcon />,
      onClick: () => {
        if (selectedWorkoutForOptions) {
          onDuplicateWorkout(selectedWorkoutForOptions)
        }
      },
    },
    {
      title: t('common.delete'),
      icon: <Delete />,
      onClick: () => {
        if (selectedWorkoutForOptions) {
          onDeleteWorkout(selectedWorkoutForOptions, false)
        }
      },
    },
  ]

  useEffect(() => {
    hasLoadedWorkoutsRef.current = false
  }, [user?._id, traineeUser?._id])

  useEffect(() => {
    if (!user) return
    const forUserId = traineeUser?._id || user._id
    if (!forUserId) return

    const isPastOnly = hasLoadedWorkoutsRef.current
    const handleLoadWorkouts = async () => {
      if (isPastOnly) {
        setArePastWorkoutsLoading(true)
      } else {
        setAreWorkoutsLoading(true)
      }
      try {
        const filter = workoutService.getPastRoutinesFilter(
          forUserId,
          selectedPastRange,
        )
        if (isPastOnly) {
          await loadPastWorkouts(filter)
        } else {
          await loadWorkouts(filter)
        }
      } catch {
        showErrorMsg(t('messages.error.getWorkouts'))
      } finally {
        hasLoadedWorkoutsRef.current = true
        setAreWorkoutsLoading(false)
        setArePastWorkoutsLoading(false)
      }
    }
    handleLoadWorkouts()
  }, [user?._id, traineeUser?._id, selectedPastRange])

  useEffect(() => {
    updateSessionDay()
  }, [user, traineeUser, sessionFilter])

  useEffect(() => {
    orderActiveWorkouts()
  }, [activeWorkouts])

  useEffect(() => {
    getUsersRequests()
  }, [user])

  useEffect(() => {
    return subscribePendingRequests(() => {
      getUsersRequests(false)
    })
  }, [user])

  async function getUsersRequests(showLoader = true) {
    try {
      if (!user?._id) return
      if (showLoader) setIsLoading(true)
      const requests = await userService.getRequests(undefined, user._id)
      setRequests(requests)
    } catch (err) {
      console.log(err)
    } finally {
      if (showLoader) setIsLoading(false)
    }
  }

  async function onUpdateRequest(
    request: TrainerRequest,
    status: typeof APPROVED_STATUS | typeof REJECTED_STATUS,
  ) {
    if (!request?._id) return
    try {
      setIsLoading(true)
      await userService.updateRequest(request._id, status)
      if (status === APPROVED_STATUS) {
        setRequests((current) =>
          current.map((item) =>
            item._id === request._id
              ? { ...item, status: APPROVED_STATUS }
              : item,
          ),
        )
      } else {
        setRequests((current) =>
          current.filter((item) => item._id !== request._id),
        )
      }
      showSuccessMsg(t('messages.success.updateRequest'))
      await refetchPendingRequestNotice()
    } catch {
      showErrorMsg(t('messages.error.updateRequest'))
    } finally {
      setIsLoading(false)
    }
  }

  async function onRemoveTrainer(request: TrainerRequest) {
    if (!request?._id) return
    try {
      setIsLoading(true)
      await userService.updateTrainerRequest(request._id, 'end')
      setRequests((current) =>
        current.filter((item) => item._id !== request._id),
      )
    } catch {
      showErrorMsg(t('messages.error.updateRequest'))
    } finally {
      setIsLoading(false)
    }
  }

  function onOpenEdit(workout: Workout) {
    setDialogOptions({ open: true, type: EDIT })
    setSelectedWorkout(workout)
  }

  function onOpenDetails(workout: Workout) {
    setSelectedWorkout(workout)
    setDialogOptions({ open: true, type: DETAILS })
  }

  function closeEdit() {
    setDialogOptions({ open: false, type: null })
    setSelectedWorkout(null)
  }

  const onDayChange = (diff: number) => {
    const newDate = new Date(selectedDay.getTime() + diff * DAY_IN_MS)

    setDirection(diff)
    setSelectedDay(newDate)
    setSessionFilter({
      userId: traineeUser?._id || user?._id || '',
      date: getDateFromISO(newDate?.toISOString()),
    })
  }

  const onDateChange = (date: string) => {
    setSelectedDay(new Date(date))
    setSessionFilter({
      userId: traineeUser?._id || user?._id || '',
      date: date,
    })
  }

  const sessionMarksUserId = traineeUser?._id || user?._id || ''

  async function loadSessionMarks(month: string) {
    if (!sessionMarksUserId) return []
    const result = await statsService.getSessionDates(sessionMarksUserId, month)
    return result.dates || []
  }

  async function updateSessionDay() {
    try {
      if (!user) return

      const day = await handleSessionDayChange(
        sessionFilter.date,
        traineeUser || user,
      )
      setSelectedSessionDay(day)
    } catch {
      showErrorMsg(t('messages.error.getSessionDay'))
    } finally {
      setIsPageLoading(false)
    }
  }

  async function onDeleteWorkout(
    workout: Workout,
    isSwipeable: boolean = true,
  ) {
    try {
      if (!workout._id) return showErrorMsg(t('messages.error.deleteWorkout'))

      if (!isSwipeable) {
        await removeWorkout(workout._id)
        setSelectedWorkoutForOptions(null)
      } else {
        await workoutService.remove(workout._id)
      }

      showSuccessMsg(t('messages.success.deleteWorkout'))
    } catch (err) {
      console.error(err)
      showErrorMsg(t('messages.error.deleteWorkout'))
    }
  }

  async function onDuplicateWorkout(workout: Workout) {
    try {
      const forUserId = traineeUser?._id || user?._id || workout.forUserId || ''
      if (!forUserId) return showErrorMsg(t('messages.error.duplicateWorkout'))

      const duplicated = await duplicateWorkout(
        workout,
        forUserId,
        t('workout.copyName', { name: workout.name }),
      )

      setSelectedWorkoutForOptions(null)

      if (!duplicated?._id) {
        showErrorMsg(t('messages.error.duplicateWorkout'))
        return
      }

      if (workout.isActive) {
        await onReorderWorkouts([...reorderedWorkouts, duplicated])
      }

      showSuccessMsg(t('messages.success.duplicateWorkout'))
    } catch {
      showErrorMsg(t('messages.error.duplicateWorkout'))
    }
  }

  const onStartWorkout = async (workout: Workout) => {
    if (!workout._id || !sessionDay) return
    try {
      setIsLoading(true)

      if (!sessionDay._id) return
      setSelectedWorkoutId(workout._id)

      await playWorkout(
        {
          ...sessionDay,
          workoutId: workout._id,
        },
        traineeUser?._id || user?._id || '',
      )

      if (isToday) {
        setSlideDirection(-1)

        setActiveRoute('/')
      }

      // await saveSessionDay()
    } catch {
      showErrorMsg(t('messages.error.startWorkout'))
    } finally {
      setIsLoading(false)
    }
  }

  async function orderActiveWorkouts() {
    try {
      const userIdToCheck = traineeUser?._id || user?._id
      if (!userIdToCheck) return
      let newWorkoutsOrder: Workout[] = []

      const savedOrders = await indexedDbService.get<{
        id: string
        order: string[]
        _id: string
      }>(ACTIVE_WORKOUTS_ORDER_STORE_NAME, userIdToCheck)

      const idsOrder = savedOrders?.order || []

      const isIdentical =
        JSON.stringify(idsOrder) ===
        JSON.stringify(activeWorkouts.map((workout) => workout._id))

      if (!idsOrder) {
        const newOrder = activeWorkouts.map((workout) => workout._id)

        await indexedDbService.post(ACTIVE_WORKOUTS_ORDER_STORE_NAME, {
          id: userIdToCheck,
          order: newOrder,
          _id: userIdToCheck,
        })
      } else if (!isIdentical) {
        newWorkoutsOrder = activeWorkouts.sort((a: Workout, b: Workout) => {
          const aIndex = idsOrder.indexOf(a._id || '')
          const bIndex = idsOrder.indexOf(b._id || '')
          return aIndex - bIndex
        })
      } else {
        newWorkoutsOrder = activeWorkouts.sort((a: Workout, b: Workout) => {
          const aIndex = idsOrder.indexOf(a._id || '')
          const bIndex = idsOrder.indexOf(b._id || '')
          return aIndex - bIndex
        })
      }

      setReorderedWorkouts([...newWorkoutsOrder])
    } catch (err) {
      console.log(err)
    }
  }

  async function onReorderWorkouts(reorderedWorkouts: Workout[]) {
    try {
      const userIdToCheck = traineeUser?._id || user?._id
      if (!userIdToCheck) return
      await indexedDbService.put(ACTIVE_WORKOUTS_ORDER_STORE_NAME, {
        id: userIdToCheck,
        order: reorderedWorkouts.map((workout) => workout._id),
        _id: userIdToCheck,
      })
      setReorderedWorkouts(reorderedWorkouts)
    } catch (err) {
      console.log(err)
    }
  }

  const getDialogComponent = () => {
    switch (dialogOptions.type) {
      case EDIT:
        return (
          <EditWorkout
            selectedWorkout={selectedWorkout}
            closeDialog={closeEdit}
          />
        )
      case DETAILS:
        if (selectedWorkout) return <RoutineDetails workout={selectedWorkout} />
        else return <WorkoutDetails workout={selectedWorkout} />
      case ROUTINES:
        return (
          <div className='dialog-routines-container'>
            {renderWorkoutLists(false)}
          </div>
        )
      case EXERCISES:
        return <ExercisesExplorer />
      case STATISTICS:
        return <Statistics forUserId={traineeUser?._id || user?._id || ''} />
      default:
        return <></>
    }
  }

  const getDialogTitle = () => {
    switch (dialogOptions.type) {
      case EDIT:
        return selectedWorkout
          ? t('workout.editWorkout')
          : t('workout.createWorkout')
      case DETAILS:
        return t('workout.workoutDetails')
      case ROUTINES:
        return t('workout.routines')
      case EXERCISES:
        return t('workout.exercises')
      case STATISTICS:
        return tStatistics('title')

      default:
        return t('workout.workouts')
    }
  }

  const renderPastRoutinesController = () => (
    <div className='past-controller'>
      <span className='bold-header'>{t('workout.pastRoutines')}</span>
      <CustomSelect
        label={t('workout.pastRoutinesRange')}
        values={[...PAST_ROUTINES_RANGE_VALUES]}
        value={selectedPastRange}
        onChange={(value: string) =>
          setSelectedPastRange(value as PastRoutinesRange)
        }
        valueLabels={{
          [PAST_ROUTINES_RANGES.LAST_6]: t('workout.pastRangeLast6'),
          [PAST_ROUTINES_RANGES.LAST_3_MONTHS]: t(
            'workout.pastRangeLast3Months',
          ),
          [PAST_ROUTINES_RANGES.LAST_6_MONTHS]: t(
            'workout.pastRangeLast6Months',
          ),
          [PAST_ROUTINES_RANGES.LAST_YEAR]: t('workout.pastRangeLastYear'),
          [PAST_ROUTINES_RANGES.ALL]: t('workout.pastRangeAll'),
        }}
        className={`${prefs.favoriteColor}`}
      />
    </div>
  )

  const renderWorkoutLists = (isRenderStartButtons: boolean = true) => {
    const owner = traineeUser || user
    const activeSkeletonCount = owner?.activeWorkoutsCount ?? 2
    const showActiveHeader = areWorkoutsLoading || activeWorkouts.length > 0
    const showPastListSkeleton = areWorkoutsLoading || arePastWorkoutsLoading

    return (
      <div className='workouts-lists-container'>
        <div className='active-routines-container'>
          {showActiveHeader && (
            <span className='bold-header'>{t('workout.activeRoutines')}</span>
          )}
          <CustomButton
            text={t('workout.statistics')}
            onClick={() => setDialogOptions({ open: true, type: STATISTICS })}
            icon={<QueryStatsIcon />}
            fullWidth={true}
            variant='thin'
          />
        </div>

        {areWorkoutsLoading ? (
          <div
            className={`workouts-list-container ${
              isDashboard ? 'dashboard' : ''
            } ${prefs.isDarkMode ? 'dark-mode' : ''} active skeleton`}
          >
            {Array.from({ length: activeSkeletonCount }).map((_, index) => (
              <CustomSkeleton
                key={`active-workout-skeleton-${index}`}
                height='140px'
                width='100%'
                variant='rounded'
                isDarkMode={prefs.isDarkMode}
              />
            ))}
          </div>
        ) : (
          activeWorkouts.length > 0 && (
            <div
              className={`workouts-list-container ${
                isDashboard ? 'dashboard' : ''
              } ${prefs.isDarkMode ? 'dark-mode' : ''} active`}
            >
              <WorkoutsList
                workouts={reorderedWorkouts}
                className={`active-list`}
                onStartWorkout={onStartWorkout}
                selectedWorkoutId={selectedWorkoutId}
                isRenderStartButtons={isRenderStartButtons}
                onReorderWorkouts={onReorderWorkouts}
                onDuplicateWorkout={onDuplicateWorkout}
              />
            </div>
          )
        )}

        {!areWorkoutsLoading &&
          activeWorkouts.length === 0 &&
          inactiveWorkouts.length === 0 && (
            <Typography variant='body1'>
              {t('workout.noWorkoutsFound')}
            </Typography>
          )}

        {/* <Divider className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`} /> */}

        {!isMobile && renderPastRoutinesController()}

        {/* <Divider className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`} /> */}

        {!isMobile &&
          (showPastListSkeleton ? (
            <div className='past-routines-skeleton'>
              <SkeletonList SKELETON_NUMBER={6} />
            </div>
          ) : inactiveWorkouts.length > 0 ? (
            <CustomList
              items={inactiveWorkouts}
              className={`workouts-list inactive-list ${
                prefs.isDarkMode ? 'dark-mode' : ''
              }`}
              renderLeft={(workout) => {
                const chartId = routineChartId(workout)
                const fill = chartId
                  ? muscleColor(chartId, prefs.isDarkMode)
                  : undefined

                return (
                  <Avatar
                    className='workout-avatar'
                    style={
                      fill
                        ? {
                            backgroundColor: fill,
                            color: 'var(--canvas-color)',
                          }
                        : undefined
                    }
                  >
                    {workout.name.charAt(0)}
                  </Avatar>
                )
              }}
              renderPrimaryText={(workout) => workout.name}
              renderSecondaryText={(workout) =>
                capitalizeFirstLetter(workout.muscleGroups.join(', '))
              }
              onItemClick={(workout) => onOpenDetails(workout)}
              renderRight={(workout) => (
                <CustomOptionsMenu
                  options={pastWorkoutOptions}
                  triggerElement={
                    <CustomButton
                      isIcon={true}
                      icon={<MoreHorizIcon />}
                      variant='flat'
                    />
                  }
                  onClick={() => {
                    setSelectedWorkoutForOptions(workout)
                  }}
                />
              )}
              isSwipeable={true}
              renderRightSwipeActions={(workout) => (
                <DeleteAction item={workout} onDeleteItem={onDeleteWorkout} />
              )}
            />
          ) : (
            <Typography variant='body1' className='no-past-workouts-message'>
              {t('workout.noPastRoutinesFound')}
            </Typography>
          ))}

        {!isDashboard && (
          <>
            {' '}
            <Divider
              className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`}
            />
            <div className='action-buttons-section'>
              <CustomButton
                text={t('workout.exercises')}
                onClick={() =>
                  setDialogOptions({ open: true, type: EXERCISES })
                }
                icon={<ExploreIcon />}
                fullWidth={true}
              />
              <CustomButton
                text={t('workout.routines')}
                onClick={() => setIsWorkoutSearchOpen(true)}
                icon={<ManageSearchIcon />}
                fullWidth={true}
              />
            </div>
          </>
        )}
      </div>
    )
  }

  function renderSkeleton() {
    return (
      <div className='page-container workouts-container skeleton'>
        <DayController
          selectedDay={selectedDay}
          selectedDayDate={sessionFilter.date}
          isToday={isToday}
          onDayChange={onDayChange}
          onDateChange={onDateChange}
          marksKey={sessionMarksUserId}
          loadMarks={loadSessionMarks}
        />

        {Array.from({ length: 7 }).map((_, index: number) => {
          return (
            <CustomSkeleton
              key={index}
              height={'300px'}
              width='100%'
              isDarkMode={prefs.isDarkMode}
            />
          )
        })}
      </div>
    )
  }

  async function onPlayEmptyWorkout() {
    try {
      setEmptyWorkoutLoading(true)
      await playEmptyWorkout(
        traineeUser?._id || user?._id || '',
        sessionFilter.date,
      )
      if (isToday) {
        setSlideDirection(-1)
        setActiveRoute('/')
      } else {
        await updateSessionDay()
      }
    } catch {
      showErrorMsg(t('messages.error.playEmptyWorkout'))
    } finally {
      setEmptyWorkoutLoading(false)
    }
  }

  async function handleRefreshWorkouts() {
    try {
      const forUserId = traineeUser?._id || user?._id || ''
      if (!forUserId) return
      await loadWorkouts(
        workoutService.getPastRoutinesFilter(forUserId, selectedPastRange),
      )
    } catch {
      showErrorMsg(t('messages.error.loadWorkouts'))
    }
  }
  // return <div>Workouts</div>
  if (!sessionDay || !sessionDay._id || isPageLoading) return renderSkeleton()
  return (
    <>
      <PullToRefreshWrapper
        className='page-container'
        onRefresh={handleRefreshWorkouts}
      >
        <div
          className={`page workouts-container ${timer ? 'has-timer' : ''} ${
            isDashboard ? 'dashboard' : ''
          }`}
        >
          <ScrollHint position='bottom' justify='end' variant='strong' />
          <ScrollHint position='top' justify='start' variant='strong' />
          {isDashboard && (
            <Typography
              variant='h4'
              className='bold-header'
              style={{ textAlign: 'center' }}
            >
              {t('workout.workouts')}
            </Typography>
          )}
          <>
            <div className='workouts-header routines'>
              <Typography variant='h5' className='bold-header'>
                {t('workout.workouts')}
              </Typography>

              <CustomButton
                text={t('workout.addNewRoutine')}
                onClick={() => setDialogOptions({ open: true, type: EDIT })}
                icon={<Add />}
                fullWidth={true}
              />
            </div>
            <Divider
              className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`}
            />
          </>
          {requests
            .filter(
              (request) =>
                request.status !== STORED_REJECTED_STATUS &&
                request.status !== REJECTED_STATUS,
            )
            .slice(0, 1)
            .map((request) => (
              <TrainerRequestCard
                key={request._id}
                request={request}
                unreadCount={getUserCount(request.trainerId)}
                onAccept={(item) => onUpdateRequest(item, APPROVED_STATUS)}
                onReject={(item) => onUpdateRequest(item, REJECTED_STATUS)}
                onRemove={onRemoveTrainer}
                onOpenTrainer={(item) =>
                  setTrainerPerson({
                    _id: item.trainerId,
                    email: item.trainer?.email || '',
                    details: {
                      fullname: item.trainer?.details?.fullname || '',
                      imgUrl: item.trainer?.details?.imgUrl || '',
                      avatarIcon: item.trainer?.details?.avatarIcon,
                      gender: item.trainer?.details?.gender,
                    },
                    status: item.status === 'reject' ? undefined : item.status,
                  })
                }
              />
            ))}
          {user?.isTrainer && !isDashboard && (
            <TrainerRequestCard
              variant='trainer'
              unreadCount={traineesUnreadTotal + relatedDirectUnread}
              onOpenTrainees={() => setIsTraineesOpen(true)}
            />
          )}
          {user?.isTrainer && !isDashboard && (
            <MyTraineesDialog
              open={isTraineesOpen}
              onClose={() => setIsTraineesOpen(false)}
            />
          )}
          {renderWorkoutLists(
            !sessionDay?.workoutId || !sessionDay?.instructions,
          )}
          <Divider
            className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`}
          />
          <div className='workouts-header'>
            <Typography variant='h5' className='bold-header'>
              {t('workout.workoutByDate')}
            </Typography>
            {!sessionDay.instructions && !isDashboard && (
              <CustomButton
                text={t('workout.startEmptyWorkout')}
                onClick={onPlayEmptyWorkout}
                icon={
                  emptyWorkoutLoading ? (
                    <CircularProgress size={20} color='inherit' />
                  ) : (
                    <Add />
                  )
                }
                className={`${prefs.favoriteColor} empty-workout-button`}
                fullWidth={true}
              />
            )}
          </div>
          <DayController
            selectedDay={selectedDay}
            selectedDayDate={sessionFilter.date}
            isToday={isToday}
            onDayChange={onDayChange}
            onDateChange={onDateChange}
            marksKey={sessionMarksUserId}
            loadMarks={loadSessionMarks}
          />

          <SlideAnimation motionKey={sessionDay._id} direction={direction}>
            {!sessionDay.instructions && (
              <div
                className={`no-session-panel subtle-bg ${
                  prefs.isDarkMode ? 'dark-mode' : ''
                }`}
                role='status'
              >
                <CustomIcon name='workout' size='xl' variant='medium' />
                <Typography variant='h6' className='bold-header'>
                  {t('workout.noWorkoutSessionThisDay')}
                </Typography>
                <Typography variant='body2' className='no-session-hint'>
                  {t('workout.noWorkoutSessionThisDayHint')}
                </Typography>
                <div className='animation-container'>
                  <Lottie animationData={workoutAnimation} loop={true} />
                </div>
              </div>
            )}

            {sessionDay.instructions && (
              <WorkoutSession
                sessionDay={sessionDay}
                updateSessionDay={updateSessionDay}
                hideActions={true}
              />
            )}
          </SlideAnimation>
        </div>
      </PullToRefreshWrapper>
      <SlideDialog
        open={dialogOptions.open}
        onClose={closeEdit}
        component={getDialogComponent()}
        title={getDialogTitle()}
        type='full'
      />
      {trainerPerson && (
        <SlideDialog
          open={Boolean(trainerPerson)}
          onClose={() => setTrainerPerson(null)}
          type='full'
          title={trainerPerson?.details.fullname || ''}
          component={
            <TraineeSheet
              person={trainerPerson as TrainerPerson}
              isViewOnly={true}
              onAction={() => undefined}
            />
          }
        />
      )}
      <WorkoutSearchDialog
        open={isWorkoutSearchOpen}
        onClose={() => setIsWorkoutSearchOpen(false)}
        forUserId={traineeUser?._id || user?._id || ''}
        copyToUserId={traineeUser?._id || user?._id || ''}
        isTraineeScope={Boolean(traineeUser)}
        onCopied={handleRefreshWorkouts}
      />
    </>
  )
}
