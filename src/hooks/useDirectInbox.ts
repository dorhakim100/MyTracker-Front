import { useSyncExternalStore } from 'react'
import {
  getDirectInbox,
  subscribeDirectInbox,
} from '../services/directChat/direct-inbox.store'

export function useDirectInbox() {
  return useSyncExternalStore(
    subscribeDirectInbox,
    getDirectInbox,
    getDirectInbox
  )
}
