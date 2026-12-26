import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, Typography } from '@mui/material'

import { CircularProgress } from '../CircularProgress/CircularProgress'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { EditIcon } from '../EditIcon/EditIcon'
import { CustomIcon } from '../../CustomMui/CustomIcon/CustomIcon'
import { MacroIcon } from '../MacroIcon/MacroIcon'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { GoalBanner } from '../GoalBanner/GoalBanner'
import { DayGoalEdit } from '../DayGoalEdit/DayGoalEdit'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import { displayFood } from '../../services/units/units.service'
import { FillProgress } from '../../CustomMui/FillProgress/FillProgress'

const proteinColor = 'var(--macro-protein)'
const carbsColor = 'var(--macro-carbs)'
const fatsColor = 'var(--macro-fats)'

const proteinColorDarkMode = 'var(--macro-protein-dark)'
const carbsColorDarkMode = 'var(--macro-carbs-dark)'
const fatsColorDarkMode = 'var(--macro-fats-dark)'

interface Macro {
  percentage: number
  gram: number
}
interface MacrosProgressProps {
  protein: Macro
  carbs: Macro
  fats: Macro
  isEditButton?: boolean
}

export function MacrosProgress({
  protein,
  carbs,
  fats,
  isEditButton = true,
}: MacrosProgressProps) {
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs,
  )

  const [openModal, setOpenModal] = useState(false)

  const { t } = useTranslation()
  const { foodUnit } = useUnitPrefs()
  const macros = [
    {
      nameKey: 'macros.carbs' as const,
      name: 'Carbs',
      icon: 'carbs',
      value: carbs,
      color: prefs.isDarkMode ? carbsColorDarkMode : carbsColor,
    },
    {
      nameKey: 'macros.protein' as const,
      name: 'Protein',
      icon: 'proteins',
      value: protein,
      color: prefs.isDarkMode ? proteinColorDarkMode : proteinColor,
    },
    {
      nameKey: 'macros.fats' as const,
      name: 'Fats',
      icon: 'fats',
      value: fats,
      color: prefs.isDarkMode ? fatsColorDarkMode : fatsColor,
    },
  ]

  const edit = () => {
    setOpenModal(true)
  }

  const onClose = () => {
    setOpenModal(false)
  }

  return (
    <>
      <Card
        className={`card macros-progress ${
          prefs.isDarkMode ? 'dark-mode' : ''
        } ${prefs.favoriteColor}`}
      >
        <div className="title-row">
          <CustomIcon name="macros" size="m" padded={false} />
          <Typography variant="h5" className="bold-header">
            {t('macros.macros')}
          </Typography>
        </div>
        {isEditButton && <EditIcon onClick={edit} />}
        <div className="macros-container">
          {macros.map((macro) => (
            <div
              className={`macro-container ${macro.name.toLowerCase()}`}
              key={`progress-${macro.name}`}
            >
              <CircularProgress
                value={macro.value.percentage}
                text={`${displayFood(macro.value.gram, foodUnit).toFixed(
                  foodUnit === 'oz' ? 1 : 0,
                )}`}
                color={macro.color}
              />
              <span>{t(macro.nameKey)}</span>
              <FillProgress
                value={macro.value.percentage}
                color={macro.color}
                position="bottom"
                className={`macros-progress-container ${macro.name.toLowerCase()}`}
                display={true}
              >
                <GoalBanner
                  current={displayFood(
                    (macro.value.percentage / 100) * macro.value.gram,
                    foodUnit,
                  ).toFixed(foodUnit === 'oz' ? 1 : 0)}
                  goal={displayFood(macro.value.gram, foodUnit).toFixed(
                    foodUnit === 'oz' ? 1 : 0,
                  )}
                  afterValue={foodUnit}
                  icon={<MacroIcon macro={macro.icon} />}
                />
              </FillProgress>
            </div>
          ))}
        </div>
      </Card>
      <SlideDialog
        open={openModal}
        onClose={onClose}
        component={
          <DayGoalEdit
            open={openModal}
            onClose={onClose}
            field="macros"
            successMessage={t('messages.success.updateMacros')}
            errorMessage={t('messages.error.updateMacros')}
          />
        }
        title={t('goal.editGoal')}
        type="half"
        // onSave={onSave}
      />
    </>
  )
}
