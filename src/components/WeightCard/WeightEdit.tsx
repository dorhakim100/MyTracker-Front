import { getArrayOfNumbers } from '../../services/util.service'
import { ClockPicker } from '../Pickers/ClockPicker'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import {
  displayWeight,
  storeWeight,
  weightPickerRange,
} from '../../services/units/units.service'

interface WeightEditProps {
  value: number
  onChange: (value: number) => void
  isHideSaveButton?: boolean
  onClose?: () => void
}

export function WeightEdit({
  value,
  onChange,
  isHideSaveButton = false,
  onClose = () => {},
}: WeightEditProps) {
  const { weightUnit } = useUnitPrefs()
  const range = weightPickerRange(30, 150, weightUnit)

  return (
    <ClockPicker
      value={displayWeight(value, weightUnit)}
      onChange={(_, next) => onChange(storeWeight(next, weightUnit))}
      onClose={onClose}
      minValue={range.min}
      maxValue={range.max}
      valuesToDisplay={getArrayOfNumbers(range.min, range.max) as number[]}
      isButtonsVisible={false}
      isSaveCancelButtonsVisible={!isHideSaveButton}
    />
  )
}
