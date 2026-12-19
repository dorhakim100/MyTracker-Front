import { useSelector } from 'react-redux'
import { RootState } from '../store/store'
import { MessageRole } from '../types/message/Message'
import { getChatRole } from '../services/message/chat-role'

export function useChatRole(
  isExpected = false,
  ownerUserId?: string
): MessageRole {
  const user = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.user
  )
  const traineeUser = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.traineeUser
  )
  const userToEdit = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.userToEdit
  )
  const isDashboard = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isDashboard
  )

  if (
    ownerUserId &&
    user?._id &&
    user.isTrainer &&
    ownerUserId !== user._id
  ) {
    return 'trainer'
  }

  return getChatRole({
    isExpected,
    user,
    traineeUser,
    userToEdit,
    isDashboard,
  })
}
