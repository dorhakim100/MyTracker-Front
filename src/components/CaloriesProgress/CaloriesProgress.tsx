import { useTranslation } from 'react-i18next'
import { Card, Typography } from '@mui/material'
// import {Slider} from '@mui/material'
import { CircularProgress } from '../CircularProgress/CircularProgress'

import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { useMemo, useState } from 'react'
import { CaloriesEdit } from './CaloriesEdit'
import { DayGoalEdit } from '../DayGoalEdit/DayGoalEdit'

import { EditIcon } from '../EditIcon/EditIcon'
import { CustomIcon } from '../../CustomMui/CustomIcon/CustomIcon'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { HealthActivity } from '../HealthActivity/HealthActivity'
// import { GoalBanner } from '../GoalBanner/GoalBanner'
import { streakTypes } from '../../types/user/User'
import { roundToNearest50 } from '../../services/macros/macros.service'
import { LiveStreak } from '../LiveStreak/LiveStreak'
// import FlagIcon from '@mui/icons-material/Flag'

interface CaloriesProgressProps {
  percentageValue?: number
  current: number
  goal: number
  isEditButton?: boolean
  enableHistory?: boolean
}

export function CaloriesProgress({
  current,
  isEditButton = true,
  goal,
  enableHistory = false,
}: CaloriesProgressProps) {
  const { t } = useTranslation()
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs
  )

  const user = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.user
  )

  const [openModal, setOpenModal] = useState(false)
  const [openHistory, setOpenHistory] = useState(false)

  const { streaks } = user || {}

  const activeStreaks = useMemo(() => {
    return Object.values(streaks || {}).filter((streak) => streak.count > 0)
  }, [streaks])

  const currentValue = useMemo(() => {
    return +current.toFixed(0)
  }, [current])

  const edit = () => {
    setOpenModal(true)
  }

  const onClose = () => {
    setOpenModal(false)
  }

  function getPercentageValue() {
    return (currentValue / (goal || 1)) * 100
  }

  return (
    <>
      <Card
        className={`card calories-progress ${
          enableHistory ? 'is-history' : ''
        } ${prefs.isDarkMode ? 'dark' : ''} ${prefs.favoriteColor}`}
        onClick={enableHistory ? () => setOpenHistory(true) : undefined}
      >
        <div className='title-row'>
          <CustomIcon
            name='calories'
            size='m'
            padded={false}
          />
          <Typography
            variant='h5'
            className='bold-header'
          >
            {t('macros.calories')}
          </Typography>
          {activeStreaks.length === 1 &&
            activeStreaks[0].type === streakTypes.consumed && (
              <LiveStreak
                count={activeStreaks[0].count || 0}
                size='large'
              />
            )}
        </div>
        {isEditButton && <EditIcon onClick={edit} />}
        <div className='goal-container'>
          {/* <GoalBanner
            current={currentValue}
            goal={roundToNearest50(goal || 0)}
          />
    */}
        </div>
        <CircularProgress
          value={getPercentageValue()}
          // text={`${valueToShow}`}
          text={`${currentValue}`}
          afterText={`${roundToNearest50(goal || 0)}`}
        />
      </Card>
      <SlideDialog
        open={openModal}
        onClose={onClose}
        component={
          <DayGoalEdit
            open={openModal}
            onClose={onClose}
            successMessage={t('messages.success.updateCalories')}
            errorMessage={t('messages.error.updateCalories')}
            renderEditor={(slot) => (
              <CaloriesEdit
                goalToEdit={slot.goalToEdit}
                goalRef={slot.goalRef}
                onCancel={slot.onCancel}
                onSave={slot.onSave}
              />
            )}
          />
        }
        title={t('macros.editCalories')}
        // onSave={onSave}
      />
      {enableHistory && (
        <SlideDialog
          open={openHistory}
          onClose={() => setOpenHistory(false)}
          type='full'
          title={t('macros.calories')}
          component={<HealthActivity source='intake' />}
        />
      )}
    </>
  )
}
