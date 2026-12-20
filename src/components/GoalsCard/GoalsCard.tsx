import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { CustomList } from '../../CustomMui/CustomList/CustomList'
import { MacrosDonut } from '../MacrosDonut/MacrosDonut'
import { EditGoal } from '../EditGoal/EditGoal'
// import ListItemIcon from '@mui/material/ListItemIcon'
// import Typography from '@mui/material/Typography'
// import { getDateFromISO } from '../../services/util.service'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import AddIcon from '@mui/icons-material/Add'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { Goal } from '../../types/goal/Goal'
import { Checkbox } from '@mui/material'
import { showErrorMsg, showSuccessMsg } from '../../services/event-bus.service'
import { goalService } from '../../services/goal/goal.service'
import {
  optimisticUpdateUser,
  updateUser,
} from '../../store/actions/user.actions'
import { stampLoggedTodayGoalCalories } from '../../services/day/stamp-day-goal.service'
import { User } from '../../types/user/User'
import { syncUserStreaks } from '../../store/actions/streak.actions'

import { DeleteAction } from '../DeleteAction/DeleteAction'
import { capitalizeFirstLetter } from '../../services/util.service'
// import { userService } from '../../services/user/user.service'

import BalanceIcon from '@mui/icons-material/Balance'
import {
  GoalTrendDownIcon,
  GoalTrendUpIcon,
} from '../../CustomMui/CustomIcon/goal-trend-icons'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import { displayWeight } from '../../services/units/units.service'

export function GoalsCard() {
  const { t } = useTranslation()
  const { weightUnit } = useUnitPrefs()
  const user = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.user
  )

  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs
  )

  const [isAddGoalOpen, setIsAddGoalOpen] = useState(false)
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null)

  const onCloseGoalDetails = () => {
    setIsAddGoalOpen(false)
    setSelectedGoal(null)
  }

  const openModal = () => {
    setIsAddGoalOpen(true)
  }

  const saveGoal = async (goal: Goal) => {
    try {
      if (!user) return showErrorMsg(t('messages.error.saveGoal'))
      if (!goal.title) goal.title = 'My Goal'
      goal.userId = user._id

      const savedGoal = await goalService.save(goal)
      let newGoals = []

      const existingIndex = user.goals.findIndex((g) => g._id === savedGoal._id)

      if (existingIndex !== -1) {
        newGoals = user.goals.splice(existingIndex, 1, savedGoal)
      } else {
        newGoals = [savedGoal, ...user.goals]
      }

      const isActive =
        savedGoal.isSelected || savedGoal._id === user.currGoal?._id
      let newUser = {
        ...user,
        goals: newGoals,
        ...(isActive ? { currGoal: savedGoal } : {}),
      }
      if (isActive) {
        newUser = await stampLoggedTodayGoalCalories(
          newUser,
          savedGoal.dailyCalories
        )
      }
      optimisticUpdateUser(newUser)
      onCloseGoalDetails()
      await updateUser(newUser)
      if (isActive) syncUserStreaks()
      showSuccessMsg(t('messages.success.saveGoal'))
    } catch {
      showErrorMsg(t('messages.error.saveGoal'))
    }
  }

  const onAddGoal = () => {
    setSelectedGoal(null)
    openModal()
  }

  const onSelectGoal = (goal: Goal) => {
    setSelectedGoal(goal)
    openModal()
  }

  const onActivateGoal = async (goal: Goal) => {
    if (!user) return showErrorMsg(t('messages.error.saveGoal'))
    let newUser = {
      ...user,
      currGoal: goal,
      goals: user.goals.map((g) =>
        g._id === goal._id
          ? { ...g, isSelected: true }
          : { ...g, isSelected: false }
      ),
    }
    try {
      newUser = await stampLoggedTodayGoalCalories(newUser, goal.dailyCalories)
      optimisticUpdateUser(newUser)
      await goalService.selectGoal(goal._id, user._id)
      syncUserStreaks()

      showSuccessMsg(t('messages.success.saveGoal'))
    } catch {
      showErrorMsg(t('messages.error.saveGoal'))
      optimisticUpdateUser(user as User)
    }
  }

  const onDeleteGoal = async (goal: Goal) => {
    if (!user || goal.isSelected)
      return showErrorMsg(t('messages.error.deleteGoal'))

    try {
      await goalService.remove(goal._id)
      const newUser = {
        ...user,
        goals: user.goals.filter((g) => g._id !== goal._id),
      }
      await updateUser(newUser)

      showSuccessMsg(t('messages.success.deleteGoal'))
    } catch {
      showErrorMsg(t('messages.error.deleteGoal'))
      optimisticUpdateUser(user as User)
    }
  }

  const getTargetIcon = (target: string) => {
    if (target === 'lose') return <GoalTrendDownIcon />
    if (target === 'maintain') return <BalanceIcon />
    if (target === 'gain') return <GoalTrendUpIcon />
  }

  if (!user || !user.goals) return null

  return (
    <>
      <div className='goals-card'>
        <CustomButton
          text={t('goal.addGoal')}
          icon={<AddIcon />}
          onClick={onAddGoal}
          fullWidth
        />
        <CustomList
          items={user.goals}
          getKey={(goal) => goal._id}
          renderPrimaryText={(goal) => goal.title}
          renderLeft={(goal) => (
            <div className='goal-left'>
              {getTargetIcon(goal.target)}
              <MacrosDonut
                protein={goal.macros?.protein || 0}
                carbs={goal.macros?.carbs || 0}
                fats={goal.macros?.fat || 0}
              />
            </div>
          )}
          renderSecondaryText={(goal) =>
            `${capitalizeFirstLetter(goal.target)} - ${displayWeight(
              goal.targetWeight || 80,
              weightUnit
            )} ${t(weightUnit === 'lbs' ? 'weight.lbs' : 'weight.kg')} - ${goal.dailyCalories.toFixed(0)} kcal`
          }
          renderRight={(goal) => (
            // <ListItemIcon>
            //   <Typography variant='body2'>
            //     {getDateFromISO(new Date().toISOString())}
            //   </Typography>
            // </ListItemIcon>
            <Checkbox
              className={`${prefs.favoriteColor}`}
              checked={goal.isSelected}
              onClick={(ev) => {
                ev.stopPropagation()
                if (goal.isSelected) return
                onActivateGoal(goal)
              }}
            />
          )}
          onItemClick={onSelectGoal}
          className={`${prefs.isDarkMode ? 'dark-mode' : ''}`}
          isSwipeable={(goal) => !goal.isSelected}
          // isSwipeable={true}
          renderRightSwipeActions={(goal) => (
            <DeleteAction
              item={goal}
              onDeleteItem={onDeleteGoal}
            />
          )}
        />
      </div>
      <SlideDialog
        open={isAddGoalOpen}
        onClose={onCloseGoalDetails}
        component={
          <EditGoal
            saveGoal={saveGoal}
            selectedGoal={selectedGoal}
          />
        }
        title={selectedGoal ? t('goal.editGoal') : t('goal.addGoal')}
        type='full'
      />
    </>
  )
}
