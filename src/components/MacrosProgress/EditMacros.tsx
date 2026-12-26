import { useTranslation } from 'react-i18next'
import { getArrayOfNumbers, getFixedNumber } from '../../services/util.service'
import { setUserToEdit } from '../../store/actions/user.actions'
import { User } from '../../types/user/User'
import {
  calculateCarbCalories,
  calculateFatCalories,
  calculateProteinCalories,
} from '../../services/macros/macros.service'
import { useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { Box, Typography } from '@mui/material'
import { Goal } from '../../types/goal/Goal'
import { Macros as MacrosType } from '../../types/macros/Macros'
import { ClockPicker } from '../Pickers/ClockPicker'
import type { ClockPickerValues } from '../Pickers/ClockPicker'
import { RollingNumber } from '../RollingNumber/RollingNumber'
import { ExtraMacrosEdit } from './ExtraMacrosEdit/ExtraMacrosEdit'
import {
  scaleExtraMacros,
  type ExtraAmounts,
} from '../../services/macros/extra-macros.service'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import {
  displayFood,
  foodPickerRange,
  storeFood,
  tenthValues,
} from '../../services/units/units.service'

interface EditMacrosProps {
  goalToEdit?: Goal | Partial<Goal>
  goalRef?: React.RefObject<Goal | Partial<Goal>>
  isCustomLog?: boolean
  protein?: number
  carbs?: number
  fats?: number
  calories?: number
  /** Fiber and sugar of a custom food. Targets have their own editor. */
  extraAmounts?: ExtraAmounts
  editCustomLog?: (macros: MacrosType) => void
  onCancel?: () => void
  onSave?: () => void | false
  isEditingPer100g?: boolean
}

const CARBS_LIMIT = 800
const PROTEIN_LIMIT = 350
const FATS_LIMIT = 200

export function EditMacros({
  goalToEdit,
  goalRef,
  isCustomLog = false,
  protein,
  carbs,
  fats,
  calories,
  extraAmounts,
  editCustomLog,
  onCancel,
  onSave,
  isEditingPer100g = false,
}: EditMacrosProps) {
  const { t } = useTranslation()
  const { foodUnit } = useUnitPrefs()
  const userToEdit = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.userToEdit
  )
  const user = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.user
  )

  const storedValues = {
    carbs: getFixedNumber(
      isCustomLog
        ? carbs ?? 0
        : goalToEdit?.macros?.carbs ||
            userToEdit?.currGoal?.macros.carbs ||
            user?.currGoal?.macros.carbs ||
            0
    ),
    protein: getFixedNumber(
      isCustomLog
        ? protein ?? 0
        : goalToEdit?.macros?.protein ||
            userToEdit?.currGoal?.macros.protein ||
            user?.currGoal?.macros.protein ||
            0
    ),
    fats: getFixedNumber(
      isCustomLog
        ? fats ?? 0
        : goalToEdit?.macros?.fat ||
            userToEdit?.currGoal?.macros.fat ||
            user?.currGoal?.macros.fat ||
            0
    ),
  }
  const initialValues = {
    carbs: displayFood(storedValues.carbs, foodUnit),
    protein: displayFood(storedValues.protein, foodUnit),
    fats: displayFood(storedValues.fats, foodUnit),
  }

  const [extras, setExtras] = useState<ExtraAmounts>(
    scaleExtraMacros(extraAmounts)
  )

  const macroNameKeys: Record<string, string> = {
    carbs: 'macros.carbs',
    protein: 'macros.protein',
    fats: 'macros.fats',
  }

  /** Fiber and sugar never change the calories or the three main macros. */
  function isSameMacros(values: ClockPickerValues) {
    return (
      values.carbs === initialValues.carbs &&
      values.protein === initialValues.protein &&
      values.fats === initialValues.fats
    )
  }

  function applyMacros(values: ClockPickerValues) {
    if (isCustomLog && isSameMacros(values) && calories != null) {
      editCustomLog?.({
        calories,
        carbs: carbs ?? 0,
        protein: protein ?? 0,
        fat: fats ?? 0,
        ...extras,
      })
      return
    }

    const nextCarbs = storeFood(values.carbs, foodUnit)
    const nextProtein = storeFood(values.protein, foodUnit)
    const nextFats = storeFood(values.fats, foodUnit)
    const totalCalories =
      calculateProteinCalories(nextProtein) +
      calculateCarbCalories(nextCarbs) +
      calculateFatCalories(nextFats)

    if (isCustomLog) {
      editCustomLog?.({
        calories: totalCalories,
        carbs: nextCarbs,
        protein: nextProtein,
        fat: nextFats,
        ...extras,
      })
      return
    }

    const goalToUpdate = {
      ...goalToEdit,
      dailyCalories: totalCalories,
      macros: {
        ...goalToEdit?.macros,
        carbs: nextCarbs,
        protein: nextProtein,
        fat: nextFats,
      },
    } as Goal

    if (goalToEdit && goalRef) {
      goalRef.current = goalToUpdate
      return
    }

    const userToUpdate = {
      ...userToEdit,
      currGoal: {
        ...userToEdit?.currGoal,
        dailyCalories: totalCalories,
        macros: {
          ...userToEdit?.currGoal?.macros,
          carbs: nextCarbs,
          protein: nextProtein,
          fat: nextFats,
        },
      },
    } as User

    setUserToEdit(userToUpdate)
  }

  const keepOpen = useRef(false)

  function handleSave(values: ClockPickerValues) {
    applyMacros(values)
    keepOpen.current = onSave?.() === false
  }

  function onPickerClose() {
    if (keepOpen.current) {
      keepOpen.current = false
      return
    }
    onCancel?.()
  }

  const committedMacros = useRef(initialValues)

  function onMacrosChange(values: ClockPickerValues) {
    const committed = committedMacros.current
    if (
      values.carbs === committed.carbs &&
      values.protein === committed.protein &&
      values.fats === committed.fats
    ) {
      return
    }
    committedMacros.current = {
      carbs: values.carbs,
      protein: values.protein,
      fats: values.fats,
    }
    applyMacros(values)
  }

  function getLabel(name: string) {
    return (macroValue: number) => (
      <div className='macro-container'>
        <div className={`banner ${name}`}>
          <span className='label'>{t(macroNameKeys[name])}</span>
        </div>
        <Typography
          variant='h6'
          className='value'
        >
          <RollingNumber
            value={
              foodUnit === 'oz' ? +macroValue.toFixed(1) : +macroValue.toFixed(0)
            }
          />
          {foodUnit === 'oz' ? t('macros.oz') : t('macros.gram')}
        </Typography>
      </div>
    )
  }

  return (
    <Box className='edit-macros-container'>
      {isEditingPer100g && (
        <Typography
          variant='h6'
          className='per100g-label bold-header'
        >
          {foodUnit === 'oz' ? t('macros.per100oz') : t('macros.per100g')}
        </Typography>
      )}
      <ClockPicker
        columns={[
          {
            name: 'carbs',
            values:
              foodUnit === 'oz'
                ? tenthValues(0, foodPickerRange(0, CARBS_LIMIT, foodUnit).max)
                : (getArrayOfNumbers(0, CARBS_LIMIT) as number[]),
            label: getLabel('carbs'),
          },
          {
            name: 'protein',
            values:
              foodUnit === 'oz'
                ? tenthValues(0, foodPickerRange(0, PROTEIN_LIMIT, foodUnit).max)
                : (getArrayOfNumbers(0, PROTEIN_LIMIT) as number[]),
            label: getLabel('protein'),
          },
          {
            name: 'fats',
            values:
              foodUnit === 'oz'
                ? tenthValues(0, foodPickerRange(0, FATS_LIMIT, foodUnit).max)
                : (getArrayOfNumbers(0, FATS_LIMIT) as number[]),
            label: getLabel('fats'),
          },
        ]}
        columnValues={initialValues}
        labelsClassName='macros-title-container'
        buttonsValues={[]}
        height={150}
        onSaveValues={handleSave}
        onValuesChange={onMacrosChange}
        onClose={onPickerClose}
      >
        {isCustomLog && (
          <ExtraMacrosEdit
            values={extras}
            onChange={setExtras}
          />
        )}
      </ClockPicker>
    </Box>
  )
}
