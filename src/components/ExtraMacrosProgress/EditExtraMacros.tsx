import { useRef, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { Box, Typography } from '@mui/material'

import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import type {
  ExtraAmounts,
  ExtraMacro,
} from '../../services/macros/extra-macros.service'
import {
  displayFood,
  foodPickerRange,
  pickerNumbers,
  storeFood,
  tenthValues,
} from '../../services/units/units.service'
import type { Goal } from '../../types/goal/Goal'
import { EXTRA_MACRO_COLORS } from '../ExtraMacros/ExtraMacros'
import { ClockPicker, type ClockPickerValues } from '../Pickers/ClockPicker'
import { RollingNumber } from '../RollingNumber/RollingNumber'
import { extraMacrosProgressNs } from './locals'
import './locals'

const TARGET_LIMITS: Record<ExtraMacro, number> = { fiber: 150, sugar: 400 }

interface EditExtraMacrosProps {
  /** The tracked values. Each one gets a column. */
  macros: ExtraMacro[]
  goalToEdit: Goal | Partial<Goal>
  goalRef: RefObject<Goal | Partial<Goal>>
  onCancel: () => void
  onSave: () => void | false
}

export function EditExtraMacros({
  macros,
  goalToEdit,
  goalRef,
  onCancel,
  onSave,
}: EditExtraMacrosProps) {
  const { t } = useTranslation()
  const { t: tEdit } = useTranslation(extraMacrosProgressNs)
  const { foodUnit } = useUnitPrefs()
  const keepOpen = useRef(false)

  const initialValues: ClockPickerValues = {}
  for (const macro of macros) {
    initialValues[macro] = displayFood(
      goalToEdit.macros?.[macro] ?? 0,
      foodUnit
    )
  }

  /** Fiber and sugar never change the calories or the three main macros. */
  function applyTargets(values: ClockPickerValues) {
    const changed: ExtraAmounts = {}
    for (const macro of macros) {
      if (values[macro] === initialValues[macro]) continue
      changed[macro] = storeFood(values[macro], foodUnit)
    }
    goalRef.current = {
      ...goalToEdit,
      macros: { ...goalToEdit.macros, ...changed },
    } as Goal
  }

  function onSaveValues(values: ClockPickerValues) {
    applyTargets(values)
    keepOpen.current = onSave() === false
  }

  function onPickerClose() {
    if (keepOpen.current) {
      keepOpen.current = false
      return
    }
    onCancel()
  }

  function getColumnValues(macro: ExtraMacro) {
    const { max } = foodPickerRange(0, TARGET_LIMITS[macro], foodUnit)
    return foodUnit === 'oz' ? tenthValues(0, max) : pickerNumbers(0, max)
  }

  function getLabel(macro: ExtraMacro) {
    return (value: number) => (
      <div className='macro-container'>
        <div className={`banner ${EXTRA_MACRO_COLORS[macro]}`}>
          <span className='label'>{tEdit(`${macro}Target`)}</span>
        </div>
        <Typography variant='h6' className='value'>
          <RollingNumber value={value} />
          {foodUnit === 'oz' ? t('macros.oz') : t('macros.gram')}
        </Typography>
      </div>
    )
  }

  return (
    <Box className='edit-macros-container'>
      <ClockPicker
        columns={macros.map((macro) => ({
          name: macro,
          values: getColumnValues(macro),
          label: getLabel(macro),
        }))}
        columnValues={initialValues}
        labelsClassName='macros-title-container extra-macros-labels'
        buttonsValues={[]}
        height={150}
        onSaveValues={onSaveValues}
        onValuesChange={applyTargets}
        onClose={onPickerClose}
      />
    </Box>
  )
}
