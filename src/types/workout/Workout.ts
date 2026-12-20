import { Exercise } from '../exercise/Exercise'

export interface Workout {
  _id?: string
  forUserId?: string
  name: string
  exercises: Exercise[]
  muscleGroups: string[]
  details?: string
  isActive: boolean
  isNewInstructions?: boolean

  doneTimes?: number
  timesPerWeek?: number
  weekNumber?: number | null
  instructionExerciseIds?: string[]
  instructionExercises?: Exercise[]
  isMine?: boolean
  owner?: {
    _id: string
    details: {
      fullname: string
      imgUrl: string
      avatarIcon?: string
      gender?: 'male' | 'female'
    }
  } | null
}
