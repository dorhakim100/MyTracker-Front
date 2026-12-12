import { Macros } from '../macros/Macros'

export interface Goal {
  _id: string
  userId?: string
  isSelected: boolean
  title?: string
  updatedAt: number

  dailyCalories: number
  macros:
    | Macros
    | (Partial<Macros> & { protein: number; carbs: number; fat: number })

  startDate: number
  endDate: number | undefined
  /** When the goal was deselected; may be missing on older docs. */
  endedAt?: number | null

  target: 'lose' | 'maintain' | 'gain'
  targetWeight: number
}
