import { store } from '../../store/store'
import { userService } from '../user/user.service'

let pendingCount = 0
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

export function getPendingRequestCount() {
  return pendingCount
}

export function subscribePendingRequests(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export async function refetchPendingRequestNotice() {
  const user = store.getState().userModule.user
  if (!user?._id) {
    pendingCount = 0
    emit()
    return
  }

  try {
    const pending = await userService.getPendingTraineeRequests(user._id)
    pendingCount = Array.isArray(pending) ? pending.length : 0
  } catch {
    pendingCount = 0
  }
  emit()
}

export function resetPendingRequestNotice() {
  pendingCount = 0
  emit()
}
