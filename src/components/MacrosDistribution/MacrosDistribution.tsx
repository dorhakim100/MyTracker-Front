import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, Typography } from '@mui/material'
import { Macros } from '../Macros/Macros'
import { useSelector } from 'react-redux'
import { RootState, store } from '../../store/store'
import { EditIcon } from '../EditIcon/EditIcon'
import { CustomIcon } from '../../CustomMui/CustomIcon/CustomIcon'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import {
  optimisticUpdateUser,
  updateUser,
} from '../../store/actions/user.actions'
import { syncUserStreaks } from '../../store/actions/streak.actions'
import { showSuccessMsg, showErrorMsg } from '../../services/event-bus.service'
import { User } from '../../types/user/User'
import { setIsLoading } from '../../store/actions/system.actions'
import { MacrosDistributionEdit } from './MacrosDistributionEdit'
import { MacrosDonut } from '../MacrosDonut/MacrosDonut'
import { goalService } from '../../services/goal/goal.service'
import { stampLoggedTodayGoalCalories } from '../../services/day/stamp-day-goal.service'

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
    (stateSelector: RootState) => stateSelector.systemModule.prefs
  )

  const user = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.user
  )

  const [open, setOpen] = useState(false)
  const onClose = () => {
    setOpen(false)
  }

  const edit = () => {
    setOpen(true)
  }

  const onSave = async () => {
    const userToEdit = store.getState().userModule.userToEdit
    try {
      if (!userToEdit || !user) return
      setIsLoading(true)
      onClose()
      const savedGoal = await goalService.save({ ...userToEdit.currGoal })
      let nextUser = { ...userToEdit, currGoal: savedGoal }
      nextUser = await stampLoggedTodayGoalCalories(
        nextUser,
        savedGoal.dailyCalories
      )
      optimisticUpdateUser(nextUser)
      await updateUser(nextUser)
      syncUserStreaks()
      showSuccessMsg(t('messages.success.updateMacros'))
    } catch {
      showErrorMsg(t('messages.error.updateMacros'))
      optimisticUpdateUser(user as User)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <Card
        className={`card macros-distribution ${
          prefs.isDarkMode ? 'dark-mode' : ''
        } ${className} ${prefs.favoriteColor}`}
      >
        {!hideEditAndHeader && (
          <div className='title-row'>
            <CustomIcon
              name='distribution'
              size='m'
              padded={false}
            />
            <Typography
              variant='h5'
              className='bold-header'
            >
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

        <Macros
          protein={protein}
          carbs={carbs}
          fats={fats}
        />
      </Card>
      <SlideDialog
        open={open}
        onClose={onClose}
        component={
          <MacrosDistributionEdit
            onCancel={onClose}
            onSave={onSave}
          />
        }
        // onSave={onSave}
      />
    </>
  )
}
