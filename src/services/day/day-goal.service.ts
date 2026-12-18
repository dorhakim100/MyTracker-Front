import { addIsraelDays, israelTodayKey } from '../health/activity-dates'
import type { Goal } from '../../types/goal/Goal'
import type { DayGoal } from '../../types/loggedToday/LoggedToday'
import type { User } from '../../types/user/User'

export function standingDayGoal(goal: Goal | undefined): DayGoal {
  return {
    calories: Math.round(Number(goal?.dailyCalories) || 0),
    protein: Math.round(Number(goal?.macros?.protein) || 0),
    carbs: Math.round(Number(goal?.macros?.carbs) || 0),
    fat: Math.round(Number(goal?.macros?.fat) || 0),
  }
}

export function isDayGoal(value: DayGoal | undefined | null): value is DayGoal {
  if (!value) return false
  return [value.calories, value.protein, value.carbs, value.fat].every((n) =>
    Number.isFinite(Number(n))
  )
}

export function dayGoalDiffers(dayGoal: DayGoal, standing: DayGoal) {
  return (
    dayGoal.calories !== standing.calories ||
    dayGoal.protein !== standing.protein ||
    dayGoal.carbs !== standing.carbs ||
    dayGoal.fat !== standing.fat
  )
}

/** Selected day's save, else the previous day when it differs, else the standing goal. */
export function startingDayGoal(
  selected: DayGoal | undefined,
  previous: DayGoal | undefined,
  standing: DayGoal
): DayGoal {
  if (isDayGoal(selected)) return selected
  if (isDayGoal(previous) && dayGoalDiffers(previous, standing)) return previous
  return standing
}

export function effectiveTodayTargets(user: User | null | undefined): DayGoal {
  const standing = standingDayGoal(user?.currGoal)
  const today = user?.loggedToday
  if (today?.date === israelTodayKey() && isDayGoal(today.dayGoal)) {
    return today.dayGoal
  }
  return standing
}

export function previousDayKey(date: string) {
  return addIsraelDays(date, -1)
}
