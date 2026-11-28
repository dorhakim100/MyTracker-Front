import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, Typography, Divider } from '@mui/material'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { useShowRpe } from '../../hooks/useShowRpe'
import { Exercise, Set } from '../../types/exercise/Exercise'
import { capitalizeFirstLetter, formatTime } from '../../services/util.service'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import { ExerciseInstructions } from '../../types/exercise/ExerciseInstructions'
import { ExerciseEditor } from '../ExerciseEditor/ExerciseEditor'
import { EquipmentBadges } from '../EquipmentBadges/EquipmentBadges'
import { ReorderSets } from '../ReorderSets/ReorderSets'
import { CustomOptionsMenu } from '../../CustomMui/CustomOptionsMenu/CustomOptionsMenu'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'
import { Instructions } from '../../types/instructions/Instructions'
import { ChangeExercise } from '../ChangeExercise/ChangeExercise'

import { ChatBubbleOutlineIcon } from '../../CustomMui/ChatBubbleOutlineIcon/ChatBubbleOutlineIcon'
import DeleteIcon from '@mui/icons-material/Delete'
import InfoOutlineIcon from '@mui/icons-material/InfoOutline'
import { DropdownOption } from '../../types/DropdownOption'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { ExerciseDetails } from '../ExerciseDetails/ExerciseDetails'
import SwitchLeftIcon from '@mui/icons-material/SwitchLeft'
import { ChatUnreadBadge } from '../../CustomMui/ChatUnreadBadge/ChatUnreadBadge'
import { ExerciseChatDialog } from '../ExerciseChatDialog/ExerciseChatDialog'
import { exerciseChatNs } from '../ExerciseChatDialog/locals'
import { useUnreadSummary } from '../../hooks/useUnreadSummary'
import { useChatRole } from '../../hooks/useChatRole'
import DragHandleIcon from '@mui/icons-material/DragHandle'
import RemoveCircleIcon from '@mui/icons-material/RemoveCircle'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import { instructionsService } from '../../services/instructions/instructions.service'
import {
  exerciseIsDone,
  progressPercent,
  withStoredType,
} from '../../services/set/set-type'
import { showErrorMsg } from '../../services/event-bus.service'
import { setService } from '../../services/set/set.service'
import { RestingTimerEdit } from '../RestingTimerEdit/RestingTimerEdit'
import { restingTimerEditNs } from '../RestingTimerEdit/locals'
import { DEFAULT_RESTING_TIME } from '../../assets/config/times'
import ExpandLessIcon from '@mui/icons-material/ExpandLess'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import SwapHorizIcon from '@mui/icons-material/SwapHoriz'
import { useWindowDimentions } from '../../hooks/useWindowDimentions'
import AccessAlarmIcon from '@mui/icons-material/AccessAlarm'
import { AnimatedWrapper } from '../AnimatedWrapper/AnimatedWrapper'
import { capacitorService } from '../../services/capacitor.service'
import { MarqueeText } from '../MarqueeText/MarqueeText'
import { HardnessGauge } from '../HardnessGauge/HardnessGauge'
import { FillProgress } from '../../CustomMui/FillProgress/FillProgress'

interface SlideDialogOptions {
  title: string
  type:
    | 'resting-timer'
    | 'exercise-details'
    | 'change-exercise'
    | 'reorder-sets'
  open: boolean
  height?: 'full' | 'half'
}

interface ExerciseCardProps {
  exercise: Exercise
  className?: string
  onDelete?: (exercise: Exercise) => void
  onClick?: (exercise: Exercise) => void
  showEquipment?: boolean
  exerciseInstructions?: ExerciseInstructions
  isExpected?: boolean
  workoutName?: string
  setInstructions?: (instructions: Instructions) => void
  instructions: Instructions
  onSwitchRpeRir?: (exerciseId: string, value: 'rpe' | 'rir') => void
  setIsReorderExercisesOpen?: (isOpen: boolean) => void
  updateExercise?: (
    exercise: ExerciseInstructions,
    setIndex: number,
    showDoneSpinner?: boolean
  ) => Promise<void> | void
  addSet?: (
    exercise: ExerciseInstructions,
    setIndex: number
  ) => Promise<void> | void
  removeSet?: (
    exercise: ExerciseInstructions,
    setIndex: number
  ) => Promise<void> | void
  markSetAsDone?: (
    exercise: ExerciseInstructions,
    setIndex: number,
    isAll?: boolean
  ) => Promise<void> | void
  reorderSets?: (exercise: ExerciseInstructions) => Promise<void> | void
  isOpen?: boolean
  onOpenChange?: () => void
  onChangeExercise?: (
    oldExercise: Exercise,
    newExercise: Exercise
  ) => Promise<void> | void
  isLoading?: boolean
}

