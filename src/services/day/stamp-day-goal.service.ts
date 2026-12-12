import type { User } from '../../types/user/User'
import { dayService } from './day.service'

/** Persist today's intake goal on the day doc so streaks survive goal edits. */
export async function stampLoggedTodayGoalCalories(
  user: User,
  dailyCalories: number
): Promise<User> {
  const goalCalories = Math.round(Number(dailyCalories) || 0)
  if (!user.loggedToday?._id || !goalCalories) return user

  const loggedToday = {
    ...user.loggedToday,
    userId: user._id,
    goalCalories,
  }
  await dayService.save(loggedToday)
  return { ...user, loggedToday }
}
