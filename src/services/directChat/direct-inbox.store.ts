import {
  DirectChatInboxEvent,
  DirectChatInboxRow,
  DirectChatPerson,
  DirectChatPreview,
} from '../../types/directChat/DirectChat'
import { directChatService } from './direct-chat.service'
import {
  clearDirectUserUnread,
  getActiveDirectChat,
  refetchDirectUnread,
} from './direct-unread.store'

let rows: DirectChatInboxRow[] = []
let loaded = false
const listeners = new Set<() => void>()
const previews = new Map<string, DirectChatPreview>()

export function getDirectChatPreview(otherUserId: string) {
  return previews.get(otherUserId)
}

function emit() {
  listeners.forEach((listener) => listener())
}

function sortRows(nextRows: DirectChatInboxRow[]) {
  return [...nextRows].sort((a, b) =>
    String(b.lastMessageAt || '').localeCompare(String(a.lastMessageAt || ''))
  )
}

function upsertRow(nextRow: DirectChatInboxRow) {
  rows = sortRows([
    nextRow,
    ...rows.filter(
      (row) =>
        row.roomId !== nextRow.roomId &&
        row.otherUser._id !== nextRow.otherUser._id
    ),
  ])
  emit()
}

export function getDirectInbox() {
  return rows
}

export function subscribeDirectInbox(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function isDirectInboxLoaded() {
  return loaded
}

export async function loadDirectInbox() {
  rows = await directChatService.inbox()
  loaded = true
  emit()
}

export function resetDirectInbox() {
  rows = []
  loaded = false
  previews.clear()
  emit()
}

export function rememberDirectChatPreview(
  otherUserId: string,
  preview: DirectChatPreview
) {
  if (!otherUserId || !preview.roomId) return
  previews.set(otherUserId, preview)
}

export function applyDirectInboxEvent(payload?: DirectChatInboxEvent) {
  if (!payload?.roomId || !payload.otherUser?._id) return

  const otherUserId = payload.otherUser._id
  const existing = rows.find(
    (row) => row.roomId === payload.roomId || row.otherUser._id === otherUserId
  )
  const isActive = getActiveDirectChat() === otherUserId
  const unreadCount = isActive
    ? 0
    : payload.incrementUnread
      ? (existing?.unreadCount || 0) + 1
      : existing?.unreadCount || 0

  rememberDirectChatPreview(otherUserId, {
    roomId: payload.roomId,
    lastMessageAt: payload.lastMessageAt || existing?.lastMessageAt || '',
    lastMessageText: payload.lastMessageText ?? existing?.lastMessageText ?? '',
  })

  upsertRow({
    roomId: payload.roomId,
    otherUser: payload.otherUser,
    lastMessageAt: payload.lastMessageAt || existing?.lastMessageAt || '',
    lastMessageText: payload.lastMessageText ?? existing?.lastMessageText ?? '',
    unreadCount,
    related: payload.related ?? existing?.related ?? false,
  })
}

export function markInboxRoomRead(otherUserId?: string) {
  if (!otherUserId) return
  const existing = rows.find((row) => row.otherUser._id === otherUserId)
  if (!existing || existing.unreadCount === 0) return
  upsertRow({
    ...existing,
    unreadCount: 0,
  })
}

export async function syncDirectChatRead(otherUserId?: string) {
  if (!otherUserId) return
  const existing = rows.find((row) => row.otherUser._id === otherUserId)
  markInboxRoomRead(otherUserId)
  clearDirectUserUnread(otherUserId, existing?.related)
  await refetchDirectUnread()
}

export function applyLeftDirectChat(otherUser: DirectChatPerson) {
  const preview = previews.get(otherUser._id)
  const existing = rows.find((row) => row.otherUser._id === otherUser._id)
  const roomId = preview?.roomId || existing?.roomId
  if (!roomId) return

  upsertRow({
    roomId,
    otherUser,
    lastMessageAt:
      preview?.lastMessageAt || existing?.lastMessageAt || new Date().toISOString(),
    lastMessageText: preview?.lastMessageText ?? existing?.lastMessageText ?? '',
    unreadCount: 0,
    related: existing?.related ?? false,
  })
}