export function ExerciseCard({
  exercise,
  className = '',
  onDelete,
  onClick,
  instructions,
  isExpected = false,
  workoutName,
  setInstructions,
  exerciseInstructions,
  onSwitchRpeRir,
  setIsReorderExercisesOpen,
  updateExercise,
  addSet,
  removeSet,
  markSetAsDone,
  reorderSets,
  isOpen = true,
  onOpenChange,
  onChangeExercise,
  isLoading = false,
}: ExerciseCardProps) {
  const { t } = useTranslation()
  const { t: tChat } = useTranslation(exerciseChatNs)
  const { t: tTimer } = useTranslation(restingTimerEditNs)
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs
  )
  const showRpe = useShowRpe()

  const { traineeUser, user } = useSelector(
    (stateSelector: RootState) => stateSelector.userModule
  )
  const displayUser = traineeUser || user

  const sessionDay = useSelector(
    (stateSelector: RootState) => stateSelector.workoutModule.sessionDay
  )

  const isDashboard = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isDashboard
  )

  const { width: windowWidth } = useWindowDimentions()

  const [previousInstructions, setPreviousInstructions] =
    useState<Instructions | null>(null)
  const [isInstructionsLoading, setIsInstructionsLoading] = useState(false)
  const updateExerciseInInstructions = (exercise: ExerciseInstructions) => {
    if (!setInstructions) return
    setInstructions({
      ...instructions,
      exercises: instructions.exercises.map((e) =>
        e.exerciseId === exercise.exerciseId ? exercise : e
      ),
    })
  }

  const [exerciseSets, setExerciseSets] = useState<Set[]>([])
  const [isChatOpen, setIsChatOpen] = useState(false)
  const chatRole = useChatRole(isExpected)
  const { getExerciseCount, hasExerciseMessages } = useUnreadSummary(chatRole)
  const resolvedWorkoutName =
    workoutName || sessionDay?.workout?.name || instructions.workout?.name || ''
  const traineeName =
    chatRole === 'trainer' && traineeUser && traineeUser._id !== user?._id
      ? traineeUser.details.fullname
      : undefined

  const [slideDialogOptions, setSlideDialogOptions] =
    useState<SlideDialogOptions>({
      title: '',
      type: 'exercise-details',
      open: false,
    })

  const isDone = useMemo(() => {
    if (!exerciseInstructions) return false
    return getIsExerciseDone(exerciseInstructions)
  }, [exerciseInstructions])

  const percentageDone = useMemo(() => {
    if (isDone) return 100
    if (!exerciseInstructions) return 0
    return progressPercent(exerciseInstructions.sets)
  }, [isDone, exerciseInstructions])

  const plannedIntensity = useMemo(() => {
    if (!isExpected || !previousInstructions) return null
    const previousExercise = previousInstructions.exercises.find(
      (item) => item.exerciseId === exercise.exerciseId
    )
    if (!previousExercise?.sets.length) return null
    return averagePlannedIntensity(previousExercise.sets)
  }, [isExpected, previousInstructions, exercise.exerciseId])

  const handleClick = async () => {
    capacitorService.vibrate('Light')
    if (!isOpen && onOpenChange) {
      onOpenChange()
      return
    }
    if (onClick) {
      onClick(exercise)
    }
  }

  const menuOptions = [
    {
      title: t('workout.viewDetails'),
      icon: <InfoOutlineIcon />,
      onClick: openDetailsDialog,
    },
    isExpected &&
      showRpe && {
      title: exerciseInstructions?.sets[0]?.rpe
        ? t('exercise.toggleToRir')
        : t('exercise.toggleToRpe'),
      icon: <SwitchLeftIcon />,
      onClick: async () => {
        capacitorService.vibrate('Light')
        const modeToSet = exerciseInstructions?.sets[0]?.rpe ? 'rir' : 'rpe'

        if (onSwitchRpeRir) {
          onSwitchRpeRir(exercise.exerciseId, modeToSet)
        }
      },
    },
    isExpected && {
      title: t('exercise.editRestingTime'),
      icon: <AccessAlarmIcon />,
      onClick: async () => {
        capacitorService.vibrate('Light')
        setSlideDialogOptions((prev) => {
          return {
            ...prev,
            type: 'resting-timer',
            open: true,
          }
        })
      },
    },

    !isExpected && {
      title: isDone ? t('exercise.markAsNotDone') : t('exercise.markAsDone'),
      icon: isDone ? <RemoveCircleIcon /> : <CheckCircleIcon />,
      onClick: async () => {
        capacitorService.vibrate('Light')
        onMarkAsDone(!isDone)
      },
    },

    {
      title: t('workout.reorderSets'),
      icon: <DragHandleIcon />,
      onClick: async () => {
        capacitorService.vibrate('Light')
        setSlideDialogOptions({
          title: t('workout.reorderSets'),
          type: 'reorder-sets',
          open: true,
        })
      },
    },
    !isExpected && {
      title: t('exercise.changeExercise'),
      icon: <SwapHorizIcon />,
      onClick: async () => {
        capacitorService.vibrate('Light')
        setSlideDialogOptions({
          title: t('exercise.changeExercise'),
          type: 'change-exercise',
          open: true,
        })
      },
    },
    isExpected &&
      onChangeExercise && {
        title: t('exercise.changeExercise'),
        icon: <SwapHorizIcon />,
        onClick: async () => {
          capacitorService.vibrate('Light')
          setSlideDialogOptions({
            title: t('exercise.changeExercise'),
            type: 'change-exercise',
            open: true,
          })
        },
      },

    isExpected
      ? {
          title: t('workout.reorderExercises'),
          icon: <DragHandleIcon />,
          onClick: async () => {
            capacitorService.vibrate('Light')
            if (setIsReorderExercisesOpen) {
              setIsReorderExercisesOpen(true)
            }
          },
        }
      : null,
    (isExpected && {
      title: t('common.delete'),
      icon: <DeleteIcon />,
      onClick: async () => {
        capacitorService.vibrate('Light')
        if (onDelete) {
          onDelete(exercise)
        }
      },
    }) ||
      null,
  ].filter((option) => option) as DropdownOption[]

  function getIsExerciseDone(exerciseInstructions: ExerciseInstructions) {
    return exerciseIsDone(exerciseInstructions?.sets || [])
  }

  async function onMarkAsDone(isDoneToSet: boolean) {
    if (!exerciseInstructions) return
    if (!markSetAsDone || !sessionDay?._id) return
    const newExerciseInstructions: ExerciseInstructions = {
      ...exerciseInstructions,
      sets: exerciseInstructions.sets.map((set) => ({
        ...set,
        isDone: isDoneToSet,
      })),
      image: exercise.image,
    }

    try {
      // Find the first undone set index, or use 0 if all are done
      const setIndex = newExerciseInstructions.sets.findIndex(
        (set) => set.isDone === isDoneToSet
      )
      const indexToUse = setIndex !== -1 ? setIndex : 0

      await markSetAsDone(newExerciseInstructions, indexToUse, true)
      const sets = await setService.getSetsBySessionIdAndExerciseId(
        sessionDay._id,
        exercise.exerciseId
      )

      const promises = sets.map(async (set: Set) => {
        let cleanedSet: Set = {
          ...set,
          isDone: isDoneToSet,
        }
        // Remove the unused RPE/RIR field - only keep the one that's actually used
        if (cleanedSet.rir) {
          const { ...setWithoutRpe } = cleanedSet
          cleanedSet = setWithoutRpe
        } else if (cleanedSet.rpe) {
          const { ...setWithoutRir } = cleanedSet
          cleanedSet = setWithoutRir
        }

        await setService.save(cleanedSet)
      })

      await Promise.all(promises)
    } catch {
      showErrorMsg(t('messages.error.updateSet'))
    }
  }

  useEffect(() => {
    if (!isExpected) return
    setIsInstructionsLoading(true)
    getPreviousInstructions()
  }, [instructions, isExpected])

  useEffect(() => {
    const getExerciseSets = async () => {
      if (!sessionDay?._id) return
      try {
        const sets = await setService.getSetsBySessionIdAndExerciseId(
          sessionDay._id,
          exercise.exerciseId
        )

        setExerciseSets(sets)
      } catch {
        showErrorMsg(t('messages.error.getSets'))
      }
    }

    getExerciseSets()
  }, [sessionDay?._id])

  function openDetailsDialog() {
    setSlideDialogOptions({
      title: capitalizeFirstLetter(exercise.name),
      type: 'exercise-details',
      open: true,
    })
  }

  async function getPreviousInstructions() {
    if (!instructions || !instructions._id || instructions.weekNumber === 1) {
      setPreviousInstructions(null)
      setIsInstructionsLoading(false)
      return null
    }

    try {
      const previousInstructions = await instructionsService.getByWorkoutId({
        workoutId: instructions.workoutId,
        forUserId: traineeUser?._id || user?._id || '',
        weekNumber: instructions.weekNumber - 1,
      })

      setPreviousInstructions(previousInstructions)
    } catch (err) {
      console.error(err)
    } finally {
      setIsInstructionsLoading(false)
    }
  }

  function getSlideDialogTitle() {
    switch (slideDialogOptions.type) {
      case 'exercise-details':
        return capitalizeFirstLetter(exercise.name)
      case 'resting-timer':
        return t('exercise.editRestingTime')
      case 'change-exercise':
        return capitalizeFirstLetter(exercise.name)
      case 'reorder-sets':
        return t('workout.reorderSets')
      default:
        return ''
    }
  }

  function getSlideDialogComponent() {
    switch (slideDialogOptions.type) {
      case 'exercise-details':
        return (
          <ExerciseDetails
            exercise={exercise}
            workoutId={instructions.workoutId}
            chatRole={chatRole}
            workoutName={resolvedWorkoutName}
          />
        )
      case 'resting-timer':
        return (
          <RestingTimerEdit
            forWholeExercise
            restingTime={
              exerciseInstructions?.restingTime || DEFAULT_RESTING_TIME
            }
            updateRestingTime={updateRestingTime}
            onClose={() => {
              setSlideDialogOptions({
                ...slideDialogOptions,
                open: false,
              })
            }}
          />
        )
      case 'reorder-sets':
        return (
          <ReorderSets
            exercise={exercise}
            sets={exerciseInstructions?.sets || []}
            isExpected={isExpected}
            onReorder={(nextSets) => {
              onReorderSets(nextSets).catch(() => {
                showErrorMsg(t('messages.error.updateSet'))
              })
            }}
          />
        )
      case 'change-exercise':
        return (
          <ChangeExercise
            exerciseToChange={exercise}
            instructionExercises={
              onChangeExercise ? instructions.exercises : undefined
            }
            onRoutineChange={
              onChangeExercise
                ? async (oldExercise, newExercise) => {
                    await onChangeExercise(oldExercise, newExercise)
                    setSlideDialogOptions((prev) => ({
                      ...prev,
                      open: false,
                    }))
                  }
                : undefined
            }
          />
        )
      default:
        return <></>
    }
  }

  function getSlideDialogHeight() {
    switch (slideDialogOptions.type) {
      case 'exercise-details':
        return 'full'
      case 'resting-timer':
        return 'half'
      case 'reorder-sets':
        return 'half'
      default:
        return 'full'
    }
  }

  async function onReorderSets(nextSets: Set[]) {
    if (!exerciseInstructions) return
    const ordered = nextSets.map((set, index) => ({
      ...withStoredType(set),
      setNumber: index + 1,
    }))
    const next = { ...exerciseInstructions, sets: ordered }
    if (reorderSets) {
      await reorderSets(next)
      return
    }
    if (isExpected) {
      updateExerciseInInstructions(next)
      return
    }
    await updateExercise?.(next, 0)
  }

  function updateRestingTime(restingTime: number) {
    if (!exerciseInstructions || !setInstructions) return
    setInstructions({
      ...instructions,
      exercises: instructions.exercises.map((e) =>
        e.exerciseId === exercise.exerciseId
          ? {
              ...e,
              restingTime,
              sets: e.sets.map((set) => ({
                ...withStoredType(set),
                restingTime,
              })),
            }
          : e
      ),
    })
  }

  if (!exerciseInstructions || !exercise) return null

  const exerciseInfo = (
    <div className='exercise-card-info'>
      <div className='texts-container'>
        <Typography
          variant='h6'
          component='div'
          className='exercise-card-name'
        >
          <MarqueeText variant='h6'>
            {capitalizeFirstLetter(exercise.name)}
          </MarqueeText>
        </Typography>

        {exercise.muscleGroups && exercise.muscleGroups.length > 0 && (
          <Typography
            variant='body2'
            component='div'
            className='exercise-card-muscle-groups'
          >
            <MarqueeText variant='body2'>
              {capitalizeFirstLetter(
                exercise?.mainMuscles
                  ?.concat(exercise?.secondaryMuscles || [])
                  .join(', ') || ''
              )}
            </MarqueeText>
          </Typography>
        )}
      </div>
      <EquipmentBadges
        equipments={exercise.equipments}
        size='s'
      />
    </div>
  )

  return (
    <>
      <AnimatedWrapper disabled={isOpen}>
        <FillProgress
          value={percentageDone}
          className='exercise-card-fill'
        >
          <Card
            className={`exercise-card-container ${className} ${
              prefs.isDarkMode ? 'dark-mode' : ''
            } ${prefs.favoriteColor} ${isOpen ? 'open' : 'closed'} ${
              isDashboard ? 'dashboard' : ''
            } ${windowWidth < 900 ? 'mobile' : 'desktop'}`}
            onClick={handleClick}
          >
            <div className='exercise-card-actions'>
              <CustomOptionsMenu
                className='more-options-container'
                options={menuOptions}
                triggerElement={
                  <CustomButton
                    isIcon={true}
                    icon={<MoreHorizIcon />}
                    className={`more-options ${prefs.favoriteColor} ${
                      prefs.isDarkMode ? 'dark-mode' : ''
                    }`}
                    variant='flat'
                  />
                }
              />

              {instructions.workoutId && (
                <ChatUnreadBadge
                  count={getExerciseCount(
                    instructions.workoutId,
                    exercise.exerciseId
                  )}
                  hasMessages={hasExerciseMessages(
                    instructions.workoutId,
                    exercise.exerciseId
                  )}
                  className={prefs.favoriteColor}
                >
                  <CustomButton
                    isIcon={true}
                    icon={<ChatBubbleOutlineIcon user={displayUser} />}
                    onClick={(e) => {
                      e.stopPropagation()
                      setIsChatOpen(true)
                    }}
                    tooltipTitle={tChat('openChat')}
                    variant='flat'
                  />
                </ChatUnreadBadge>
              )}

              {onOpenChange && (
                <CustomButton
                  icon={isOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                  onClick={(e) => {
                    e.stopPropagation()
                    onOpenChange?.()
                  }}
                  isIcon={true}
                  tooltipTitle={
                    isOpen ? t('exercise.collapse') : t('exercise.expand')
                  }
                  variant='flat'
                />
              )}
            </div>
            <div
              className='exercise-card-content'
              onClick={() => {
                if (!isOpen && onOpenChange) {
                  onOpenChange()
                  return
                }
                openDetailsDialog()
              }}
            >
              {exercise.image && (
                <img
                  src={exercise.image}
                  alt={exercise.name}
                  className='exercise-card-image'
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
              )}

              {isExpected ? (
                <div className='exercise-card-heading'>
                  {exerciseInfo}
                  {isExpected && (
                    <>
                      <Divider
                        className={`divider ${
                          prefs.isDarkMode ? 'dark-mode' : ''
                        }`}
                      />
                      <div className='resting-time-container'>
                        <AccessAlarmIcon />
                        <span className='resting-time-copy'>
                          <span>
                            {t('exercise.restingTime')}{' '}
                            {formatTime(
                              exerciseInstructions.restingTime ||
                                DEFAULT_RESTING_TIME
                            )}
                          </span>
                          <span className='resting-time-scope'>
                            {tTimer('allSets')}
                          </span>
                        </span>
                      </div>
                    </>
                  )}
                  <div className='exercise-intensity'>
                    <HardnessGauge
                      size='small'
                      actualRpe={plannedIntensity}
                      accuracy={null}
                    />
                    <Typography
                      variant='caption'
                      className='bold-header'
                    >
                      {plannedIntensity?.toFixed(1)}
                    </Typography>
                  </div>
                </div>
              ) : (
                exerciseInfo
              )}
            </div>

            {exerciseInstructions && exerciseInstructions.sets && (
              <ExerciseEditor
                // isInstructionsLoadingProp={isInstructionsLoading}
                isLoading={isLoading}
                isInstructionsLoadingProp={
                  instructions._id ? isInstructionsLoading : false
                }
                isFirstWeek={
                  instructions._id ? instructions.weekNumber === 1 : true
                }
                exerciseSets={exerciseSets}
                previousInstructions={previousInstructions}
                exercise={exerciseInstructions}
                isOpen={isOpen}
                updateExercise={
                  isExpected
                    ? updateExerciseInInstructions
                    : (exerciseToUpdate, setIndex, showDoneSpinner) =>
                        updateExercise?.(
                          {
                            ...exerciseToUpdate,
                            image: exercise.image,
                          },
                          setIndex,
                          showDoneSpinner
                        )
                }
                addSet={
                  isExpected
                    ? undefined
                    : (exerciseToUpdate, setIndex) =>
                        addSet?.(
                          { ...exerciseToUpdate, image: exercise.image },
                          setIndex
                        )
                }
                removeSet={
                  isExpected
                    ? undefined
                    : (exerciseToUpdate, setIndex) =>
                        removeSet?.(
                          { ...exerciseToUpdate, image: exercise.image },
                          setIndex
                        )
                }
                markSetAsDone={
                  isExpected
                    ? undefined
                    : (exerciseToUpdate, setIndex, isAll?: boolean) =>
                        markSetAsDone?.(
                          { ...exerciseToUpdate, image: exercise.image },
                          setIndex,
                          isAll
                        )
                }
                isExpected={isExpected}
              />
            )}
          </Card>
        </FillProgress>
      </AnimatedWrapper>
      <SlideDialog
        open={slideDialogOptions.open}
        onClose={() =>
          setSlideDialogOptions((prev) => ({
            ...prev,
            open: false,
          }))
        }
        title={getSlideDialogTitle()}
        component={getSlideDialogComponent()}
        type={getSlideDialogHeight()}
      />
      {instructions.workoutId && (
        <ExerciseChatDialog
          open={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          workoutId={instructions.workoutId}
          exerciseId={exercise.exerciseId}
          role={chatRole}
          exerciseName={exercise.name}
          workoutName={resolvedWorkoutName}
          traineeName={traineeName}
        />
      )}
    </>
  )
}

const RIR_TO_RPE: Record<number, number> = {
  0: 9.4,
  1: 8.25,
  2: 7.75,
  3: 7,
  4: 6.5,
  5: 5.5,
}

function plannedSetIntensity(set: Set): number | null {
  if (set.rpe?.actual != null) return set.rpe.actual
  const rir = set.rir?.actual
  if (rir == null || rir < 0 || rir > 5) return null
  return RIR_TO_RPE[rir] ?? null
}

function averagePlannedIntensity(sets: Set[]): number | null {
  const values = sets
    .map(plannedSetIntensity)
    .filter((value): value is number => value != null)
  if (!values.length) return null
  const total = values.reduce((sum, value) => sum + value, 0)
  return total / values.length
}
