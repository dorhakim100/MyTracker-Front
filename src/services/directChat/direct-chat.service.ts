import { httpService } from '../http.service'
import {
  DirectChatInboxRow,
  DirectChatMessage,
  DirectChatPerson,
  DirectChatThread,
  DirectChatUnread,
  EMPTY_DIRECT_UNREAD,
} from '../../types/directChat/DirectChat'

const KEY = 'direct-chat'

export const directChatService = {
  inbox,
  people,
  thread,
  add,
  update,
  remove,
  markRead,
  unread,
}

async function inbox(): Promise<DirectChatInboxRow[]> {
  const rows = await httpService.get(`${KEY}/inbox`, null)
  return Array.isArray(rows) ? rows : []
}

async function people(
  txt: string,
  skip = 0,
  limit = 20
): Promise<DirectChatPerson[]> {
  const rows = await httpService.get(`${KEY}/people`, { txt, skip, limit })
  return Array.isArray(rows) ? rows : []
}

async function thread(withUserId: string): Promise<DirectChatThread> {
  return httpService.get(`${KEY}/thread`, { withUserId })
}

async function add(payload: {
  otherUserId: string
  content: string
  _id?: string
}): Promise<{
  roomId: string
  otherUserId: string
  message: DirectChatMessage
  related: boolean
}> {
  return httpService.post(`${KEY}/message`, payload)
}

async function update(
  messageId: string,
  content: string
): Promise<DirectChatMessage> {
  return httpService.put(`${KEY}/message/${messageId}`, { content })
}

async function remove(messageId: string): Promise<void> {
  await httpService.delete(`${KEY}/message/${messageId}`, null)
}

async function markRead(roomId: string): Promise<void> {
  await httpService.put(`${KEY}/read`, { roomId })
}

async function unread(): Promise<DirectChatUnread> {
  try {
    const summary = await httpService.get(`${KEY}/unread`, null)
    return {
      related: summary?.related || 0,
      unrelated: summary?.unrelated || 0,
      byUser: summary?.byUser || {},
      hasMessages: summary?.hasMessages || {},
    }
  } catch {
    return EMPTY_DIRECT_UNREAD
  }
}
