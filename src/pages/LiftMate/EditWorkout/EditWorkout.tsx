import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { RootState } from '../../../store/store'
import debounce from 'lodash/debounce'
import { Workout } from '../../../types/workout/Workout'
import { workoutService } from '../../../services/workout/workout.service'
import { Exercise } from '../../../types/exercise/Exercise'
import {
  showErrorMsg,
  showSuccessMsg,
} from '../../../services/event-bus.service'
import {
  exerciseSearch,
  getMostPopularExercises,
  filterExercises,
} from '../../../services/exersice-search/exersice-search'
import {
  loadWorkouts,
  saveWorkout,
} from '../../../store/actions/workout.action'
import { Instructions } from '../../../types/instructions/Instructions'
import { instructionsService } from '../../../services/instructions/instructions.service'
import { setTypeOf } from '../../../services/set/set-type'
import { WeekNumberStatus } from '../../../types/weekNumberStatus/WeekNumberStatus'

import { NameExercises } from './NameExercises'
import { ScrollHint } from '../../../components/ScrollHint/ScrollHint'

import { ExerciseInstructions } from '../../../types/exercise/ExerciseInstructions'
import { ExerciseFilter } from '../../../types/exerciseFilter/ExerciseFilter'
import { ExpectedActual } from '../../../types/expectedActual/ExpectedActual'
// import { useKeyboardHeight } from '../../../hooks/useKeyboardHeight'
import { DEFAULT_RESTING_TIME } from '../../../assets/config/times'

interface EditWorkoutProps {
  selectedWorkout?: Workout | null
  forUserId?: string
  skipStoreReload?: boolean
  closeDialog: () => void
}

