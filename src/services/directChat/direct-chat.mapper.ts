import type { ChatMessage, ChatUser } from '@mui/x-chat-headless'
import { DirectChatMessage } from '../../types/directChat/DirectChat'
import { avatarSrc } from '../user/avatar.service'

export function getDirectConversationId(otherUserId: string) {
  return `draft:${otherUserId}`
}

export function getDirectChatMessageText(message: ChatMessage) {
  return message.parts
    .map((part) => (part.type === 'text' ? part.text : ''))
    .join('')
    .trim()
}

export function toDirectChatUser(
  userId: string,
  currentUserId: string,
  displayName?: string,
  avatarUrl?: string
): ChatUser {
  return {
    id: userId,
    displayName,
    avatarUrl,
    role: userId === currentUserId ? 'user' : 'assistant',
  }
}

export function toDirectChatMessage(
  message: DirectChatMessage,
  currentUserId: string,
  conversationId: string
): ChatMessage {
  return {
    id: String(message._id),
    conversationId,
    role: message.senderId === currentUserId ? 'user' : 'assistant',
    parts: [{ type: 'text', text: message.content }],
    createdAt: new Date(message.date).toISOString(),
    editedAt: message.editedAt
      ? new Date(message.editedAt).toISOString()
      : undefined,
    status: 'sent',
    author: toDirectChatUser(
      message.senderId,
      currentUserId,
      message.sender?.details?.fullname,
      avatarSrc(message.sender?.details)
    ),
  }
}
