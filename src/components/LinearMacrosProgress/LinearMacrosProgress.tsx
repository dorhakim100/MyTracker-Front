import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'

import { CustomLinearProgress } from '../../CustomMui/CustomLinearProgress/CustomLinearProgress'
import { Divider } from '@mui/material'
import {
  isDayGoal,
  standingDayGoal,
} from '../../services/day/day-goal.service'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import { displayFood } from '../../services/units/units.service'

const caloriesColor = 'var(--primary-color)'

const proteinColor = 'var(--macro-protein)'
const carbsColor = 'var(--macro-carbs)'
const fatsColor = 'var(--macro-fats)'

interface LinearMacrosProgressProps {
  caloriesProgress?: number
  proteinProgress?: number
  carbsProgress?: number
  fatsProgress?: number
}

export function LinearMacrosProgress({
  caloriesProgress,
  proteinProgress,
  carbsProgress,
  fatsProgress,
}: LinearMacrosProgressProps) {
  const { t } = useTranslation()
  const { foodUnit } = useUnitPrefs()
  const foodLabel = foodUnit === 'oz' ? t('macros.oz') : t('macros.gram')
  const user = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.user
  )
  const selectedDay = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.selectedDay
  )
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs
  )
  const targets = isDayGoal(selectedDay?.dayGoal)
    ? selectedDay.dayGoal
    : standingDayGoal(user?.currGoal)
  if (user)
    return (
      <div className='linear-macros-progress'>
        {caloriesProgress !== undefined && (
          <CustomLinearProgress
            currentValue={caloriesProgress + ''}
            goalValue={targets.calories + ''}
            value={(caloriesProgress / targets.calories) * 100}
            header={t('macros.calories')}
            color={caloriesColor}
          />
        )}
        <Divider className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`} />
        {proteinProgress !== undefined && (
          <CustomLinearProgress
            currentValue={displayFood(proteinProgress, foodUnit) + ''}
            goalValue={displayFood(targets.protein, foodUnit) + ''}
            value={(proteinProgress / targets.protein) * 100}
            header={t('macros.protein')}
            color={proteinColor}
            isGram={true}
            unitLabel={foodLabel}
          />
        )}
        <Divider className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`} />
        {carbsProgress !== undefined && (
          <CustomLinearProgress
            currentValue={displayFood(carbsProgress, foodUnit) + ''}
            goalValue={displayFood(targets.carbs, foodUnit) + ''}
            value={(carbsProgress / targets.carbs) * 100}
            header={t('macros.carbs')}
            color={carbsColor}
            isGram={true}
            unitLabel={foodLabel}
          />
        )}
        <Divider className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`} />
        {fatsProgress !== undefined && (
          <CustomLinearProgress
            currentValue={displayFood(fatsProgress, foodUnit) + ''}
            goalValue={displayFood(targets.fat, foodUnit) + ''}
            value={(fatsProgress / targets.fat) * 100}
            header={t('macros.fats')}
            color={fatsColor}
            isGram={true}
            unitLabel={foodLabel}
          />
        )}
      </div>
    )
}
