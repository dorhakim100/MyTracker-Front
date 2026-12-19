import type {
  ChatAdapter,
  ChatMessageChunk,
  ChatRealtimeEvent,
} from '@mui/x-chat-headless'
import { DirectChatMessage } from '../../types/directChat/DirectChat'
import { directChatService } from './direct-chat.service'
import {
  getDirectChatMessageText,
  getDirectConversationId,
  toDirectChatMessage,
} from './direct-chat.mapper'
import { getSocket } from '../socket/socket.service'
import {
  getDirectChatPreview,
  rememberDirectChatPreview,
  syncDirectChatRead,
} from './direct-inbox.store'

function emptyStream(): ReadableStream<ChatMessageChunk> {
  return new ReadableStream({
    start(controller) {
      controller.close()
    },
  })
}

export function joinDirectChat(roomId?: string, otherUserId?: string) {
  getSocket()?.emit('direct-chat:join', { roomId, otherUserId })
}

export function leaveDirectChat(roomId: string) {
  getSocket()?.emit('direct-chat:leave', { roomId })
}

export function createDirectChatAdapter(options: {
  otherUserId: string
  currentUserId: string
  roomId?: string | null
  onRoom?: (roomId: string) => void
}): ChatAdapter {
  let roomId = options.roomId || ''
  const conversationId = getDirectConversationId(options.otherUserId)

  return {
    async listMessages() {
      const thread = await directChatService.thread(options.otherUserId)
      if (thread.room?._id) {
        roomId = thread.room._id
        options.onRoom?.(roomId)
        joinDirectChat(roomId, options.otherUserId)
        const lastMessage = thread.messages[thread.messages.length - 1]
        rememberDirectChatPreview(options.otherUserId, {
          roomId,
          lastMessageAt: lastMessage?.date
            ? new Date(lastMessage.date).toISOString()
            : '',
          lastMessageText: lastMessage?.content || '',
          lastMessageId: lastMessage?._id ? String(lastMessage._id) : undefined,
        })
        await directChatService.markRead(roomId)
        await syncDirectChatRead(options.otherUserId)
      }
      const nextConversationId = getDirectConversationId(options.otherUserId)
      return {
        messages: thread.messages.map((message) =>
          toDirectChatMessage(
            message,
            options.currentUserId,
            nextConversationId
          )
        ),
      }
    },

    async sendMessage({ message }) {
      const content = getDirectChatMessageText(message)
      const result = await directChatService.add({
        _id: message.id,
        otherUserId: options.otherUserId,
        content,
      })
      if (result.roomId && result.roomId !== roomId) {
        roomId = result.roomId
        options.onRoom?.(roomId)
        joinDirectChat(roomId, options.otherUserId)
      }
      if (result.roomId) {
        rememberDirectChatPreview(options.otherUserId, {
          roomId: result.roomId,
          lastMessageAt: result.message?.date
            ? new Date(result.message.date).toISOString()
            : new Date().toISOString(),
          lastMessageText: content,
          lastMessageId: result.message?._id
            ? String(result.message._id)
            : undefined,
        })
      }
      return emptyStream()
    },

    async markRead() {
      if (!roomId) return
      await directChatService.markRead(roomId)
      await syncDirectChatRead(options.otherUserId)
    },

    subscribe({ onEvent }) {
      const socket = getSocket()
      const joinRoom = () => joinDirectChat(roomId, options.otherUserId)
      joinRoom()
      socket?.on('connect', joinRoom)

      const onAdded = (payload: DirectChatMessage) => {
        if (roomId && payload.roomId !== roomId) return
        if (!roomId) {
          roomId = payload.roomId
          options.onRoom?.(roomId)
          joinDirectChat(roomId, options.otherUserId)
        }
        onEvent({
          type: 'message-added',
          message: toDirectChatMessage(
            payload,
            options.currentUserId,
            getDirectConversationId(options.otherUserId)
          ),
        } satisfies ChatRealtimeEvent)
        rememberDirectChatPreview(options.otherUserId, {
          roomId,
          lastMessageAt: payload.date
            ? new Date(payload.date).toISOString()
            : new Date().toISOString(),
          lastMessageText: payload.content || '',
          lastMessageId: payload._id ? String(payload._id) : undefined,
        })
        if (payload.senderId === options.currentUserId) return
        directChatService
          .markRead(roomId)
          .then(() => syncDirectChatRead(options.otherUserId))
          .catch(() => undefined)
      }

      const onUpdated = (payload: DirectChatMessage) => {
        if (!roomId || payload.roomId !== roomId) return
        onEvent({
          type: 'message-updated',
          message: toDirectChatMessage(
            payload,
            options.currentUserId,
            getDirectConversationId(options.otherUserId)
          ),
        } satisfies ChatRealtimeEvent)
        const preview = getDirectChatPreview(options.otherUserId)
        if (
          preview?.lastMessageId &&
          preview.lastMessageId === String(payload._id)
        ) {
          rememberDirectChatPreview(options.otherUserId, {
            ...preview,
            lastMessageText: payload.content || '',
          })
        }
      }

      const onRemoved = (payload: { messageId?: string; roomId?: string }) => {
        if (!payload.messageId || payload.roomId !== roomId) return
        onEvent({
          type: 'message-removed',
          messageId: payload.messageId,
          conversationId,
        } satisfies ChatRealtimeEvent)
      }

      socket?.on('direct-chat:message-added', onAdded)
      socket?.on('direct-chat:message-updated', onUpdated)
      socket?.on('direct-chat:message-removed', onRemoved)

      return () => {
        socket?.off('direct-chat:message-added', onAdded)
        socket?.off('direct-chat:message-updated', onUpdated)
        socket?.off('direct-chat:message-removed', onRemoved)
        socket?.off('connect', joinRoom)
        if (roomId) leaveDirectChat(roomId)
      }
    },
  }
}
