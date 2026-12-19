import type { Socket } from 'socket.io-client'
import {
  applyDirectUnread,
  getActiveDirectChat,
  refetchDirectUnread,
  resetDirectUnread,
} from '../directChat/direct-unread.store'
import { directChatService } from '../directChat/direct-chat.service'
import {
  applyDirectInboxEvent,
  loadDirectInbox,
  resetDirectInbox,
  syncDirectChatRead,
} from '../directChat/direct-inbox.store'
import { DirectChatInboxEvent } from '../../types/directChat/DirectChat'

const UNREAD_EVENT = 'direct-chat:unread'
const INBOX_EVENT = 'direct-chat:inbox'

async function onUnreadEvent(payload?: {
  roomId?: string
  otherUserId?: string
  related?: boolean
}) {
  if (
    payload?.roomId &&
    payload.otherUserId &&
    getActiveDirectChat() === payload.otherUserId
  ) {
    try {
      await directChatService.markRead(payload.roomId)
    } catch {
      // keep going and refresh counts
    }
    await syncDirectChatRead(payload.otherUserId)
    return
  }

  applyDirectUnread(payload)
}

function onInboxEvent(payload?: DirectChatInboxEvent) {
  applyDirectInboxEvent(payload)
}

export function registerDirectUnreadSocketHandlers(socket: Socket) {
  socket.on(UNREAD_EVENT, onUnreadEvent)
  socket.on(INBOX_EVENT, onInboxEvent)
  refetchDirectUnread().catch(() => undefined)
  loadDirectInbox().catch(() => undefined)
}

export function unregisterDirectUnreadSocketHandlers(socket: Socket) {
  socket.off(UNREAD_EVENT, onUnreadEvent)
  socket.off(INBOX_EVENT, onInboxEvent)
  resetDirectUnread()
  resetDirectInbox()
}
