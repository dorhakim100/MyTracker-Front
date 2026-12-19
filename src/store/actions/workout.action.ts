import { workoutService } from '../../services/workout/workout.service'
import { store } from '../store'
import {
  SET_WORKOUTS,
  // SET_WORKOUT,
  ADD_WORKOUT,
  UPDATE_WORKOUT,
  REMOVE_WORKOUT,
  SET_SELECTED_SESSION_DAY,
  REMOVE_SESSION_DAY,
  REMOVE_CURRENT_EXERCISE,
  SET_CURRENT_EXERCISE,
  REMOVE_TIMER,
  SET_TIMER,
  REMOVE_TODAY_SESSION_DAY,
  SET_TODAY_SESSION_DAY,
  SET_CURR_UPDATED_EXERCISE_SETTINGS,
} from '../reducers/workout.reducer'
import { Workout } from '../../types/workout/Workout'
import { WorkoutFilter } from '../../types/workoutFilter/WorkoutFilter'
import { User } from '../../types/user/User'
import { SessionDay } from '../../types/workout/SessionDay'
import { sessionService } from '../../services/session/session.service'
import { ExerciseInstructions } from '../../types/exercise/ExerciseInstructions'
import type { CurrUpdatedExerciseSettings } from '../../types/workout/CurrUpdatedExerciseSettings'
import { indexedDbService } from '../../services/indexeddb.service'
import { Timer } from '../../types/timer/Timer'
import { DEFAULT_RESTING_TIME } from '../../assets/config/times'
import { instructionsService } from '../../services/instructions/instructions.service'
import { Instructions } from '../../types/instructions/Instructions'
import { optimisticUpdateUser, setTraineeUser } from './user.actions'
import { getDateFromISO } from '../../services/util.service'

function syncActiveWorkoutsCountFromStore(forUserId?: string) {
  if (!forUserId) return

  const { user, traineeUser } = store.getState().userModule
  const count = store
    .getState()
    .workoutModule.workouts.filter((workout) => workout.isActive).length

  if (user?._id === forUserId) {
    optimisticUpdateUser({ ...user, activeWorkoutsCount: count })
  }

  if (traineeUser?._id === forUserId) {
    setTraineeUser({ ...traineeUser, activeWorkoutsCount: count })
  }
}

export async function loadWorkouts(filter: WorkoutFilter) {
  try {
    const workouts = await workoutService.query(filter)
    store.dispatch({ type: SET_WORKOUTS, workouts })
    return workouts
  } catch (err) {
    throw err
  }
}

export async function loadPastWorkouts(filter: WorkoutFilter) {
  try {
    const pastWorkouts = await workoutService.query(filter)
    const currentActive = store
      .getState()
      .workoutModule.workouts.filter((workout) => workout.isActive)
    const incomingInactive = pastWorkouts.filter(
      (workout: Workout) => !workout.isActive
    )

    store.dispatch({
      type: SET_WORKOUTS,
      workouts: [...currentActive, ...incomingInactive],
    })
    return incomingInactive
  } catch (err) {
    throw err
  }
}

export async function saveWorkout(workout: Workout, timesPerWeek?: number) {
  try {
    const savedWorkout = await workoutService.save(workout)
    const action = workout._id ? UPDATE_WORKOUT : ADD_WORKOUT
    store.dispatch({
      type: action,
      workout: {
        ...savedWorkout,
        isNewInstructions: true,
        timesPerWeek,
        doneTimes: 0,
      },
    })
    syncActiveWorkoutsCountFromStore(savedWorkout.forUserId)
    return savedWorkout
  } catch (err) {
    throw err
  }
}

function duplicateInstructionsData(
  instructions: Instructions,
  savedWorkoutId: string
): Instructions {
  return {
    ...instructions,
    _id: undefined,
    workoutId: savedWorkoutId,
    weekNumber: 1,
    doneTimes: 0,
    isDone: false,
    isFinished: false,
    exercises: instructions.exercises.map((exercise) => ({
      ...exercise,
      sets: exercise.sets.map((set) => ({
        ...set,
        isDone: false,
      })),
    })),
  }
}

