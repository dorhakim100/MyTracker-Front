import { httpService } from '../http.service'
import { SessionStatsRecap } from '../../types/stats/Stats'
import {
  DistributionSummary,
  DistributionTimeframe,
  WeekMode,
  WeekSummary,
} from '../../types/stats/WorkoutStats'

const KEY = 'stats'

export const statsService = {
  openFrame,
  finish,
  getRecap,
  getWeek,
  getSessionDates,
  getDistribution,
}

async function openFrame(sessionId: string) {
  return httpService.post(`${KEY}/session/${sessionId}/frame/open`, {})
}

async function finish(sessionId: string): Promise<SessionStatsRecap> {
  return httpService.post(
    `${KEY}/session/${sessionId}/finish`,
    {}
  ) as Promise<SessionStatsRecap>
}

async function getRecap(sessionId: string): Promise<SessionStatsRecap> {
  return httpService.get(
    `${KEY}/session/${sessionId}`,
    {}
  ) as Promise<SessionStatsRecap>
}

async function getWeek(forUserId: string, mode: WeekMode) {
  return httpService.get(`${KEY}/week`, {
    forUserId,
    mode,
  }) as Promise<WeekSummary>
}

async function getSessionDates(forUserId: string, month: string) {
  return httpService.get(`${KEY}/session-dates`, {
    forUserId,
    month,
  }) as Promise<{ dates: string[] }>
}

async function getDistribution(
  forUserId: string,
  timeframe: DistributionTimeframe,
  by: 'muscle' | 'equipment' = 'muscle'
) {
  return httpService.get(`${KEY}/distribution`, {
    forUserId,
    timeframe,
    includePrevious: false,
    by,
  }) as Promise<DistributionSummary>
}
