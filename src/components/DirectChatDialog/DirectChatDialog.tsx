import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { DirectChat } from './DirectChat/DirectChat'
import { DirectChatPerson } from '../../types/directChat/DirectChat'
import { setActiveDirectChat } from '../../services/directChat/direct-unread.store'
import {
  applyLeftDirectChat,
  syncDirectChatRead,
} from '../../services/directChat/direct-inbox.store'
import { directChatNs } from './locals'
import './locals'

interface DirectChatDialogProps {
  open: boolean
  onClose: () => void
  otherUser: DirectChatPerson | null
}

export function DirectChatDialog({
  open,
  onClose,
  otherUser,
}: DirectChatDialogProps) {
  const { t } = useTranslation(directChatNs)

  useEffect(() => {
    if (!open || !otherUser?._id) {
      setActiveDirectChat(null)
      return
    }

    const person = otherUser
    setActiveDirectChat(person._id)

    return () => {
      setActiveDirectChat(null)
      applyLeftDirectChat(person)
      syncDirectChatRead(person._id).catch(() => undefined)
    }
  }, [open, otherUser?._id])

  return (
    <SlideDialog
      open={open}
      onClose={onClose}
      title={otherUser?.details.fullname || t('title')}
      type='full'
      enableSwipeToClose={true}
      isFromAlertDialog={true}
      component={
        open && otherUser ? (
          <DirectChat otherUser={otherUser} />
        ) : (
          <div className='direct-chat-dialog-container' />
        )
      }
    />
  )
}
