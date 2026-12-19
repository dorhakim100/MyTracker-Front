import ChatBubbleOutline from '@mui/icons-material/ChatBubbleOutline'
import Notes from '@mui/icons-material/Notes'
import { useSelector } from 'react-redux'

import type { SvgIconProps } from '@mui/material/SvgIcon'
import type { User } from '../../types/user/User'
import { RootState } from '../../store/store'

interface ChatBubbleOutlineIconProps extends SvgIconProps {
  user?: User | null
  ownerUserId?: string
}

export function ChatBubbleOutlineIcon({
  user,
  ownerUserId,
  className = '',
  ...iconProps
}: ChatBubbleOutlineIconProps) {
  const classNames = `chat-bubble-outline-icon-container ${className}`.trim()
  const currentUser = useSelector(
    (state: RootState) => state.userModule.user
  )
  const traineeUser = useSelector(
    (state: RootState) => state.userModule.traineeUser
  )
  const ownerId = ownerUserId || user?._id
  const showChat = Boolean(
    user?.trainersIds?.length ||
      currentUser?.trainersIds?.length ||
      (currentUser?.isTrainer &&
        traineeUser?._id &&
        traineeUser._id !== currentUser._id) ||
      (currentUser?.isTrainer &&
        ownerId &&
        currentUser._id &&
        ownerId !== currentUser._id)
  )

  if (showChat) {
    return (
      <ChatBubbleOutline
        {...iconProps}
        className={classNames}
      />
    )
  }

  return (
    <Notes
      {...iconProps}
      className={classNames}
    />
  )
}
