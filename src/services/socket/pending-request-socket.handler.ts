import type { Socket } from 'socket.io-client'
import {
  refetchPendingRequestNotice,
  resetPendingRequestNotice,
} from '../trainerRequest/pending-request.store'

const PENDING_EVENT = 'trainer-request:pending'

async function onPendingEvent() {
  await refetchPendingRequestNotice()
}

export function registerPendingRequestSocketHandlers(socket: Socket) {
  socket.on(PENDING_EVENT, onPendingEvent)
  void refetchPendingRequestNotice()
}

export function unregisterPendingRequestSocketHandlers(socket: Socket) {
  socket.off(PENDING_EVENT, onPendingEvent)
  resetPendingRequestNotice()
}
