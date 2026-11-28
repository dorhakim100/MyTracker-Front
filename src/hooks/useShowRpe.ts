import { useSelector } from 'react-redux'
import { RootState } from '../store/store'

export function useShowRpe() {
  const isRpeRir = useSelector(
    (state: RootState) => state.userModule.user?.isRpeRir
  )
  return isRpeRir !== false
}
