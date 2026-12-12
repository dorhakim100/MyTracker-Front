import { Log } from '../log/Log'
import { Weight } from '../weight/Weight'

export interface LoggedToday {
  _id?: string
  date: string
  logs: Log[]
  calories: number
  /** Calories target for this day; keeps intake streak stable when the active goal changes. */
  goalCalories?: number
  weight?: Weight
}
