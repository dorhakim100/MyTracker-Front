import { instructionsService } from '../../../../services/instructions/instructions.service'
import { workoutService } from '../../../../services/workout/workout.service'
import { WeekNumberStatus } from '../../../../types/weekNumberStatus/WeekNumberStatus'
import { Workout } from '../../../../types/workout/Workout'

export interface WorkoutWeek {
  workout: Workout
  week: WeekNumberStatus
  doneTimes: number
  timesPerWeek: number
}

/** The first week that is not done. When all weeks are done, the last one. */
function getCurrentWeek(weeks: WeekNumberStatus[]) {
  const sorted = [...weeks].sort((a, b) => a.weekNumber - b.weekNumber)
  return sorted.find((week) => !week.isDone) || sorted[sorted.length - 1]
}

export async function getWorkoutWeeks(forUserId: string) {
  const workouts: Workout[] = await workoutService.query({ forUserId })
  const activeWorkouts = workouts.filter((workout) => workout.isActive)

  const weeksByWorkout: WeekNumberStatus[][] = await Promise.all(
    activeWorkouts.map((workout) =>
      instructionsService.getWeekNumberDone(workout._id || '')
    )
  )

  const workoutWeeks: WorkoutWeek[] = []
  activeWorkouts.forEach((workout, index) => {
    const week = getCurrentWeek(weeksByWorkout[index])
    if (!week) return

    const timesPerWeek = workout.timesPerWeek || 1
    // The server counts doneTimes only for a week that is not done
    const doneTimes = week.isDone ? timesPerWeek : workout.doneTimes || 0
    workoutWeeks.push({ workout, week, doneTimes, timesPerWeek })
  })

  // Routines that still have sessions come first
  return workoutWeeks.sort(
    (a, b) => Number(a.week.isDone) - Number(b.week.isDone)
  )
}
