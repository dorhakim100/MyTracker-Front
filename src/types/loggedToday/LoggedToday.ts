import { Log } from '../log/Log'
import { Weight } from '../weight/Weight'

export interface DayGoal {
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber?: number
  sugar?: number
}

export interface LoggedToday {
  _id?: string
  date: string
  logs: Log[]
  calories: number
  /** Calories target for this day; keeps intake streak stable when the active goal changes. */
  goalCalories?: number
  /** Saved from the dashboard editors. Absent means the day follows the standing goal. */
  dayGoal?: DayGoal
  weight?: Weight
}
