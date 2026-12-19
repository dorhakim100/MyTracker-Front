import { useSyncExternalStore } from 'react'
import {
  getDirectUnread,
  getDirectUserHasMessages,
  getDirectUserUnread,
  subscribeDirectUnread,
} from '../services/directChat/direct-unread.store'

export function useDirectUnread() {
  const unread = useSyncExternalStore(
    subscribeDirectUnread,
    getDirectUnread,
    getDirectUnread
  )

  return {
    unread,
    related: unread.related,
    unrelated: unread.unrelated,
    getUserCount: (userId?: string) => getDirectUserUnread(userId),
    hasUserMessages: (userId?: string) => getDirectUserHasMessages(userId),
  }
}
