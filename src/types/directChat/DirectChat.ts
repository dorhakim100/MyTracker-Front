export interface DirectChatPerson {
  _id: string
  email: string
  details: {
    fullname: string
    imgUrl: string
    avatarIcon?: string
    gender?: 'male' | 'female'
  }
}

export interface DirectChatMessage {
  _id: string
  date: string
  roomId: string
  senderId: string
  type: 'text' | 'image' | 'video'
  content: string
  editedAt?: string | null
  deletedAt?: string | null
  sender?: {
    details?: {
      fullname?: string
      imgUrl?: string
      avatarIcon?: string
      gender?: 'male' | 'female'
    }
  }
}

export interface DirectChatThread {
  room: { _id: string } | null
  messages: DirectChatMessage[]
  otherUser: DirectChatPerson
}

export interface DirectChatInboxRow {
  roomId: string
  otherUser: DirectChatPerson
  lastMessageAt: string
  lastMessageText: string
  unreadCount: number
  related: boolean
}

export interface DirectChatInboxEvent {
  roomId: string
  otherUser: DirectChatPerson
  lastMessageAt: string
  lastMessageText: string
  related: boolean
  incrementUnread: boolean
}

export interface DirectChatPreview {
  roomId: string
  lastMessageAt: string
  lastMessageText: string
  lastMessageId?: string
}

export interface DirectChatUnread {
  related: number
  unrelated: number
  byUser: Record<string, number>
  hasMessages: Record<string, boolean>
}

export const EMPTY_DIRECT_UNREAD: DirectChatUnread = {
  related: 0,
  unrelated: 0,
  byUser: {},
  hasMessages: {},
}
