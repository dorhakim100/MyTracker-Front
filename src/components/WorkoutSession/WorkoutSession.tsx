import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import { DialogActions, Divider, Typography } from '@mui/material'
import debounce from 'lodash/debounce'

import { SessionDay } from '../../types/workout/SessionDay'
import { Exercise } from '../../types/exercise/Exercise'
import {
  removeSessionDay,
  removeCurrentExercise,
  setCurrentExercise,
  setSelectedSessionDay,
  updateTimerRestMark,
  removeTimer,
  setTimer,
  saveWorkout,
  setCurrUpdatedExerciseSettings,
} from '../../store/actions/workout.action'

import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'

import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { ExerciseInstructions } from '../../types/exercise/ExerciseInstructions'
import { showErrorMsg } from '../../services/event-bus.service'
import { instructionsService } from '../../services/instructions/instructions.service'
import { setIsLoading } from '../../store/actions/system.actions'
import { setService } from '../../services/set/set.service'
import {
  exerciseIsDone as countingExerciseIsDone,
  allExercisesAreDone,
  countsAsDone,
  restOf,
  setTypeOf,
} from '../../services/set/set-type'
import { Instructions } from '../../types/instructions/Instructions'
import DeleteIcon from '@mui/icons-material/Delete'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'
import BarChartIcon from '@mui/icons-material/BarChart'
import { CustomAlertDialog } from '../../CustomMui/CustomAlertDialog/CustomAlertDialog'
import { CustomOptionsMenu } from '../../CustomMui/CustomOptionsMenu/CustomOptionsMenu'
import { DropdownOption } from '../../types/DropdownOption'
import { SessionStats } from '../SessionStats/SessionStats'
import { sessionStatsNs } from '../SessionStats/locals'
import { SessionStatsRecap } from '../../types/stats/Stats'
import { statsService } from '../../services/stats/stats.service'
import { ExerciseCard } from '../ExerciseCard/ExerciseCard'
import {
  filterExercises,
  getMostPopularExercises,
  getWorkoutMuscles,
  exerciseSearch,
} from '../../services/exersice-search/exersice-search'
// import CircleIcon from '@mui/icons-material/Circle'
import AddIcon from '@mui/icons-material/Add'
import CheckIcon from '@mui/icons-material/Check'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { ExercisesStage } from '../../pages/LiftMate/EditWorkout/ExercisesStage'
import { ExerciseFilter } from '../../types/exerciseFilter/ExerciseFilter'
import { DEFAULT_RESTING_TIME } from '../../assets/config/times'
import ExpandLessIcon from '@mui/icons-material/ExpandLess'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { BodyPartBadges } from '../BodyPartBadge/BodyPartBadge'
import { invalidateSets } from '../../lib/react-query/queryKey'
import { smoothScroll } from '../../services/util.service'
import { FillProgress } from '../../CustomMui/FillProgress/FillProgress'
import { RoutineDetails } from '../RoutineDetails/RoutineDetails'
import { SessionChatButton } from '../SessionChatButton/SessionChatButton'
import { useChatRole } from '../../hooks/useChatRole'
import { InstructionsTypeBadge } from '../InstructionsTypeBadge/InstructionsTypeBadge'

interface WorkoutSessionProps {
  sessionDay: SessionDay
  updateSessionDay: () => void
  hideActions?: boolean
}

