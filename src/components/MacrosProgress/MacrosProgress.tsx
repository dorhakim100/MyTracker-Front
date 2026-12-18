import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, Typography } from '@mui/material'

import { CircularProgress } from '../CircularProgress/CircularProgress'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { EditIcon } from '../EditIcon/EditIcon'
import { CustomIcon } from '../../CustomMui/CustomIcon/CustomIcon'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { GoalBanner } from '../GoalBanner/GoalBanner'
import { EditMacros } from './EditMacros'
import { DayGoalEdit } from '../DayGoalEdit/DayGoalEdit'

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
    (stateSelector: RootState) => stateSelector.systemModule.prefs
  )

  const [openModal, setOpenModal] = useState(false)

  const { t } = useTranslation()
  const macros = [
    {
      nameKey: 'macros.carbs' as const,
      name: 'Carbs',
      value: carbs,
      color: prefs.isDarkMode ? carbsColorDarkMode : carbsColor,
    },
    {
      nameKey: 'macros.protein' as const,
      name: 'Protein',
      value: protein,
      color: prefs.isDarkMode ? proteinColorDarkMode : proteinColor,
    },
    {
      nameKey: 'macros.fats' as const,
      name: 'Fats',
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
        <div className='title-row'>
          <CustomIcon
            name='macros'
            size='m'
            padded={false}
          />
          <Typography
            variant='h5'
            className='bold-header'
          >
            {t('macros.macros')}
          </Typography>
        </div>
        {isEditButton && <EditIcon onClick={edit} />}
        <div className='macros-container'>
          {macros.map((macro) => (
            <div
              className={`macro-container ${macro.name.toLowerCase()}`}
              key={`progress-${macro.name}`}
            >
              <CircularProgress
                value={macro.value.percentage}
                text={`${macro.value.gram.toFixed(0)}`}
                color={macro.color}
              />
              <span>{t(macro.nameKey)}</span>
              <GoalBanner
                current={(
                  (macro.value.percentage / 100) *
                  macro.value.gram
                ).toFixed(0)}
                goal={macro.value.gram.toFixed(0)}
              />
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
            successMessage={t('messages.success.updateMacros')}
            errorMessage={t('messages.error.updateMacros')}
            renderEditor={(slot) => (
              <EditMacros
                goalToEdit={slot.goalToEdit}
                goalRef={slot.goalRef}
                onCancel={slot.onCancel}
                onSave={slot.onSave}
              />
            )}
          />
        }
        title={t('macros.editMacros')}
        // onSave={onSave}
      />
    </>
  )
}
