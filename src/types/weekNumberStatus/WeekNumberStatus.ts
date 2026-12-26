import { InstructionsType } from '../instructions/InstructionsType'

export interface WeekNumberStatus {
  workoutId?: string
  weekNumber: number
  isDone: boolean
  type?: InstructionsType
}