export async function duplicateWorkout(
  workout: Workout,
  forUserId: string,
  duplicatedName?: string
): Promise<Workout> {
  let savedWorkout: Workout | null = null

  try {
    const workoutWithoutId = { ...workout }
    delete workoutWithoutId._id

    const workoutToDuplicate = {
      ...workoutWithoutId,
      _id: undefined,
      forUserId,
      isActive: true,
      name: duplicatedName || workout.name,
    } as Workout

    savedWorkout = await workoutService.save(workoutToDuplicate)

    let timesPerWeek: number | undefined
    let weekNumber: number | undefined
    if (workout._id) {
      const weekNumberDoneStatuses =
        await instructionsService.getWeekNumberDone(workout._id)
      const reversedWeekNumberDoneStatuses = weekNumberDoneStatuses.reverse()
      const latestWeekNumberDone = reversedWeekNumberDoneStatuses[0]?.weekNumber
      const weekNumberToSet = latestWeekNumberDone || 1
      const instructions = await instructionsService.getByWorkoutId({
        workoutId: workout._id,
        forUserId: workout.forUserId || forUserId,
        weekNumber: weekNumberToSet,
      })

      if (instructions && savedWorkout && savedWorkout._id) {
        timesPerWeek = instructions.timesPerWeek
        weekNumber = 1
        const duplicatedInstructions = duplicateInstructionsData(
          instructions,
          savedWorkout._id
        )
        await instructionsService.save(duplicatedInstructions)
      }
    }
    if (!savedWorkout) {
      throw new Error('Failed to duplicate workout')
    }

    const workoutToSet: Workout = {
      ...savedWorkout,
      isNewInstructions: true,
      timesPerWeek,
      doneTimes: 0,
      weekNumber,
    }

    const { user, traineeUser } = store.getState().userModule
    const listedUserId = traineeUser?._id || user?._id
    if (listedUserId && workoutToSet.forUserId === listedUserId) {
      store.dispatch({
        type: ADD_WORKOUT,
        workout: workoutToSet,
      })
      syncActiveWorkoutsCountFromStore(workoutToSet.forUserId)
    }

    return workoutToSet
  } catch (err) {
    if (savedWorkout?._id) {
      try {
        await workoutService.remove(savedWorkout._id)
      } catch {
        // best effort cleanup if instructions duplication fails
      }
    }
    throw err
  }
}

export async function removeWorkout(workoutId: string) {
  try {
    const workoutToRemove = store
      .getState()
      .workoutModule.workouts.find((workout) => workout._id === workoutId)
    await workoutService.remove(workoutId)
    store.dispatch({ type: REMOVE_WORKOUT, workoutId })
    syncActiveWorkoutsCountFromStore(workoutToRemove?.forUserId)
  } catch (err) {
    throw err
  }
}

export async function toggleActivateWorkout(workout: Workout) {
  try {
    workout.isActive = !workout.isActive
    const savedWorkout = await workoutService.save(workout)
    store.dispatch({ type: UPDATE_WORKOUT, workout: savedWorkout })
    syncActiveWorkoutsCountFromStore(savedWorkout.forUserId)
  } catch (err) {
    throw err
  }
}

export async function handleSessionDayChange(dateToCheck: string, user: User) {
  try {
    const filter = {
      date: dateToCheck,
      userId: user._id,
    }

    if (!user) return
    const res = await sessionService.query(filter)

    return res
  } catch (err) {
    throw err
  }
}

export function setSelectedSessionDay(sessionDay: SessionDay) {
  store.dispatch({
    type: SET_SELECTED_SESSION_DAY,
    sessionDay,
  })

  const today = getDateFromISO(new Date().toISOString())
  const sessionDate = sessionDay?.date ? getDateFromISO(sessionDay.date) : null

  if (sessionDate === today) {
    store.dispatch({
      type: SET_TODAY_SESSION_DAY,
      todaySessionDay: sessionDay,
    })
  }
}

