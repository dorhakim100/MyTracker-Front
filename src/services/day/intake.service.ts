import { httpService } from '../http.service'
import type { ActivityFrame, ActivityPage } from '../../types/health/Activity'

export const intakeService = {
  getPage,
  getGoalDates,
}

function getPage(userId: string, frame: ActivityFrame, end?: string) {
  return httpService.get('day/intake', {
    userId,
    frame,
    ...(end ? { end } : {}),
  }) as Promise<ActivityPage>
}

function getGoalDates(userId: string, month: string) {
  return httpService.get('day/intake-dates', {
    userId,
    month,
  }) as Promise<{ dates: string[] }>
}
