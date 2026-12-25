import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { DialogActions } from '@mui/material'
import { ChatRoot, useChatStore } from '@mui/x-chat-headless'
import { ChatComposer, ChatConversation, ChatMessageList } from '@mui/x-chat'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import { useSelector } from 'react-redux'
import { RootState } from '../../../store/store'
import { createDirectChatAdapter } from '../../../services/directChat/direct-chat.adapter'
import {
  getDirectChatMessageText,
  toDirectChatMessage,
} from '../../../services/directChat/direct-chat.mapper'
import { directChatService } from '../../../services/directChat/direct-chat.service'
import { CustomAlertDialog } from '../../../CustomMui/CustomAlertDialog/CustomAlertDialog'
import { CustomButton } from '../../../CustomMui/CustomButton/CustomButton'
import { DirectChatPerson } from '../../../types/directChat/DirectChat'
import { avatarSrc } from '../../../services/user/avatar.service'
import { directChatNs } from '../locals'
import type { ChatMessage } from '@mui/x-chat-headless'
import { setIsLoading } from '../../../store/actions/system.actions'
import { showErrorMsg } from '../../../services/event-bus.service'
import { ChatMessageScroller } from '../../ChatMessageScroller/ChatMessageScroller'
import '../locals'

interface DirectChatProps {
  otherUser: DirectChatPerson
}

export function DirectChat({ otherUser }: DirectChatProps) {
  const { t } = useTranslation(directChatNs)
  const user = useSelector((state: RootState) => state.userModule.user)
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const [roomId, setRoomId] = useState('')

  const adapter = useMemo(
    () =>
      createDirectChatAdapter({
        otherUserId: otherUser._id,
        currentUserId: user?._id || '',
        roomId,
        onRoom: setRoomId,
      }),
    [otherUser._id, user?._id]
  )

  const conversationId = `draft:${otherUser._id}`

  return (
    <div className={`direct-chat-container ${prefs.favoriteColor || ''}`}>
      <ChatRoot
        key={otherUser._id}
        className='direct-chat-root'
        adapter={adapter}
        currentUser={{
          id: user?._id || '',
          role: 'user',
          displayName: user?.details.fullname,
          avatarUrl: avatarSrc(user?.details),
        }}
        members={[
          {
            id: otherUser._id,
            role: 'assistant',
            displayName: otherUser.details.fullname,
            avatarUrl: avatarSrc(otherUser.details),
          },
        ]}
        initialConversations={[
          {
            id: conversationId,
            title: otherUser.details.fullname,
          },
        ]}
        initialActiveConversationId={conversationId}
        localeText={{
          composerInputPlaceholder: t('placeholder'),
          threadNoMessagesLabel: t('empty'),
          threadNoMessagesHelperText: t('emptyHint'),
          messageEditedLabel: t('edited'),
          messageStatusLabel: (status) =>
            status === 'sending' ? '' : status,
        }}
      >
        <DirectChatThread
          currentUserId={user?._id || ''}
          favoriteColor={prefs.favoriteColor || ''}
        />
      </ChatRoot>
    </div>
  )
}

function DirectChatThread({
  currentUserId,
  favoriteColor,
}: {
  currentUserId: string
  favoriteColor: string
}) {
  const { t } = useTranslation(directChatNs)
  const store = useChatStore()
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null)
  const [editValue, setEditValue] = useState('')
  const [deletingMessage, setDeletingMessage] = useState<ChatMessage | null>(
    null
  )

  async function onSaveEdit() {
    if (!editingMessage) return
    const content = editValue.trim()
    if (!content) return
    const updated = await directChatService.update(editingMessage.id, content)
    const nextMessage = updated?._id
      ? toDirectChatMessage(
          updated,
          currentUserId,
          editingMessage.conversationId || ''
        )
      : editingMessage
    store.updateMessage(editingMessage.id, {
      ...nextMessage,
      parts: [{ type: 'text', text: content }],
      editedAt: nextMessage.editedAt || new Date().toISOString(),
    })
    setEditingMessage(null)
    setEditValue('')
  }

  async function onConfirmDelete() {
    if (!deletingMessage) return
    try {
      setIsLoading(true)
      await directChatService.remove(deletingMessage.id)
      store.removeMessage(deletingMessage.id)
      setDeletingMessage(null)
    } catch {
      showErrorMsg(t('errorRemovingMessage'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <ChatConversation className='direct-chat-thread'>
        <ChatMessageList
          features={{
            dateDivider: true,
            streamingIndicator: false,
          }}
          slots={{
            messageListScroller: ChatMessageScroller,
          }}
          slotProps={{
            messageActions: (context) => {
              const isOwn = context.message?.author?.id === currentUserId
              if (!isOwn || !context.message) {
                return { extraActions: [], sx: { display: 'none' } }
              }
              const message = context.message
              return {
                extraActions: [
                  {
                    id: 'edit',
                    label: t('edit'),
                    icon: <EditIcon fontSize='medium' />,
                    onClick: () => {
                      setEditingMessage(message)
                      setEditValue(getDirectChatMessageText(message))
                    },
                  },
                  {
                    id: 'delete',
                    label: t('delete'),
                    icon: <DeleteIcon fontSize='medium' />,
                    onClick: () => setDeletingMessage(message),
                  },
                ],
              }
            },
          }}
        />
        <ChatComposer
          variant='compact'
          features={{ attachments: false }}
        />
      </ChatConversation>
      <CustomAlertDialog
        open={Boolean(editingMessage)}
        onClose={() => setEditingMessage(null)}
        title={t('editTitle')}
        className={`direct-chat-edit-dialog ${favoriteColor}`}
      >
        <textarea
          className='direct-chat-edit-input'
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          placeholder={t('placeholder')}
          rows={6}
          autoFocus
        />
        <DialogActions>
          <CustomButton
            text={t('cancel')}
            fullWidth
            onClick={() => setEditingMessage(null)}
          />
          <CustomButton
            text={t('save')}
            fullWidth
            disabled={!editValue.trim()}
            onClick={onSaveEdit}
            className={`${favoriteColor}`}
          />
        </DialogActions>
      </CustomAlertDialog>
      <CustomAlertDialog
        open={Boolean(deletingMessage)}
        onClose={() => setDeletingMessage(null)}
        title={t('delete')}
      >
        <p>{t('deleteConfirm')}</p>
        <DialogActions>
          <CustomButton
            text={t('cancel')}
            fullWidth
            onClick={() => setDeletingMessage(null)}
          />
          <CustomButton
            text={t('delete')}
            fullWidth
            onClick={onConfirmDelete}
            className={`${favoriteColor} delete-account-button`}
          />
        </DialogActions>
      </CustomAlertDialog>
    </>
  )
}
