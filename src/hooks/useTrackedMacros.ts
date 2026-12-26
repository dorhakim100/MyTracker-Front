import { useMemo } from 'react'
import { useSelector } from 'react-redux'
import { getTrackedMacros } from '../services/macros/extra-macros.service'
import { RootState } from '../store/store'

export function useTrackedMacros() {
  const isTrackFiber = useSelector(
    (state: RootState) => state.userModule.user?.isTrackFiber
  )
  const isTrackSugar = useSelector(
    (state: RootState) => state.userModule.user?.isTrackSugar
  )
  return useMemo(
    () => getTrackedMacros({ isTrackFiber, isTrackSugar }),
    [isTrackFiber, isTrackSugar]
  )
}
