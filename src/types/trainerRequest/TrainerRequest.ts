import { User } from '../user/User'

import {
  PENDING_STATUS,
  APPROVED_STATUS,
  REJECTED_STATUS,
  STORED_REJECTED_STATUS,
} from '../../assets/config/request-statuses'
export interface TrainerRequest {
  _id: string
  trainerId: string
  traineeId: string
  trainee?: User
  trainer?: User
  status:
    | typeof PENDING_STATUS
    | typeof APPROVED_STATUS
    | typeof REJECTED_STATUS
    | typeof STORED_REJECTED_STATUS
}

export interface TrainerPerson {
  _id: string
  email: string
  details: {
    fullname: string
    imgUrl: string
    avatarIcon?: string
    gender?: 'male' | 'female'
  }
  requestId?: string
  status?:
    | typeof PENDING_STATUS
    | typeof APPROVED_STATUS
    | typeof STORED_REJECTED_STATUS
  showWorkouts?: boolean
  showDailyMacros?: boolean
  showDiary?: boolean
}

export interface TrainerPeoplePage {
  items: TrainerPerson[]
  hasMore: boolean
}
