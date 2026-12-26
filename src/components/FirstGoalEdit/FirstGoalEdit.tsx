import { useCallback, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { RootState } from '../../store/store.ts'
import { EditGoal } from '../EditGoal/EditGoal.tsx'
import { editGoalNs } from '../EditGoal/locals'
import {
  optimisticUpdateUser,
  refreshLoggedInUser,
  updateUser,
} from '../../store/actions/user.actions.ts'
import {
  onboardingDraftService,
  type OnboardingDraft,
} from '../../services/onboarding/onboarding-draft.service.ts'
import { weightService } from '../../services/weight/weight.service.ts'
import { goalService } from '../../services/goal/goal.service.ts'
import { showErrorMsg } from '../../services/event-bus.service.ts'
import { DEFAULT_DAILY_STEPS_GOAL } from '../../constants/steps-goal.constants.ts'
import { isCustomImgUrl } from '../../services/user/avatar.service.ts'
import type { Goal } from '../../types/goal/Goal.ts'
import type { ProfileDraft } from '../EditGoal/ProfileYou/ProfileYou.tsx'
import './styles/FirstGoalEdit.scss'

const emptyPrefs = {
  isFixedMenu: false,
  isRpeRir: false,
  isWorkoutsPublic: true,
  isTrackFiber: false,
  isTrackSugar: false,
  weightUnit: 'kg' as const,
  heightUnit: 'cm' as const,
  foodUnit: 'g' as const,
  distanceUnit: 'km' as const,
}

function emptyDraft(userId: string, profile: ProfileDraft): OnboardingDraft {
  return {
    _id: userId,
    stage: 'profile',
    prefs: emptyPrefs,
    profile,
    body: {},
    dailyStepsGoal: DEFAULT_DAILY_STEPS_GOAL,
  }
}

function profileFromUser(user: {
  details: { fullname?: string; imgUrl?: string; avatarIcon?: string }
}): ProfileDraft {
  return {
    fullname: user.details.fullname || '',
    imgUrl: isCustomImgUrl(user.details.imgUrl) ? user.details.imgUrl : '',
    avatarIcon: user.details.avatarIcon as ProfileDraft['avatarIcon'],
  }
}

export function FirstGoalEdit() {
  const { t } = useTranslation()
  const { t: tGoal } = useTranslation(editGoalNs)
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs
  )
  const user = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.user
  )
  const googleHealthConnected = useSelector(
    (stateSelector: RootState) =>
      stateSelector.healthModule.googleHealthConnected
  )
  const healthPermitted = useSelector(
    (stateSelector: RootState) => stateSelector.healthModule.permitted
  )
  const isNative = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isNative
  )
  const showSteps = healthPermitted && (isNative || googleHealthConnected)
  const [draft, setDraft] = useState<OnboardingDraft | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!user?._id) return
    const profile = profileFromUser(user)
    const load = async () => {
      const saved = await onboardingDraftService.get(user._id)
      setDraft(
        saved
          ? {
              ...saved,
              prefs: { ...emptyPrefs, ...saved.prefs },
              profile: saved.profile || profile,
              stage: saved.stage === 'preferences' && !saved.profile
                ? 'profile'
                : saved.stage,
            }
          : emptyDraft(user._id, profile)
      )
    }
    load().catch(() => {
      setDraft(emptyDraft(user._id, profile))
    })
  }, [user?._id])

  useEffect(() => {
    if (!draft?._id) return
    const timer = setTimeout(() => {
      onboardingDraftService.save(draft).catch(() => undefined)
    }, 300)
    return () => clearTimeout(timer)
  }, [draft])

  const onProgress = useCallback(
    (progress: {
      stage: string
      goal: Partial<Goal>
      macrosTouched: boolean
    }) => {
      setDraft((prev) => (prev ? { ...prev, ...progress } : prev))
    },
    []
  )

  async function onFinish(goal: Goal) {
    if (!user || !draft?.body.gender || isSaving) return
    setIsSaving(true)
    try {
      await updateUser({
        ...user,
        details: {
          ...user.details,
          fullname: draft.profile.fullname || user.details.fullname,
          imgUrl: draft.profile.imgUrl || '',
          avatarIcon: draft.profile.avatarIcon || '',
          birthdate: draft.body.birthdate || user.details.birthdate,
          height: draft.body.height || user.details.height,
          gender: draft.body.gender,
          activity: draft.body.activity || user.details.activity,
          ...(showSteps
            ? {
                dailyStepsGoal:
                  draft.dailyStepsGoal || DEFAULT_DAILY_STEPS_GOAL,
              }
            : {}),
        },
        isFixedMenu: draft.prefs.isFixedMenu,
        isRpeRir: draft.prefs.isRpeRir,
        isWorkoutsPublic: draft.prefs.isWorkoutsPublic,
        isTrackFiber: draft.prefs.isTrackFiber,
        isTrackSugar: draft.prefs.isTrackSugar,
        weightUnit: draft.prefs.weightUnit,
        heightUnit: draft.prefs.heightUnit,
        foodUnit: draft.prefs.foodUnit,
        distanceUnit: draft.prefs.distanceUnit,
      })
      await weightService.save(
        weightService.getEmpty({
          userId: user._id,
          kg: draft.body.weightKg || 0,
        })
      )
      const savedGoal = await goalService.save({
        ...goal,
        _id: draft.savedGoalId || '',
        userId: user._id,
        title: goal.title || tGoal('defaultTitle'),
        startDate: goal.startDate || Date.now(),
        endDate: undefined,
      })
      setDraft((prev) =>
        prev ? { ...prev, savedGoalId: savedGoal._id } : prev
      )
      await refreshLoggedInUser(user._id)
      await onboardingDraftService.clear(user._id)
    } catch {
      showErrorMsg(t('messages.error.updateUser'))
    } finally {
      setIsSaving(false)
    }
  }

  if (!user || !draft) return null

  return (
    <main
      className={`main onboarding ${prefs.isDarkMode ? 'dark-mode' : ''} ${
        prefs.favoriteColor || ''
      }`}
    >
      <div className='first-time-edit-goal-container'>
        <EditGoal
          firstTime
          showSteps={showSteps}
          saveGoal={onFinish}
          isSaving={isSaving}
          selectedGoal={draft.goal as Goal}
          initialStage={draft.stage}
          body={draft.body}
          onBodyChange={(patch) =>
            setDraft((prev) =>
              prev ? { ...prev, body: { ...prev.body, ...patch } } : prev
            )
          }
          profile={draft.profile}
          onProfileChange={(patch) =>
            setDraft((prev) =>
              prev
                ? { ...prev, profile: { ...prev.profile, ...patch } }
                : prev
            )
          }
          draftPrefs={draft.prefs}
          onDraftPrefsChange={(next) => {
            setDraft((prev) => (prev ? { ...prev, prefs: next } : prev))
            optimisticUpdateUser({ ...user, ...next })
          }}
          stepsGoal={draft.dailyStepsGoal}
          onStepsGoalChange={(dailyStepsGoal) =>
            setDraft((prev) => (prev ? { ...prev, dailyStepsGoal } : prev))
          }
          onProgress={onProgress}
        />
      </div>
    </main>
  )
}
