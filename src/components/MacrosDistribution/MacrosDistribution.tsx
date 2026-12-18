import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, Typography } from '@mui/material'
import { Macros } from '../Macros/Macros'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { EditIcon } from '../EditIcon/EditIcon'
import { CustomIcon } from '../../CustomMui/CustomIcon/CustomIcon'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { MacrosDistributionEdit } from './MacrosDistributionEdit'
import { MacrosDonut } from '../MacrosDonut/MacrosDonut'
import { DayGoalEdit } from '../DayGoalEdit/DayGoalEdit'

interface MacrosDistributionProps {
  protein: number
  carbs: number
  fats: number
  hideEditAndHeader?: boolean
  className?: string
  isGoal?: boolean
  currentProtein?: number
  currentCarbs?: number
  currentFats?: number
  currentCalories?: number
  goalCalories?: number
}

export const proteinColor = 'var(--macro-protein)'
export const carbsColor = 'var(--macro-carbs)'
export const fatsColor = 'var(--macro-fats)'

export function MacrosDistribution({
  protein,
  carbs,
  fats,
  hideEditAndHeader = false,
  className = '',
  isGoal = false,
  currentProtein,
  currentCarbs,
  currentFats,
  currentCalories,
  goalCalories,
}: MacrosDistributionProps) {
  const { t } = useTranslation()
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs,
  )

  const [open, setOpen] = useState(false)
  const onClose = () => {
    setOpen(false)
  }

  const edit = () => {
    setOpen(true)
  }

  return (
    <>
      <Card
        className={`card macros-distribution ${
          prefs.isDarkMode ? 'dark-mode' : ''
        } ${className} ${prefs.favoriteColor}`}
      >
        {!hideEditAndHeader && (
          <div className="title-row">
            <CustomIcon name="distribution" size="m" padded={false} />
            <Typography variant="h5" className="bold-header">
              {t('macros.distribution')}
            </Typography>
          </div>
        )}
        {!hideEditAndHeader && <EditIcon onClick={edit} />}
        <MacrosDonut
          protein={protein}
          carbs={carbs}
          fats={fats}
          showProgress={!isGoal}
          currentProtein={currentProtein}
          currentCarbs={currentCarbs}
          currentFats={currentFats}
          currentCalories={currentCalories}
          goalCalories={goalCalories}
        />

        <Macros protein={protein} carbs={carbs} fats={fats} />
      </Card>
      <SlideDialog
        open={open}
        onClose={onClose}
        component={
          <DayGoalEdit
            open={open}
            onClose={onClose}
            successMessage={t('messages.success.updateMacros')}
            errorMessage={t('messages.error.updateMacros')}
            renderEditor={(slot) => (
              <MacrosDistributionEdit
                goalToEdit={slot.goalToEdit}
                goalRef={slot.goalRef}
                onCancel={slot.onCancel}
                onSave={slot.onSave}
              />
            )}
          />
        }
        title={t('macros.editDistribution')}
      />
    </>
  )
}
