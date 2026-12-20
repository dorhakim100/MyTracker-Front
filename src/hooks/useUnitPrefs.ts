import { useSelector } from 'react-redux'
import { RootState } from '../store/store'
import {
  toDistanceUnit,
  toFoodUnit,
  toHeightUnit,
  toWeightUnit,
} from '../services/units/units.service'

export function useUnitPrefs() {
  const user = useSelector((state: RootState) => state.userModule.user)
  return {
    weightUnit: toWeightUnit(user?.weightUnit),
    heightUnit: toHeightUnit(user?.heightUnit),
    foodUnit: toFoodUnit(user?.foodUnit),
    distanceUnit: toDistanceUnit(user?.distanceUnit),
  }
}
