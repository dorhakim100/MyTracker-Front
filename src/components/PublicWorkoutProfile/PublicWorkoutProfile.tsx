import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { Typography } from '@mui/material'
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline'
import { RootState } from '../../store/store'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import { CustomSelect } from '../../CustomMui/CustomSelect/CustomSelect'
import { EmptyState } from '../ItemSearch/EmptyState/EmptyState'
import { DirectChatDialog } from '../DirectChatDialog/DirectChatDialog'
import { WorkoutSearchTemplate } from '../WorkoutSearchTemplate/WorkoutSearchTemplate'
import { WorkoutCard } from '../../pages/LiftMate/Workouts/WorkoutCard'
import { userService } from '../../services/user/user.service'
import { avatarSrc } from '../../services/user/avatar.service'
import { workoutService } from '../../services/workout/workout.service'
import { duplicateWorkout } from '../../store/actions/workout.action'
import { showErrorMsg, showSuccessMsg } from '../../services/event-bus.service'
import { DirectChatPerson } from '../../types/directChat/DirectChat'
import { Workout } from '../../types/workout/Workout'
import {
  DEFAULT_PAST_ROUTINES_RANGE,
  PAST_ROUTINES_RANGES,
  PAST_ROUTINES_RANGE_VALUES,
  PastRoutinesRange,
} from '../../types/workoutFilter/WorkoutFilter'
import { publicWorkoutProfileNs } from './locals'
import './locals'

interface PublicWorkoutProfileProps {
  open: boolean
  userId: string | null
  copyToUserId: string
  isTraineeScope?: boolean
  onClose: () => void
  onCopied?: () => void
}

export function PublicWorkoutProfile({
  open,
  userId,
  copyToUserId,
  isTraineeScope = false,
  onClose,
  onCopied,
}: PublicWorkoutProfileProps) {
  const { t } = useTranslation(publicWorkoutProfileNs)
  const { t: tApp } = useTranslation()
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const [person, setPerson] = useState<DirectChatPerson | null>(null)
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [range, setRange] = useState<PastRoutinesRange>(
    DEFAULT_PAST_ROUTINES_RANGE
  )
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null)

  useEffect(() => {
    if (!open || !userId) return
    loadProfile()
  }, [open, userId, range])

  async function loadProfile() {
    if (!userId) return
    try {
      const profile = await userService.getPublicById(userId)
      setPerson(profile)
      const pastFilter = workoutService.getPastRoutinesFilter(userId, range)
      const rows = await workoutService.getPublicByUser(userId, pastFilter)
      setWorkouts(
        rows.map((workout) => ({
          ...workout,
          owner: profile
            ? {
                _id: profile._id,
                details: profile.details,
              }
            : workout.owner,
        }))
      )
    } catch {
      showErrorMsg(t('noWorkouts'))
    }
  }

  async function onCopy(workout: Workout) {
    try {
      await duplicateWorkout(
        workout,
        copyToUserId,
        tApp('workout.copyName', { name: workout.name })
      )
      showSuccessMsg(t('copied'))
      onCopied?.()
    } catch {
      showErrorMsg(tApp('messages.error.duplicateWorkout'))
    }
  }

  return (
    <>
      <SlideDialog
        open={open}
        onClose={onClose}
        type='full'
        title={person?.details.fullname || t('title')}
        component={
          <div className='public-workout-profile'>
            {person && (
              <div className='public-workout-profile-header'>
                <img
                  src={avatarSrc(person.details)}
                  alt={person.details.fullname}
                  className='public-workout-profile-avatar'
                />
                <div className='public-workout-profile-identity'>
                  <Typography className='public-workout-profile-name'>
                    {person.details.fullname}
                  </Typography>
                  <Typography
                    variant='body2'
                    className='public-workout-profile-email'
                  >
                    {person.email}
                  </Typography>
                </div>
                <CustomButton
                  text={t('chat')}
                  size='small'
                  icon={<ChatBubbleOutlineIcon />}
                  onClick={() => setIsChatOpen(true)}
                />
              </div>
            )}

            <div className='public-workout-profile-workouts-header'>
              <Typography variant='h6'>{t('workouts')}</Typography>
              <CustomSelect
                label={tApp('workout.pastRoutinesRange')}
                values={[...PAST_ROUTINES_RANGE_VALUES]}
                value={range}
                onChange={(value: string) =>
                  setRange(value as PastRoutinesRange)
                }
                valueLabels={{
                  [PAST_ROUTINES_RANGES.LAST_6]: tApp('workout.pastRangeLast6'),
                  [PAST_ROUTINES_RANGES.LAST_3_MONTHS]: tApp(
                    'workout.pastRangeLast3Months'
                  ),
                  [PAST_ROUTINES_RANGES.LAST_6_MONTHS]: tApp(
                    'workout.pastRangeLast6Months'
                  ),
                  [PAST_ROUTINES_RANGES.LAST_YEAR]: tApp(
                    'workout.pastRangeLastYear'
                  ),
                  [PAST_ROUTINES_RANGES.ALL]: tApp('workout.pastRangeAll'),
                }}
                className={`${prefs.favoriteColor}`}
              />
            </div>

            {workouts.length === 0 ? (
              <EmptyState
                type='workout'
                text={t('noWorkouts')}
              />
            ) : (
              <div className='workouts-list-container'>
                {workouts.map((workout) => (
                  <WorkoutCard
                    key={workout._id || workout.name}
                    workout={workout}
                    className={`workout-card ${prefs.favoriteColor}`}
                    onStartWorkout={() => undefined}
                    selectedWorkoutId={null}
                    isRenderStartButtons={false}
                    onReorderWorkouts={() => undefined}
                    workouts={workouts}
                    onDuplicateWorkout={async () => undefined}
                    isSearchLayout={true}
                    onCopy={onCopy}
                    onOpen={setSelectedWorkout}
                  />
                ))}
              </div>
            )}
          </div>
        }
      />

      <DirectChatDialog
        open={isChatOpen}
        otherUser={person}
        onClose={() => setIsChatOpen(false)}
      />

      {selectedWorkout && (
        <WorkoutSearchTemplate
          open={Boolean(selectedWorkout)}
          workout={selectedWorkout}
          copyToUserId={copyToUserId}
          isTraineeScope={isTraineeScope}
          onClose={() => setSelectedWorkout(null)}
          onCopied={onCopied}
        />
      )}
    </>
  )
}
