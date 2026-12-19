import { io, type Socket } from 'socket.io-client'
import { getLoginToken, getSocketUrl } from '../http.service'
import {
  registerHealthSocketHandlers,
  unregisterHealthSocketHandlers,
} from './health-socket.handler'
import {
  registerUnreadSocketHandlers,
  unregisterUnreadSocketHandlers,
} from './unread-socket.handler'
import {
  registerPendingRequestSocketHandlers,
  unregisterPendingRequestSocketHandlers,
} from './pending-request-socket.handler'
import {
  registerDirectUnreadSocketHandlers,
  unregisterDirectUnreadSocketHandlers,
} from './direct-unread-socket.handler'

let socket: Socket | null = null
let connectedUserId: string | null = null

export const socketService = {
  connect,
  disconnect,
}

export function getSocket() {
  return socket
}

export function joinExerciseChat(workoutId: string, exerciseId?: string) {
  const room = exerciseId ? { workoutId, exerciseId } : { workoutId }
  socket?.emit('exercise-chat:join', room)
}

export function leaveExerciseChat(workoutId: string, exerciseId?: string) {
  const room = exerciseId ? { workoutId, exerciseId } : { workoutId }
  socket?.emit('exercise-chat:leave', room)
}

export async function connect(userId: string) {
  if (!userId) {
    return
  }

  if (socket?.connected && connectedUserId === userId) {
    return
  }

  disconnect()

  const token = await getLoginToken()
  if (!token) {
    return
  }

  const nextSocket = io(getSocketUrl(), {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
  })

  registerHealthSocketHandlers(nextSocket)
  registerUnreadSocketHandlers(nextSocket)
  registerPendingRequestSocketHandlers(nextSocket)
  registerDirectUnreadSocketHandlers(nextSocket)

  nextSocket.on('connect_error', (err) => {
    console.error('Socket connection failed:', err.message)
  })

  socket = nextSocket
  connectedUserId = userId
}

export function disconnect() {
  if (socket) {
    unregisterHealthSocketHandlers(socket)
    unregisterUnreadSocketHandlers(socket)
    unregisterPendingRequestSocketHandlers(socket)
    unregisterDirectUnreadSocketHandlers(socket)
    socket.disconnect()
    socket = null
  }

  connectedUserId = null
}