export function EditWorkout({
  selectedWorkout,
  forUserId,
  skipStoreReload = false,
  closeDialog,
}: EditWorkoutProps) {
  const { t } = useTranslation()
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs
  )

  const user = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.user
  )

  const traineeUser = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.traineeUser
  )

  const [workout, setWorkout] = useState<Workout>(
    selectedWorkout || workoutService.getEmptyWorkout()
  )

  const [instructions, setInstructions] = useState<Instructions>(
    instructionsService.getEmptyInstructions()
  )

  const [weeksStatus, setWeeksStatus] = useState<WeekNumberStatus[]>([])
  const [isLoading, setLoading] = useState(Boolean(selectedWorkout?._id))
  const didResolveWeek = useRef(!selectedWorkout?._id)
  const [instructionsFilter, setInstructionsFilter] = useState({
    weekNumber: 1,
    forUserId:
      forUserId || workout.forUserId || traineeUser?._id || user?._id || '',
    workoutId: workout._id || '',
  })

  const [exerciseFilter, setExerciseFilter] = useState<ExerciseFilter>(
    workoutService.getEmptyExerciseFilter()
  )
  const [exerciseResults, setExerciseResults] = useState<Exercise[]>(() =>
    getMostPopularExercises()
  )
  const skipInitialSearch = useRef(true)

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
      const results = await exerciseSearch(exerciseFilter)
      setExerciseResults(results)
    } catch {
      showErrorMsg(t('messages.error.search'))
      setExerciseResults([])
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

  const getWorkoutInstructions = useCallback(async () => {
    try {
      if (!workout._id || (!user?._id && !traineeUser?._id)) return

      const requestedWeek = instructionsFilter.weekNumber
      if (!didResolveWeek.current || instructions.weekNumber !== requestedWeek) {
        setLoading(true)
      }

      let weekToLoad = requestedWeek
      if (!didResolveWeek.current) {
        const statuses = await instructionsService.getWeekNumberDone(workout._id)
        setWeeksStatus(statuses)
        weekToLoad = statuses[statuses.length - 1]?.weekNumber || 1
        if (weekToLoad !== requestedWeek) {
          didResolveWeek.current = true
          setInstructionsFilter((prev) =>
            prev.weekNumber === weekToLoad
              ? prev
              : { ...prev, weekNumber: weekToLoad }
          )
          return
        }
      }

      const loadedInstructions = await instructionsService.getByWorkoutId({
        ...instructionsFilter,
        weekNumber: weekToLoad,
      })

      if (didResolveWeek.current) {
        const statuses = await instructionsService.getWeekNumberDone(workout._id)
        setWeeksStatus(statuses)
      }

      setInstructions(loadedInstructions)
      didResolveWeek.current = true
      setLoading(false)
    } catch {
      showErrorMsg(t('messages.error.getWorkoutInstructions'))
      didResolveWeek.current = true
      setLoading(false)
    }
  }, [workout._id, instructionsFilter, user?._id, traineeUser?._id])

  useEffect(() => {
    if (!weeksStatus || weeksStatus.length === 0) return

    const latestWeekNumber =
      weeksStatus[weeksStatus.length - 1]?.weekNumber || 1
    let weekToSet = latestWeekNumber
    if (weeksStatus[latestWeekNumber - 1]?.isDone)
      // weekToSet = latestWeekNumber + 1
      weekToSet = latestWeekNumber
    setInstructionsFilter((prev) =>
      prev.weekNumber === weekToSet ? prev : { ...prev, weekNumber: weekToSet }
    )
  }, [weeksStatus.length])

  useEffect(() => {
    latestHandleSearchRef.current = handleSearch
  }, [handleSearch])

  useEffect(() => {
    if (skipInitialSearch.current) {
      skipInitialSearch.current = false
      return
    }
    debouncedRunSearch()
  }, [
    exerciseFilter.searchValue,
    exerciseFilter.muscleGroupValue,
    exerciseFilter.equipmentValue,
    debouncedRunSearch,
  ])

  useEffect(() => {
    return () => debouncedRunSearch.cancel()
  }, [debouncedRunSearch])

  useEffect(() => {
    getWorkoutInstructions()
  }, [getWorkoutInstructions])

  const onNameChange = (name: string) => {
    setWorkout({ ...workout, name })
  }

  const onAddExercise = (exercise: Exercise) => {
    const exerciseIndex = workout.exercises.findIndex(
      (e) => e.exerciseId === exercise.exerciseId
    )

    const newExercises =
      exerciseIndex === -1
        ? [
            ...workout.exercises,
            { ...exercise, details: workoutService.getEmptyExerciseDetail() },
          ]
        : workout.exercises.filter((e) => e.exerciseId !== exercise.exerciseId)

    const notes = instructionsService.getEmptyExpectedActual('notes')

    const sets = Array.from({ length: 3 }, () =>
      instructionsService.getEmptySet()
    )

    const instructionsExercises = newExercises.map((exercise) => {
      const existingExercise = instructions.exercises.find(
        (e) => e.exerciseId === exercise.exerciseId
      )
      if (existingExercise) {
        return existingExercise
      }
      return {
        exerciseId: exercise.exerciseId,
        sets,
        notes: (notes || { expected: '', actual: '' }) as {
          expected: string
          actual: string
        },
        restingTime: DEFAULT_RESTING_TIME,
      }
    })

    setInstructions((prev) => ({
      ...prev,
      exercises: instructionsExercises,
    }))

    setWorkout({ ...workout, exercises: newExercises as Exercise[] })
  }

  const onExerciseFilterChange = (exerciseFilter: ExerciseFilter) => {
    setExerciseFilter(exerciseFilter)
  }

  const onDeleteExercise = (exercise: Exercise) => {
    const newExercises = workout.exercises.filter(
      (e) => e.exerciseId !== exercise.exerciseId
    )
    setWorkout({ ...workout, exercises: newExercises })
    setInstructions((prev) => ({
      ...prev,
      exercises: prev.exercises.filter(
        (e) => e.exerciseId !== exercise.exerciseId
      ),
    }))
    showSuccessMsg(t('messages.success.deleteExercise'))
  }

  const onReorderExercises = (exercises: Exercise[]) => {
    setWorkout({ ...workout, exercises })

    const reOrderedExercisesInstructions = exercises.map((exercise) => ({
      ...(instructions.exercises.find(
        (e) => e.exerciseId === exercise.exerciseId
      ) as ExerciseInstructions),
    }))
    setInstructions((prev) => ({
      ...prev,
      exercises: reOrderedExercisesInstructions,
    }))
  }

  const onChangeExercise = (oldExercise: Exercise, newExercise: Exercise) => {
    const updatedExercises = workout.exercises.map((exercise) =>
      exercise.exerciseId === oldExercise.exerciseId
        ? {
            ...newExercise,
            details: exercise.details,
          }
        : exercise
    )

    setWorkout({ ...workout, exercises: updatedExercises })

    setInstructions((prev) => ({
      ...prev,
      exercises: prev.exercises.map((exercise) =>
        exercise.exerciseId === oldExercise.exerciseId
          ? { ...exercise, exerciseId: newExercise.exerciseId }
          : exercise
      ),
    }))
  }

  const onSwitchRpeRir = (exerciseId: string, value: 'rpe' | 'rir') => {
    const exerciseInstructionToUpdate = instructions.exercises.find(
      (e) => e.exerciseId === exerciseId
    )

    const exerciseIndex = instructions.exercises.findIndex(
      (e) => e.exerciseId === exerciseId
    )
    if (!exerciseInstructionToUpdate) return

    const newExerciseInstruction = { ...exerciseInstructionToUpdate }

    if (value === 'rpe') {
      newExerciseInstruction.sets = newExerciseInstruction.sets.map((set) => {
        // Create a new set object without rir, but with rpe
        const { rir, ...setWithoutRir } = set
        return {
          ...setWithoutRir,
          rpe: {
            expected: 8,
            actual: 8,
          } as ExpectedActual<number>,
        }
      })
    }
    if (value === 'rir') {
      newExerciseInstruction.sets = newExerciseInstruction.sets.map((set) => {
        // Create a new set object without rpe, but with rir
        const { rpe, ...setWithoutRpe } = set
        return {
          ...setWithoutRpe,
          rir: {
            expected: 2,
            actual: 2,
          } as ExpectedActual<number>,
        }
      })
    }

    const newExercises = [...instructions.exercises]
    newExercises[exerciseIndex] = newExerciseInstruction

    setInstructions({
      ...instructions,
      exercises: newExercises,
    })
  }

  function modifyInstructionsForSave(instructions: Instructions) {
    const keepDuringWorkout = (instructions.doneTimes ?? 0) > 0
    const modifiedExercises = instructions.exercises.map((exercise) => {
      const newSets = exercise.sets.map((set) => {
        const nextSet = {
          ...set,
          reps: {
            ...set.reps,
            expected: set.reps.actual,
          },
          weight: {
            ...set.weight,
            expected: set.weight.actual,
          },
          ...(set.rpe && {
            rpe: {
              ...set.rpe,
              expected: set.rpe.actual,
            },
          }),
          ...(set.rir && {
            rir: {
              ...set.rir,
              expected: set.rir.actual,
            },
          }),
          type: {
            expected: setTypeOf(set, 'actual'),
            actual: setTypeOf(set, 'actual'),
          },
        }
        if (!keepDuringWorkout) delete nextSet.isDuringWorkout
        return nextSet
      })
      return {
        ...exercise,
        withoutExpected: false,
        notes: {
          ...(exercise.notes || { expected: '', actual: '' }),
          actual: '',
        },
        sets: newSets,
      }
    })

    return {
      ...instructions,
      exercises: modifiedExercises,
    }
  }

  const onFinish = async (isClose: boolean = true) => {
    const ownerUserId =
      forUserId || workout.forUserId || traineeUser?._id || user?._id
    const workoutToSave = {
      ...workout,
      forUserId: ownerUserId,
    }

    if (!workoutToSave.name) {
      workoutToSave.name = t('workout.untitledWorkout')
    }

    const instructionsToSave = modifyInstructionsForSave(instructions)

    try {
      setLoading(true)
      const savedWorkout = await saveWorkout(
        workoutToSave,
        instructionsToSave.timesPerWeek
      )
      instructionsToSave.workoutId = savedWorkout._id
      await instructionsService.save({
        ...instructionsToSave,
      })
      const statuses = await instructionsService.getWeekNumberDone(
        savedWorkout._id
      )
      if (!skipStoreReload) {
        await loadWorkouts({
          forUserId: ownerUserId || '',
        })
      }

      setWeeksStatus(statuses)
      showSuccessMsg(t('messages.success.saveWorkout'))
    } catch {
      showErrorMsg(t('messages.error.saveWorkout'))
    } finally {
      setLoading(false)
      if (isClose) {
        closeDialog()
      }
    }
  }

  return (
    <div
      className={`edit-workout-container ${
        prefs.isDarkMode ? 'dark-mode' : ''
      }`}
    >
      <ScrollHint position='top' justify='start' variant='strong' />
      <ScrollHint position='bottom' justify='end' variant='strong' />
      <NameExercises
        workout={workout}
        onNameChange={onNameChange}
        exerciseFilter={exerciseFilter}
        exerciseResults={filteredExerciseResults}
        onExerciseFilterChange={onExerciseFilterChange}
        onAddExercise={onAddExercise}
        onDeleteExercise={onDeleteExercise}
        onReorderExercises={onReorderExercises}
        instructions={instructions}
        weeksStatus={weeksStatus}
        instructionsFilter={instructionsFilter}
        onInstructionsFilterChange={setInstructionsFilter}
        setInstructions={setInstructions}
        onSwitchRpeRir={onSwitchRpeRir}
        onChangeExercise={onChangeExercise}
        onSaveWorkout={(isClose?: boolean) => onFinish(isClose)}
        isLoading={isLoading}
      />
    </div>
  )
}
