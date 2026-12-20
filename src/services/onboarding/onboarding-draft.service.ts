import { cache } from '../../assets/config/cache'
import { indexedDbService } from '../indexeddb.service'
import type { Goal } from '../../types/goal/Goal'
import type { ActivityLevel, Gender } from '../bmr/bmr.service'
import type { SettingsDraft } from '../../components/Settings/Settings'
import type { ProfileDraft } from '../../components/EditGoal/ProfileYou/ProfileYou'

export type OnboardingBody = {
  gender?: Gender
  birthdate?: number
  height?: number
  weightKg?: number
  activity?: ActivityLevel
}

export type OnboardingDraft = {
  _id: string
  stage: string
  prefs: SettingsDraft
  profile: ProfileDraft
  body: OnboardingBody
  goal?: Partial<Goal>
  macrosTouched?: boolean
  dailyStepsGoal?: number
  savedGoalId?: string
}

const STORE = cache.ONBOARDING_DRAFT

export const onboardingDraftService = {
  get,
  save,
  clear,
}

async function get(userId: string): Promise<OnboardingDraft | null> {
  try {
    const draft = await indexedDbService.get<OnboardingDraft>(STORE, userId)
    return draft?._id ? draft : null
  } catch {
    return null
  }
}

async function save(draft: OnboardingDraft) {
  try {
    await indexedDbService.put(STORE, draft)
  } catch {
    return
  }
}

async function clear(userId: string) {
  try {
    await indexedDbService.remove(STORE, userId)
  } catch {
    return
  }
}