export async function playWorkout(sessionDay: SessionDay, userId: string) {
  try {
    const sessionWithInstructions = await sessionService.playWorkout(
      sessionDay,
      userId
    )

    setSelectedSessionDay(sessionWithInstructions)
    setTodaySessionDay(sessionWithInstructions)

    return sessionWithInstructions
  } catch (err) {
    throw err
  }
}

export async function playEmptyWorkout(userId: string, date?: string) {
  try {
    const session = await sessionService.playEmptyWorkout(userId, date)
    setSelectedSessionDay(session)
    setTodaySessionDay(session)
    return session
  } catch (err) {
    throw err
  }
}
export async function saveSessionDay(sessionDay: SessionDay) {
  try {
    const savedSessionDay = await sessionService.save(sessionDay)
    store.dispatch({
      type: SET_SELECTED_SESSION_DAY,
      sessionDay: savedSessionDay,
    })
  } catch (err) {
    throw err
  }
}

export async function removeSessionDay(sessionDayId: string) {
  try {
    await sessionService.remove(sessionDayId)
    store.dispatch({ type: REMOVE_SESSION_DAY, sessionDayId })
  } catch (err) {
    throw err
  }
}

export function setCurrentExercise(exercise: ExerciseInstructions) {
  store.dispatch({ type: SET_CURRENT_EXERCISE, exercise })
}

export function updateTimerRestMark(
  exerciseId: string,
  setIndex: number,
  sets: ExerciseInstructions['sets']
) {
  const { currentExercise, timer } = store.getState().workoutModule
  if (!currentExercise || currentExercise.restMarkIndex !== setIndex) return
  const ownerId =
    currentExercise.restMarkExerciseId || currentExercise.exerciseId
  if (ownerId !== exerciseId) return

  const nextExercise = {
    ...currentExercise,
    restMarkSets: sets,
    restMarkExerciseId: exerciseId,
  }
  store.dispatch({ type: SET_CURRENT_EXERCISE, exercise: nextExercise })

  if (!timer?.currentExercise) return
  const nextTimer = {
    ...timer,
    currentExercise: {
      ...timer.currentExercise,
      restMarkSets: sets,
      restMarkIndex: setIndex,
      restMarkExerciseId: exerciseId,
    },
  }
  store.dispatch({ type: SET_TIMER, timer: nextTimer })
  if (nextTimer._id) {
    indexedDbService.put('timer', nextTimer).catch(() => undefined)
  }
}

export function removeCurrentExercise() {
  store.dispatch({ type: REMOVE_CURRENT_EXERCISE })
}

export async function setTimer(timer: Timer) {
  try {
    // If the resting time is not set, make sure to set it to the default resting time
    timer.currentExercise.restingTime =
      timer.currentExercise.restingTime || DEFAULT_RESTING_TIME
    const savedTimer = await indexedDbService.post('timer', timer)
    store.dispatch({ type: SET_TIMER, timer: savedTimer })
  } catch (err) {
    throw err
  }
}

export async function removeTimer(timerId: string) {
  try {
    await indexedDbService.remove('timer', timerId)
    store.dispatch({ type: REMOVE_TIMER })
  } catch (err) {
    throw err
  }
}

export function setTodaySessionDay(todaySessionDay: SessionDay) {
  store.dispatch({ type: SET_TODAY_SESSION_DAY, todaySessionDay })
}

export function removeTodaySessionDay() {
  store.dispatch({ type: REMOVE_TODAY_SESSION_DAY })
}

export function setCurrUpdatedExerciseSettings(
  currUpdatedExerciseSettings: CurrUpdatedExerciseSettings
) {
  store.dispatch({
    type: SET_CURR_UPDATED_EXERCISE_SETTINGS,
    currUpdatedExerciseSettings,
  })
}