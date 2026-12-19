import {
  DirectChatUnread,
  EMPTY_DIRECT_UNREAD,
} from '../../types/directChat/DirectChat'
import { directChatService } from './direct-chat.service'
import { store } from '../../store/store'
import { setUserUnreadCount } from '../../store/actions/system.actions'

let unread: DirectChatUnread = EMPTY_DIRECT_UNREAD
const listeners = new Set<() => void>()
let activeOtherUserId: string | null = null

function emit() {
  listeners.forEach((listener) => listener())
  setUserUnreadCount(unread.unrelated)
}

export function getDirectUnread() {
  return unread
}

export function subscribeDirectUnread(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function setActiveDirectChat(otherUserId: string | null) {
  activeOtherUserId = otherUserId
}

export function getActiveDirectChat() {
  return activeOtherUserId
}

export async function refetchDirectUnread() {
  unread = await directChatService.unread()
  emit()
}

export function resetDirectUnread() {
  unread = EMPTY_DIRECT_UNREAD
  emit()
}

export function applyDirectUnread(payload?: {
  otherUserId?: string
  related?: boolean
}) {
  if (!payload?.otherUserId) return
  if (activeOtherUserId === payload.otherUserId) return

  const nextByUser = { ...unread.byUser }
  nextByUser[payload.otherUserId] = (nextByUser[payload.otherUserId] || 0) + 1
  unread = {
    related: payload.related ? unread.related + 1 : unread.related,
    unrelated: payload.related ? unread.unrelated : unread.unrelated + 1,
    byUser: nextByUser,
    hasMessages: { ...unread.hasMessages, [payload.otherUserId]: true },
  }
  emit()
}

export function getDirectUserUnread(userId?: string) {
  if (!userId) return 0
  return unread.byUser[userId] || 0
}

export function getDirectUserHasMessages(userId?: string) {
  if (!userId) return false
  return Boolean(unread.hasMessages[userId])
}

export function clearDirectUserUnread(
  otherUserId?: string,
  related?: boolean
) {
  if (!otherUserId) return
  const current = unread.byUser[otherUserId] || 0
  if (!current) return

  const nextByUser = { ...unread.byUser, [otherUserId]: 0 }
  unread = {
    ...unread,
    related:
      related === true ? Math.max(0, unread.related - current) : unread.related,
    unrelated:
      related === false
        ? Math.max(0, unread.unrelated - current)
        : unread.unrelated,
    byUser: nextByUser,
  }
  emit()
}

store.subscribe(() => {
  setUserUnreadCount(unread.unrelated)
})
