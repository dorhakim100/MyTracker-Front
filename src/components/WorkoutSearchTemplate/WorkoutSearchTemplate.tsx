import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { Typography } from '@mui/material'
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline'
import { RootState } from '../../store/store'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import { DirectChatDialog } from '../DirectChatDialog/DirectChatDialog'
import { PublicWorkoutProfile } from '../PublicWorkoutProfile/PublicWorkoutProfile'
import { WorkoutDetails } from '../WorkoutDetails/WorkoutDetails'
import { Workout } from '../../types/workout/Workout'
import { DirectChatPerson } from '../../types/directChat/DirectChat'
import { avatarSrc } from '../../services/user/avatar.service'
import { workoutSearchTemplateNs } from './locals'
import './locals'

interface WorkoutSearchTemplateProps {
  open: boolean
  workout: Workout | null
  copyToUserId: string
  isTraineeScope?: boolean
  onClose: () => void
  onCopied?: () => void
}

export function WorkoutSearchTemplate({
  open,
  workout,
  copyToUserId,
  isTraineeScope = false,
  onClose,
  onCopied,
}: WorkoutSearchTemplateProps) {
  const { t } = useTranslation(workoutSearchTemplateNs)
  const { t: tApp } = useTranslation()
  const user = useSelector((state: RootState) => state.userModule.user)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)

  const owner = workout?.owner
  const isOtherUser = Boolean(owner?._id && owner._id !== user?._id)
  const chatPerson: DirectChatPerson | null = owner
    ? {
        _id: owner._id,
        email: '',
        details: owner.details,
      }
    : null

  return (
    <>
      <SlideDialog
        open={open}
        onClose={onClose}
        type='full'
        title={t('title')}
        component={
          <div className='workout-search-template'>
            {isOtherUser && owner && (
              <div
                className='workout-search-template-user'
                onClick={() => setIsProfileOpen(true)}
              >
                <img
                  src={avatarSrc(owner.details)}
                  alt={owner.details.fullname}
                  className='workout-search-template-avatar'
                />
                <div className='workout-search-template-identity'>
                  <Typography className='workout-search-template-name'>
                    {owner.details.fullname}
                  </Typography>
                </div>
                <CustomButton
                  text={t('chat')}
                  size='small'
                  icon={<ChatBubbleOutlineIcon />}
                  onClick={(event) => {
                    event.stopPropagation()
                    setIsChatOpen(true)
                  }}
                />
              </div>
            )}

            {workout?.timesPerWeek != null && (
              <Typography className='workout-search-template-times'>
                {tApp('workout.timesPerWeek')}: {workout.timesPerWeek}
              </Typography>
            )}

            <WorkoutDetails workout={workout} />
          </div>
        }
      />

      <DirectChatDialog
        open={isChatOpen}
        otherUser={chatPerson}
        onClose={() => setIsChatOpen(false)}
      />

      {isProfileOpen && (
        <PublicWorkoutProfile
          open={isProfileOpen}
          userId={owner?._id || null}
          copyToUserId={copyToUserId}
          isTraineeScope={isTraineeScope}
          onClose={() => setIsProfileOpen(false)}
          onCopied={onCopied}
        />
      )}
    </>
  )
}
