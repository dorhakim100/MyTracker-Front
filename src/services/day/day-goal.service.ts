import {
  EXTRA_MACROS,
  getGoalExtraMacros,
  scaleExtraMacros,
} from '../macros/extra-macros.service'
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
    ...getGoalExtraMacros(goal),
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
    dayGoal.fat !== standing.fat ||
    EXTRA_MACROS.some(
      (macro) => dayGoal[macro] != null && dayGoal[macro] !== standing[macro]
    )
  )
}

/** Older day goals have no fiber or sugar. Those two come from the standing goal. */
export function withStandingExtras(
  dayGoal: DayGoal,
  standing: DayGoal
): DayGoal {
  return {
    ...dayGoal,
    ...scaleExtraMacros(standing),
    ...scaleExtraMacros(dayGoal),
  }
}

/** Selected day's save, else the previous day when it differs, else the standing goal. */
export function startingDayGoal(
  selected: DayGoal | undefined,
  previous: DayGoal | undefined,
  standing: DayGoal
): DayGoal {
  if (isDayGoal(selected)) return withStandingExtras(selected, standing)
  if (isDayGoal(previous) && dayGoalDiffers(previous, standing)) {
    return withStandingExtras(previous, standing)
  }
  return standing
}

export function effectiveTodayTargets(user: User | null | undefined): DayGoal {
  const standing = standingDayGoal(user?.currGoal)
  const today = user?.loggedToday
  if (today?.date === israelTodayKey() && isDayGoal(today.dayGoal)) {
    return withStandingExtras(today.dayGoal, standing)
  }
  return standing
}

export function previousDayKey(date: string) {
  return addIsraelDays(date, -1)
}
