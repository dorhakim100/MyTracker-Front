import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { CustomIOSSwitch } from '../../../../CustomMui/CustomIOSSwitch/CustomIOSSwitch'
import { useUnitPrefs } from '../../../../hooks/useUnitPrefs'
import type { ExtraMacro } from '../../../../services/macros/extra-macros.service'
import {
  displayFood,
  foodPickerRange,
  pickerNumbers,
  roundTo,
  storeFood,
} from '../../../../services/units/units.service'
import { RootState } from '../../../../store/store'
import {
  ClockPicker,
  type ClockPickerValues,
} from '../../../Pickers/ClockPicker'
import { PickerSelect } from '../../../Pickers/PickerSelect'
import { SlideDialog } from '../../../SlideDialog/SlideDialog'

const PICKER_MAX = 100
const TENTHS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

interface ExtraMacroFieldProps {
  macro: ExtraMacro
  value?: number
  onChange: (value: number) => void
}

export function ExtraMacroField({
  macro,
  value = 0,
  onChange,
}: ExtraMacroFieldProps) {
  const { t } = useTranslation()
  const { foodUnit } = useUnitPrefs()
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const [isTurnedOn, setIsTurnedOn] = useState(value > 0)
  const [isPickerOpen, setIsPickerOpen] = useState(false)

  const label = t(`macros.${macro}`)
  const shown = roundTo(displayFood(value, foodUnit), 1)
  const whole = Math.floor(shown)
  const { max } = foodPickerRange(0, PICKER_MAX, foodUnit)

  function onToggle(checked: boolean) {
    setIsTurnedOn(checked)
    if (!checked) onChange(0)
  }

  function onSave(values: ClockPickerValues) {
    const next = roundTo(values.whole + values.tenth / 10, 1)
    if (next !== shown) onChange(storeFood(next, foodUnit))
  }

  return (
    <div className={`extra-macro-field ${macro}`}>
      <span className='label'>{label}</span>
      {isTurnedOn && (
        <PickerSelect
          openClock={() => setIsPickerOpen(true)}
          option={{ label, key: macro }}
          value={shown}
          afterString={t(foodUnit === 'oz' ? 'macros.oz' : 'macros.gram')}
          minWidth={120}
          className={prefs.favoriteColor}
        />
      )}
      <CustomIOSSwitch
        color={prefs.favoriteColor}
        checked={isTurnedOn}
        onChange={(_, checked) => onToggle(checked)}
        inputProps={{ 'aria-label': label }}
      />
      <SlideDialog
        open={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        type='half'
        title={label}
        component={
          <ClockPicker
            columns={[
              { name: 'whole', values: pickerNumbers(0, max) },
              {
                name: 'tenth',
                values: TENTHS,
                format: (tenth) => `.${tenth}`,
              },
            ]}
            columnValues={{ whole, tenth: Math.round((shown - whole) * 10) }}
            buttonsValues={[]}
            onSaveValues={onSave}
            onClose={() => setIsPickerOpen(false)}
          />
        }
      />
    </div>
  )
}