export function WorkoutSession({
  sessionDay,
  updateSessionDay,
  hideActions = false,
}: WorkoutSessionProps) {
  // if (!sessionDay.instructions) return null
  const { t } = useTranslation()
  const { t: tStats } = useTranslation(sessionStatsNs)
  const sessionChatRole = useChatRole()

  const prefs = useSelector((state: RootState) => state.systemModule.prefs)

  const isDashboard = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isDashboard
  )

  const timer = useSelector((state: RootState) => state.workoutModule.timer)

  const currUpdatedExerciseSettings = useSelector(
    (state: RootState) => state.workoutModule.currUpdatedExerciseSettings
  )
  const [openExercises, setOpenExercises] = useState<Set<string>>(new Set())

  const workouts = useSelector(
    (state: RootState) => state.workoutModule.workouts
  )

  const [exerciseFilter, setExerciseFilter] = useState<ExerciseFilter>({
    searchValue: '',
    muscleGroupValue: 'All',
    equipmentValue: 'All',
  })

  const [exerciseResults, setExerciseResults] = useState<Exercise[]>([])

  const isAllExercisesDone = useMemo(() => {
    // if (sessionDay.instructions.isFinished) return true
    if (!sessionDay.instructions.exercises) return false

    return allExercisesAreDone(sessionDay.instructions.exercises)
  }, [sessionDay.instructions.exercises]) //, sessionDay.instructions.isFinished])

  const totalSets = useMemo(() => {
    if (!sessionDay.instructions.exercises) return 0
    return sessionDay.instructions.exercises.reduce((acc, exercise) => {
      return (
        acc +
        exercise.sets.filter((set) => countsAsDone(setTypeOf(set))).length
      )
    }, 0)
  }, [sessionDay.instructions.exercises])
  const percentageDone = useMemo(() => {
    if (isAllExercisesDone) return 100
    if (
      !sessionDay ||
      !sessionDay.instructions ||
      !sessionDay.instructions.exercises
    )
      return 0
    const doneSets = sessionDay.instructions.exercises.reduce((acc, exercise) => {
      return (
        acc +
        exercise.sets.filter(
          (set) => countsAsDone(setTypeOf(set)) && set.isDone
        ).length
      )
    }, 0)
    if (!totalSets) return 0
    return (doneSets / totalSets) * 100
  }, [isAllExercisesDone, sessionDay, totalSets])

  const [alertDialogOptions, setAlertDialogOptions] = useState<{
    open: boolean
    title: string
    component: 'delete' | 'stats' | null
    exerciseId: string
  }>({
    open: false,
    title: '',
    component: null,
    exerciseId: '',
  })
  const [sessionRecap, setSessionRecap] = useState<SessionStatsRecap | null>(
    null
  )
  const allExerciseIds = sessionDay.instructions.exercises.map(
    (ex) => ex.exerciseId
  )
  // const allExpanded =
  //   allExerciseIds.length > 0 &&
  //   allExerciseIds.every((id) => openExercises.has(id))

  const hasOpenExercises = openExercises.size > 0

  const [slideDialogOptions, setSlideDialogOptions] = useState<{
    open: boolean
    title: string
    component: React.ReactNode
    type: 'details' | 'edit' | null
  }>({
    open: false,
    title: '',
    component: null,
    type: null,
  })

  const [isLoadingRecap, setIsLoadingRecap] = useState(false)

  const filteredExerciseResults = useMemo(() => {
    return filterExercises(exerciseFilter, exerciseResults)
  }, [
    exerciseResults,
    exerciseFilter.muscleGroupValue,
    exerciseFilter.equipmentValue,
  ])

  const handleSearch = useCallback(async () => {
    try {
      if (!exerciseFilter.searchValue) {
        const res = getMostPopularExercises()
        setExerciseResults(res)
        return
      }
      setIsLoading(true)
      const results = await exerciseSearch(exerciseFilter)
      setExerciseResults(results)
    } catch {
      showErrorMsg(t('messages.error.search'))
      setExerciseResults([])
    } finally {
      setIsLoading(false)
    }
  }, [
    exerciseFilter.searchValue,
    exerciseFilter.muscleGroupValue,
    exerciseFilter.equipmentValue,
  ])

  const latestHandleSearchRef = useRef(handleSearch)
  const debouncedRunSearch = useMemo(
    () =>
      debounce(() => {
        latestHandleSearchRef.current()
      }, 300),
    []
  )

  useEffect(() => {
    latestHandleSearchRef.current = handleSearch
  }, [handleSearch])

  useEffect(() => {
    if (!slideDialogOptions.open || slideDialogOptions.type !== 'edit') return
    debouncedRunSearch()
    return () => debouncedRunSearch.cancel()
  }, [
    slideDialogOptions.open,
    slideDialogOptions.type,
    exerciseFilter.searchValue,
    exerciseFilter.muscleGroupValue,
    exerciseFilter.equipmentValue,
    debouncedRunSearch,
  ])

  useEffect(() => {
    return () => debouncedRunSearch.cancel()
  }, [debouncedRunSearch])

  useEffect(() => {
    if (isDashboard) {
      const ids = new Set(
        sessionDay.workout.exercises.map((ex) => ex.exerciseId)
      )
      const frame = requestAnimationFrame(() => {
        startTransition(() => setOpenExercises(ids))
      })
      return () => cancelAnimationFrame(frame)
    }
    const isFinished = sessionDay.instructions.isFinished

    if (isFinished) {
      setOpenExercises(new Set([]))
      return
    }

    if (
      !sessionDay.instructions.exercises ||
      sessionDay.instructions.isFinished
    )
      return

    const firstExerciseToOpenIdx = sessionDay.instructions.exercises.findIndex(
      (e) => !isExerciseDone(e)
    )

    let shouldOpen = true

    if (timer) {
      const currentIndex = sessionDay.instructions.exercises.findIndex(
        (e) => e.exerciseId === timer.currentExercise.exerciseId
      )
      const desiredIndex = firstExerciseToOpenIdx

      if (currentIndex > desiredIndex) {
        shouldOpen = false
      }
    } else if (currUpdatedExerciseSettings) {
      const currentIndex = sessionDay.instructions.exercises.findIndex(
        (e) => e.exerciseId === currUpdatedExerciseSettings.exerciseId
      )
      const desiredIndex = firstExerciseToOpenIdx

      if (currentIndex > desiredIndex) {
        shouldOpen = false
      }
    }

    if (firstExerciseToOpenIdx !== -1) {
      if (shouldOpen) {
        handleOpenChange(
          sessionDay.instructions.exercises[firstExerciseToOpenIdx].exerciseId,
          true
        )
      }
    } else {
      setOpenExercises(new Set([]))
    }
  }, [
    sessionDay.instructions.exercises,
    sessionDay.instructions.isFinished,
    sessionDay.instructions.isDone,
    isDashboard,
  ])

  const onExerciseFilterChange = (exerciseFilter: ExerciseFilter) => {
    setExerciseFilter(exerciseFilter)
  }

  const onAddExercise = async (exercise: Exercise) => {
    try {
      if (!sessionDay._id) return showErrorMsg(t('messages.error.addExercise'))
      const instructions = sessionDay.instructions
      const isExerciseAlreadyAdded = instructions.exercises.find(
        (e) => e.exerciseId === exercise.exerciseId
      )
      const newSet = {
        ...instructionsService.getEmptySet(),
        setIndex: 0,
        userId: sessionDay.workout.forUserId || '',
        isDuringWorkout: true,
      }
      const newExercises = isExerciseAlreadyAdded
        ? instructions.exercises.filter(
            (e) => e.exerciseId !== exercise.exerciseId
          )
        : [
            ...instructions.exercises,
            {
              exerciseId: exercise.exerciseId,
              sets: [newSet],
              notes: { expected: '', actual: '' },
              restingTime: DEFAULT_RESTING_TIME,
              image: exercise.image,
              withoutExpected: true,
            },
          ]

      const newInstructions = {
        ...instructions,
        exercises: newExercises,
      }

      const workout = sessionDay.workout

      const newWorkoutExercises = isExerciseAlreadyAdded
        ? workout.exercises.filter((e) => e.exerciseId !== exercise.exerciseId)
        : [...workout.exercises, exercise]

      const newWorkout = {
        ...workout,
        exercises: newWorkoutExercises,
      }

      const promises = [
        saveNewInstructions(newInstructions),
        saveWorkout(newWorkout),
        !isExerciseAlreadyAdded
          ? setService.saveSetBySessionIdAndExerciseId(
              sessionDay._id,
              exercise.exerciseId,
              newSet,
              0,
              true
            )
          : Promise.resolve(null),
      ]

      const [savedInstructions, savedWorkout, savedSet] = await Promise.all(
        promises
      )

      if (savedSet) {
        setCurrentExercise({
          ...exercise,
          sets: [savedSet],
          notes: { expected: '', actual: '' },
          restingTime: DEFAULT_RESTING_TIME,
        })
      }

      setSelectedSessionDay({
        ...sessionDay,
        instructions: savedInstructions,
        workout: savedWorkout,
      })
    } catch {
      showErrorMsg(t('messages.error.addExercise'))
    }
  }

  const onDeleteExercise = async (exercise: Exercise) => {
    try {
      const newExercises = sessionDay.instructions.exercises.filter(
        (e) => e.exerciseId !== exercise.exerciseId
      )
      const newInstructions = {
        ...sessionDay.instructions,
        exercises: newExercises,
      }
      const newWorkout = {
        ...sessionDay.workout,
        exercises: sessionDay.workout.exercises.filter(
          (e) => e.exerciseId !== exercise.exerciseId
        ),
      }
      const promises = [
        saveNewInstructions(newInstructions),
        saveWorkout(newWorkout),
      ]
      const [savedInstructions, savedWorkout] = await Promise.all(promises)
      setSelectedSessionDay({
        ...sessionDay,
        instructions: savedInstructions,
        workout: savedWorkout,
      })
    } catch {
      showErrorMsg(t('messages.error.deleteExercise'))
    }
  }

  const onReorderExercises = (exercises: Exercise[]) => {
    console.log('exercises', exercises)
  }

  const resultsMsg = !exerciseFilter.searchValue
    ? t('workout.mostPopularExercises')
    : t('workout.exercisesFound', { count: filteredExerciseResults.length })

  const handleOpenChange = useCallback(
    (exerciseId: string, openToSet: boolean) => {
      setOpenExercises((prev) => {
        const newSet = new Set(prev)
        if (openToSet) {
          newSet.add(exerciseId)
        } else {
          newSet.delete(exerciseId)
        }
        return newSet
      })
    },
    []
  )

  const toggleExpandAll = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    if (!sessionDay?.workout?.exercises) return
    const hasOpenExercises = openExercises.size > 0

    if (hasOpenExercises) {
      setOpenExercises(new Set())
    } else {
      setOpenExercises(new Set(allExerciseIds))
    }
  }

  const getWorkoutName = () => {
    const workoutId = sessionDay.instructions.workoutId

    const workout =
      workouts.find((w) => w._id === workoutId) || sessionDay.workout
    return workout?.name
  }

  // Helper function to check if exercise is done
  function isExerciseDone(exercise: ExerciseInstructions) {
    return countingExerciseIsDone(exercise.sets)
  }

  // Helper function to clean set (remove unused RPE/RIR field)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cleanSet = (set: any) => {
    const cleanedSet = { ...set, type: setTypeOf(set) }
    const hasRir = cleanedSet.rir?.actual != null || cleanedSet.rir?.expected != null
    const hasRpe = cleanedSet.rpe?.actual != null || cleanedSet.rpe?.expected != null
    if (hasRir && hasRpe) return cleanedSet
    if (hasRir) delete cleanedSet.rpe
    else if (hasRpe) delete cleanedSet.rir
    return cleanedSet
  }

  // Updates exercise in instructions state
  const updateExerciseInInstructions = (
    exercise: ExerciseInstructions
  ): Instructions => {
    // const isDone = sessionDay.instructions.exercises.every((e) => isExerciseDone(e))
    return {
      ...sessionDay.instructions,
      exercises: sessionDay.instructions.exercises.map((e) =>
        e.exerciseId === exercise.exerciseId ? exercise : e
      ),
      // isDone: isDone,
    }
  }

  // Handles moving to next exercise when current is completed
  const handleMoveToNextExercise = (
    completedExercise: ExerciseInstructions,
    exerciseIndex: number,
    isLastExercise: boolean
  ) => {
    const exercises = sessionDay.instructions.exercises

    const nextExercise = exercises.find((e, index) => {
      const isExerciseDoneValue = isExerciseDone(e)
      return (
        !isExerciseDoneValue && (!isLastExercise ? index > exerciseIndex : true)
      )
      // if last exercise, go back to first exercise
      // if not last exercise, go to next exercise
    })

    if (!nextExercise) return null

    const imageToSet = nextExercise?.image
      ? nextExercise.image
      : sessionDay.workout.exercises.find(
          (e) => e.exerciseId === nextExercise?.exerciseId
        )?.image

    const currentExerciseToSet = {
      ...nextExercise,
      setIndex: 0,
      image: imageToSet,
    }

    handleOpenChange(completedExercise.exerciseId || '', false)
    handleOpenChange(nextExercise?.exerciseId || '', true)

    return currentExerciseToSet
  }

  const openSessionRecap = async () => {
    if (!sessionDay._id) return
    try {
      const recap = await statsService.finish(sessionDay._id)
      setSessionRecap(recap)
      setAlertDialogOptions({
        open: true,
        title: tStats('title'),
        component: 'stats',
        exerciseId: '',
      })
    } catch {
      setSessionRecap(null)
      setAlertDialogOptions({
        open: true,
        title: tStats('title'),
        component: 'stats',
        exerciseId: '',
      })
    }
  }

  const openSavedRecap = async () => {
    if (!sessionDay._id) return
    try {
      setIsLoadingRecap(true)
      const recap = await statsService.getRecap(sessionDay._id)
      setSessionRecap(recap)
      setAlertDialogOptions({
        open: true,
        title: tStats('title'),
        component: 'stats',
        exerciseId: '',
      })
    } catch {
      showErrorMsg(t('messages.error.updateSet'))
    } finally {
      setIsLoadingRecap(false)
    }
  }

  // Handles when all exercises are completed
  const handleAllExercisesCompleted = async (
    savedInstructions: Instructions
  ) => {
    setSelectedSessionDay({
      ...sessionDay,
      instructions: { ...savedInstructions, isFinished: true },
    })

    if (timer) {
      await removeTimer(timer?._id)
    }

    removeCurrentExercise()
  }

  const updateSet = async (
    exercise: ExerciseInstructions,
    setIndex: number,
    isAll: boolean = false,
    clearDoneSpinner = true
  ) => {
    if (!sessionDay._id || !sessionDay.workout.forUserId) {
      showErrorMsg(t('messages.error.updateSet'))
      return
    }
    try {
      if (isAll) {
        const setsToSave = exercise.sets.map((set) => cleanSet(set))
        await Promise.all(
          setsToSave.map(async (set) => {
            await setService.saveSetBySessionIdAndExerciseId(
              sessionDay._id || '',
              exercise.exerciseId,
              set,
              set.setIndex,
              false // isNew - updating existing set
            )
          })
        )
      }

      const setToSave = cleanSet(exercise.sets[setIndex])
      await setService.saveSetBySessionIdAndExerciseId(
        sessionDay._id,
        exercise.exerciseId,
        {
          ...setToSave,
          userId: sessionDay.workout.forUserId || '',
        },
        setIndex,
        false // isNew - updating existing set
      )
      invalidateSets(exercise.exerciseId, sessionDay.workout.forUserId, 20)
    } catch {
      showErrorMsg(t('messages.error.updateSet'))
      return
    } finally {
      if (!clearDoneSpinner) return
      setCurrUpdatedExerciseSettings({
        exerciseId: '',
        setIndex: -1,
      })
    }
  }

  // Updates exercise values (reps, weight, RPE/RIR) and saves instructions
  const updateExercise = async (
    exercise: ExerciseInstructions,
    setIndex: number,
    showDoneSpinner = true
  ) => {
    if (!sessionDay._id || !sessionDay.workout.forUserId) {
      showErrorMsg(t('messages.error.updateSet'))
      return
    }

    const originalInstructions = sessionDay.instructions
    const newInstructions = updateExerciseInInstructions(exercise)

    if (!getIsStringifySame(originalInstructions, newInstructions)) {
      setSelectedSessionDay({
        ...sessionDay,
        instructions: { ...newInstructions },
      })
    }
    updateTimerRestMark(exercise.exerciseId, setIndex, exercise.sets)

    if (showDoneSpinner) {
      setCurrUpdatedExerciseSettings({
        exerciseId: exercise.exerciseId,
        setIndex,
      })
    }

    try {
      // Save instructions to backend
      const savedInstructions = await saveNewInstructions(newInstructions)
      if (savedInstructions) {
        // setSelectedSessionDay({
        //   ...sessionDay,
        //   instructions: savedInstructions,
        // })
      }

      // Save the updated set values to backend
      const exerciseIndex = newInstructions.exercises.findIndex(
        (e) => e.exerciseId === exercise.exerciseId
      )
      if (exerciseIndex !== -1) {
        await updateSet(exercise, setIndex, false, showDoneSpinner)

        invalidateSets(exercise.exerciseId, sessionDay.workout.forUserId, 20)
      }
    } catch {
      // Rollback on error
      setSelectedSessionDay({
        ...sessionDay,
        instructions: originalInstructions,
      })
      showErrorMsg(t('messages.error.updateSet'))
    } finally {
      if (showDoneSpinner) {
        setCurrUpdatedExerciseSettings({
          exerciseId: '',
          setIndex: -1,
        })
      }
    }
  }

  const reorderSets = async (exercise: ExerciseInstructions) => {
    if (!sessionDay._id || !sessionDay.workout.forUserId) {
      showErrorMsg(t('messages.error.updateSet'))
      return
    }

    const originalInstructions = sessionDay.instructions
    const newInstructions = updateExerciseInInstructions(exercise)
    setSelectedSessionDay({
      ...sessionDay,
      instructions: { ...newInstructions },
    })

    try {
      await saveNewInstructions(newInstructions)
      await setService.removeSetsBySessionIdAndExerciseId(
        sessionDay._id,
        exercise.exerciseId
      )
      const userId = sessionDay.workout.forUserId
      await setService.saveSets(
        exercise.sets.map((set, index) => ({
          ...cleanSet(set),
          sessionId: sessionDay._id,
          userId,
          exerciseId: exercise.exerciseId,
          setNumber: index + 1,
        }))
      )
      invalidateSets(exercise.exerciseId, userId, 20)
    } catch {
      setSelectedSessionDay({
        ...sessionDay,
        instructions: originalInstructions,
      })
      showErrorMsg(t('messages.error.updateSet'))
    }
  }

  // Adds a new set to an exercise
  const addSet = async (
    exercise: ExerciseInstructions,
    setIndex: number
  ): Promise<void> => {
    if (!sessionDay._id || !sessionDay.workout.forUserId) {
      showErrorMsg(t('messages.error.updateSet'))
      return
    }

    const originalInstructions = sessionDay.instructions
    const newInstructions = updateExerciseInInstructions(exercise)

    // Update state immediately
    setSelectedSessionDay({
      ...sessionDay,
      instructions: { ...newInstructions },
    })

    try {
      const setToSave = cleanSet(exercise.sets[setIndex])
      const savedSet = await setService.saveSetBySessionIdAndExerciseId(
        sessionDay._id,
        exercise.exerciseId,
        {
          ...setToSave,
          userId: sessionDay.workout.forUserId || '',
          setNumber: setIndex + 1,
        },
        setIndex,
        true
      )
      const setId = savedSet?._id ? String(savedSet._id) : undefined
      const instructionsWithSetId = setId
        ? {
            ...newInstructions,
            exercises: newInstructions.exercises.map((item) =>
              item.exerciseId === exercise.exerciseId
                ? {
                    ...item,
                    sets: item.sets.map((set, index) =>
                      index === setIndex
                        ? { ...set, setId, setNumber: index + 1 }
                        : set
                    ),
                  }
                : item
            ),
          }
        : newInstructions
      if (setId) {
        setSelectedSessionDay({
          ...sessionDay,
          instructions: instructionsWithSetId,
        })
      }

      const savedInstructions = await saveNewInstructions(instructionsWithSetId)
      if (savedInstructions) {
        setSelectedSessionDay({
          ...sessionDay,
          instructions: savedInstructions,
        })
      }
      invalidateSets(exercise.exerciseId, sessionDay.workout.forUserId, 20)
    } catch {
      // Rollback on error
      setSelectedSessionDay({
        ...sessionDay,
        instructions: originalInstructions,
      })
      showErrorMsg(t('messages.error.updateSet'))
    }
  }

  // Removes a set from an exercise
  const removeSet = async (
    exercise: ExerciseInstructions,
    setIndex: number,
    setId?: string
  ): Promise<void> => {
    if (!sessionDay._id || !sessionDay.workout.forUserId) {
      showErrorMsg(t('messages.error.updateSet'))
      return
    }

    const originalInstructions = sessionDay.instructions
    const newInstructions = updateExerciseInInstructions(exercise)

    // Update state immediately
    setSelectedSessionDay({
      ...sessionDay,
      instructions: { ...newInstructions },
    })

    try {
      if (setId) {
        await setService.removeSetById(
          setId,
          exercise.sets.map((set) => set.setId || '')
        )
      } else {
        await setService.removeSetBySessionIdAndExerciseId(
          sessionDay._id,
          exercise.exerciseId,
          setIndex,
          exercise.sets.map((set) => set.setId || '')
        )
      }

      // Save instructions to backend
      const savedInstructions = await saveNewInstructions(newInstructions)
      if (savedInstructions) {
        setSelectedSessionDay({
          ...sessionDay,
          instructions: savedInstructions,
        })
      }
      invalidateSets(exercise.exerciseId, sessionDay.workout.forUserId, 20)
    } catch {
      // Rollback on error
      setSelectedSessionDay({
        ...sessionDay,
        instructions: originalInstructions,
      })
      showErrorMsg(t('messages.error.updateSet'))
    }
  }

  // Marks a set as done and handles timer/exercise completion
  const markSetAsDone = async (
    exercise: ExerciseInstructions,
    setIndex: number,
    isAll?: boolean
  ): Promise<void> => {
    if (!sessionDay._id || !sessionDay.workout.forUserId) {
      showErrorMsg(t('messages.error.updateSet'))
      return
    }

    const originalInstructions = sessionDay.instructions
    const newInstructions = updateExerciseInInstructions(exercise)
    const exerciseIndex = newInstructions.exercises.findIndex(
      (e) => e.exerciseId === exercise.exerciseId
    )

    if (!exercise.sets[setIndex].isDone) {
      newInstructions.isFinished = false
    }

    const isExerciseDoneValue = isExerciseDone(exercise)
    // const newMarkValue = exercise.sets[setIndex].isDone
    // Check if all exercises are done
    const isAllExercisesDone = newInstructions.exercises.every(
      (e: ExerciseInstructions) =>
        e.exerciseId === exercise.exerciseId
          ? isExerciseDoneValue
          : isExerciseDone(e)
    )
    // When there is an interaction with state of set isDone, make sure that
    // if exercise is not done, or all exercises are not done, make sure isFinished is false
    if (!isExerciseDoneValue || !isAllExercisesDone) {
      newInstructions.isFinished = false
    }

    // Update state immediately
    setSelectedSessionDay({
      ...sessionDay,
      instructions: newInstructions,
    })

    try {
      let promises = []
      promises.push(saveNewInstructions(newInstructions))

      const currentExerciseToSet = { ...exercise, setIndex }
      // Check if exercise is done
      if (isExerciseDoneValue) {
        const isLastExercise =
          exerciseIndex === sessionDay.instructions.exercises.length - 1

        const nextExercise = handleMoveToNextExercise(
          exercise,
          exerciseIndex,
          isLastExercise
        )
        const rest = restOf(exercise.sets[setIndex] || {}, exercise.restingTime)
        const restMark = {
          restMarkSets: exercise.sets,
          restMarkIndex: setIndex,
          restMarkExerciseId: exercise.exerciseId,
        }
        if (nextExercise) {
          setCurrentExercise({ ...nextExercise, restingTime: rest, ...restMark })
          await setTimer({
            currentExercise: { ...nextExercise, restingTime: rest, ...restMark },
            startTime: new Date().getTime(),
          })
        }
      } else {
        // Just update timer for current exercise
        const rest = restOf(exercise.sets[setIndex] || {}, exercise.restingTime)
        const withRest = {
          ...currentExerciseToSet,
          restingTime: rest,
          restMarkSets: exercise.sets,
          restMarkIndex: setIndex,
          restMarkExerciseId: exercise.exerciseId,
        }
        setCurrentExercise(withRest)

        await setTimer({
          currentExercise: withRest,
          startTime: new Date().getTime(),
        })
      }
      if (isAll) {
        const setsToSave = exercise.sets.map((set) => cleanSet(set))
        promises = promises.concat(
          setsToSave.map((set, idx) => {
            return setService.saveSetBySessionIdAndExerciseId(
              sessionDay._id || '',
              exercise.exerciseId,
              set,
              idx,
              false // isNew - updating existing set
            )
          })
        )
      } else {
        const setToSave = cleanSet(exercise.sets[setIndex])

        promises = promises.concat(
          setService.saveSetBySessionIdAndExerciseId(
            sessionDay._id,
            exercise.exerciseId,
            {
              ...setToSave,
              userId: sessionDay.workout.forUserId || '',
            },
            setIndex,
            false // isNew
          )
        )
      }

      await Promise.all(promises)

      if (exercise.sets[setIndex].isDone) {
        await statsService.openFrame(sessionDay._id)
      }

      if (isExerciseDoneValue) {
        handleOpenChange(exercise.exerciseId, false)
      }
      if (isAllExercisesDone) {
        await handleAllExercisesCompleted({
          ...newInstructions,
          isFinished: true,
        })
        setTimeout(() => {
          smoothScroll()
        }, 250)
        // setTimeout(async () => {}, 500)
        await openSessionRecap()
      }

      invalidateSets(exercise.exerciseId, sessionDay.workout.forUserId, 20)
    } catch {
      // Rollback on error
      setSelectedSessionDay({
        ...sessionDay,
        instructions: originalInstructions,
      })
      showErrorMsg(t('messages.error.updateSet'))
    }
  }

  async function saveNewInstructions(newInstructions: Instructions) {
    try {
      setIsLoading(true)
      const savedInstructions = await instructionsService.save(newInstructions)
      return savedInstructions
    } catch {
      showErrorMsg(t('messages.error.updateSet'))
    } finally {
      setIsLoading(false)
    }
  }

  async function deleteSession() {
    try {
      if (!sessionDay._id)
        return showErrorMsg(t('messages.error.deleteSession'))
      setIsLoading(true)
      await removeSessionDay(sessionDay._id)
      if (timer?._id) await removeTimer(timer?._id)
      updateSessionDay()
      closeAlertDialog()
    } catch {
      showErrorMsg(t('messages.error.deleteSession'))
    } finally {
      setIsLoading(false)
    }
  }

  function closeAlertDialog() {
    setAlertDialogOptions({
      open: false,
      title: '',
      component: null,
      exerciseId: '',
    })
  }

  function getIsStringifySame(
    originalInstructions: Instructions,
    newInstructions: Instructions
  ) {
    return (
      JSON.stringify(originalInstructions) === JSON.stringify(newInstructions)
    )
  }

  function closeSlideDialog() {
    setSlideDialogOptions({
      open: false,
      title: '',
      component: null,
      type: null,
    })
    setExerciseFilter({
      searchValue: '',
      muscleGroupValue: 'All',
      equipmentValue: 'All',
    })
  }

  function getSlideDialogComponent() {
    const type = slideDialogOptions.type
    switch (type) {
      case 'edit':
        return (
          <ExercisesStage
            workout={sessionDay.workout}
            exerciseFilter={exerciseFilter}
            exerciseResults={filteredExerciseResults}
            onExerciseFilterChange={onExerciseFilterChange}
            onAddExercise={onAddExercise}
            onDeleteExercise={onDeleteExercise}
            onReorderExercises={onReorderExercises}
            resultsMsg={resultsMsg}
          />
        )
      case 'details':
        return (
          <RoutineDetails
            workout={sessionDay.workout}
            onChanged={updateSessionDay}
          />
        )

      default:
        return null
        break
    }
    return null
  }

  function openExerciseDialog() {
    setSlideDialogOptions({
      open: true,
      title: t('workout.addExercise'),
      component: null,
      type: 'edit',
    })
  }
  const onOpenWorkoutDetails = () => {
    setSlideDialogOptions({
      open: true,
      title: t('workout.workoutDetails'),
      component: <RoutineDetails workout={sessionDay.workout} />,
      type: 'details',
    })
  }
  const getAlertDialogComponent = () => {
    if (alertDialogOptions.component === 'stats') {
      return (
        <SessionStats
          recap={sessionRecap}
          instructionsType={sessionDay.instructions.type}
          workoutId={sessionDay.instructions.workoutId}
          workoutName={getWorkoutName() || sessionDay.workout.name}
          exercises={sessionDay.workout.exercises}
          forUserId={sessionDay.workout.forUserId}
        />
      )
    }
    if (alertDialogOptions.component === 'delete')
      return (
        <div className='modal-delete-workout-container'>
          <Typography variant='h6'>
            {t('workout.deleteWorkoutConfirm')}
          </Typography>
          <DialogActions>
            <CustomButton
              text={t('common.cancel')}
              fullWidth
              onClick={closeAlertDialog}
              className={`${prefs.favoriteColor}`}
            />
            <CustomButton
              text={t('common.delete')}
              fullWidth
              onClick={deleteSession}
              className={`${prefs.favoriteColor} delete-account-button`}
            />
          </DialogActions>
        </div>
      )
  }

  const onWorkoutDone = async (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.stopPropagation()
    try {
      const newInstructions = {
        ...sessionDay.instructions,
        isFinished: true,
      }
      setSelectedSessionDay({
        ...sessionDay,
        instructions: newInstructions,
      })
      smoothScroll()
      if (timer) {
        await removeTimer(timer._id)
      }
      removeCurrentExercise()
      await saveNewInstructions(newInstructions)
      await openSessionRecap()
    } catch {
      showErrorMsg(t('messages.error.updateSet'))
    }
  }

  const sessionMenuOptions: DropdownOption[] = [
    ...(sessionDay.instructions.isFinished ||
    sessionDay.statsId ||
    sessionDay.instructions.exercises.find((e) => e.sets.some((s) => s.isDone))
      ? [
          {
            title: tStats('openStats'),
            icon: <BarChartIcon />,
            onClick: () => {
              openSavedRecap()
            },
          },
        ]
      : [
          {
            title: t('workout.finishWorkout'),
            icon: <CheckIcon />,
            onClick: () => {
              onWorkoutDone()
            },
          },
        ]),
    {
      title: t('workout.deleteWorkout'),
      icon: <DeleteIcon />,
      onClick: () => {
        setAlertDialogOptions({
          open: true,
          title: t('workout.deleteWorkout'),
          component: 'delete',
          exerciseId: '',
        })
      },
    },
  ]

  return (
    <>
      <div className='workout-container'>
        <FillProgress
          value={percentageDone}
          className='workout-fill-progress'
        >
          <div
            className={`workout-header-container subtle-bg ${
              prefs.isDarkMode ? 'dark-mode' : ''
            } ${isAllExercisesDone ? 'finished' : ''}`}
            onClick={onOpenWorkoutDetails}
          >
            <div className='workout-name-container'>
              {/* <CircleIcon color={isAllExercisesDone ? 'success' : 'error'} /> */}
              <Typography
                variant='h5'
                className='bold-header'
              >
                {getWorkoutName()}{' '}
              </Typography>
              <InstructionsTypeBadge type={sessionDay.instructions.type} />
            </div>
            <div
              className='actions-container'
              onClick={(e) => e.stopPropagation()}
            >
              {' '}
              <CustomOptionsMenu
                options={sessionMenuOptions}
                isLoading={isLoadingRecap}
                triggerElement={
                  <CustomButton
                    isIcon={true}
                    icon={<MoreHorizIcon />}
                    variant='flat'
                  />
                }
              />
              <SessionChatButton
                workoutId={sessionDay.workoutId || sessionDay.workout?._id}
                workoutName={sessionDay.workout?.name || ''}
                role={sessionChatRole}
                ownerUserId={sessionDay.workout?.forUserId}
              />
              <CustomButton
                icon={
                  hasOpenExercises ? <ExpandLessIcon /> : <ExpandMoreIcon />
                }
                onClick={toggleExpandAll}
                isIcon={true}
                tooltipTitle={
                  hasOpenExercises
                    ? t('workout.collapseAll')
                    : t('workout.expandAll')
                }
                variant='flat'
              />
            </div>
            <div className='muscles-container'>
              <BodyPartBadges
                bodyParts={getWorkoutMuscles(sessionDay.workout)}
                size='m'
              />
            </div>
          </div>
        </FillProgress>
        {/* <Divider className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`} /> */}
        {/* <CustomButton text="Add Exercise" icon={<AddIcon />} /> */}
        <div className='exercises-container'>
          {sessionDay.instructions.exercises.map((exercise) => {
            const isOpen = openExercises.has(exercise.exerciseId)

            let workoutExercise = sessionDay.workout?.exercises?.find(
              (e) => e.exerciseId === exercise.exerciseId
            )

            if (!workoutExercise) {
              workoutExercise = {
                equipments: exercise.equipments || [],
                name: exercise.name || '',
                muscleGroups: exercise.muscleGroups || [],
                image: exercise.image || '',
                exerciseId: exercise.exerciseId,
              }
            }

            return (
              <ExerciseCard
                key={`${exercise.exerciseId}-${sessionDay._id}`}
                exercise={workoutExercise as Exercise}
                updateExercise={updateExercise}
                addSet={addSet}
                removeSet={removeSet}
                markSetAsDone={markSetAsDone}
                reorderSets={reorderSets}
                instructions={sessionDay.instructions}
                exerciseInstructions={exercise}
                workoutName={sessionDay.workout.name}
                isOpen={isOpen}
                onOpenChange={() =>
                  handleOpenChange(exercise.exerciseId, !isOpen)
                }
                forUserId={sessionDay.workout.forUserId}
              />
            )
          })}
        </div>
        {!hideActions && (
          <div className='buttons-container'>
            <CustomButton
              text={t('workout.addExercise')}
              icon={<AddIcon />}
              fullWidth
              onClick={openExerciseDialog}
            />
            <Divider
              className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`}
              orientation='vertical'
              flexItem={true}
            />
            <CustomButton
              text={t('workout.finishWorkout')}
              icon={<CheckIcon />}
              fullWidth
              disabled={!timer}
              onClick={onWorkoutDone}
            />
          </div>
        )}
      </div>
      <SlideDialog
        open={slideDialogOptions.open}
        onClose={closeSlideDialog}
        title={slideDialogOptions.title}
        component={getSlideDialogComponent() as React.ReactElement}
        type='full'
      />
      <CustomAlertDialog
        open={alertDialogOptions.open}
        onClose={closeAlertDialog}
        title={alertDialogOptions.title}
        type={alertDialogOptions.component === 'stats' ? 'large' : 'small'}
      >
        {getAlertDialogComponent()}
      </CustomAlertDialog>
    </>
  )
}
