import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { Card, Typography } from '@mui/material'
import ReplayIcon from '@mui/icons-material/Replay'

import { CircularProgress } from '../../../../components/CircularProgress/CircularProgress'
import { NoResults } from '../../../../components/NoResults/NoResults'
import { Chevron } from '../../../../CustomMui/Chevron/Chevron'
import { CustomButton } from '../../../../CustomMui/CustomButton/CustomButton'
import { CustomIcon } from '../../../../CustomMui/CustomIcon/CustomIcon'
import { CustomSkeleton } from '../../../../CustomMui/CustomSkeleton/CustomSkeleton'
import { getPercentage } from '../../../../services/util.service'
import {
  setActiveRoute,
  setSlideDirection,
} from '../../../../store/actions/system.actions'
import { RootState } from '../../../../store/store'
import { workoutsWeekNs } from './locals'
import { getWorkoutWeeks, WorkoutWeek } from './utils'
import { WorkoutWeekRow } from './WorkoutWeekRow/WorkoutWeekRow'

interface WorkoutsWeekProps {
  forUserId: string
}

export function WorkoutsWeek({ forUserId }: WorkoutsWeekProps) {
  const { t } = useTranslation(workoutsWeekNs)
  const { t: tApp } = useTranslation()
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const isDashboard = useSelector(
    (state: RootState) => state.systemModule.isDashboard
  )
  // Starting or removing today's workout changes the counts
  const todayWorkoutId = useSelector(
    (state: RootState) => state.workoutModule.todaySessionDay?.workoutId
  )

  const [workoutWeeks, setWorkoutWeeks] = useState<WorkoutWeek[] | null>(null)
  const [hasError, setHasError] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const next = await getWorkoutWeeks(forUserId)
        if (cancelled) return
        setWorkoutWeeks(next)
        setHasError(false)
      } catch {
        if (!cancelled) setHasError(true)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [forUserId, todayWorkoutId, retryCount])

  function onOpenWorkouts() {
    setSlideDirection(1)
    setActiveRoute('/lift-mate/workouts')
  }

  function onRetry() {
    setHasError(false)
    setRetryCount(retryCount + 1)
  }

  function renderContent() {
    if (!workoutWeeks && hasError) {
      return (
        <div className='workouts-week-message' role='status'>
          <Typography variant='body1'>{t('error')}</Typography>
          <CustomButton
            text={tApp('common.tryAgain')}
            icon={<ReplayIcon />}
            onClick={onRetry}
          />
        </div>
      )
    }

    if (!workoutWeeks) {
      return (
        <div className='workouts-week-content'>
          <CustomSkeleton
            variant='circular'
            width={100}
            height={100}
            isDarkMode={prefs.isDarkMode}
          />
          <CustomSkeleton
            variant='rounded'
            height={120}
            isDarkMode={prefs.isDarkMode}
          />
        </div>
      )
    }

    if (workoutWeeks.length === 0) {
      return (
        <div className='workouts-week-message'>
          <NoResults text={tApp('workout.noActiveWorkouts')} />
        </div>
      )
    }

    const done = workoutWeeks.reduce((sum, item) => sum + item.doneTimes, 0)
    const total = workoutWeeks.reduce((sum, item) => sum + item.timesPerWeek, 0)
    const left = total - done

    return (
      <div className='workouts-week-content'>
        <div className='workouts-week-summary'>
          <CircularProgress
            value={getPercentage(done, total)}
            text={`${done}`}
          />
          <span className='workouts-week-total'>{t('outOf', { total })}</span>
          <span className='workouts-week-left'>
            {left > 0 ? t('left', { count: left }) : t('allDone')}
          </span>
        </div>
        <div className='workouts-week-list'>
          {workoutWeeks.map((workoutWeek) => (
            <WorkoutWeekRow
              key={workoutWeek.workout._id}
              workoutWeek={workoutWeek}
            />
          ))}
        </div>
      </div>
    )
  }

  return (
    <Card
      className={`card workouts-week-container ${
        prefs.isDarkMode ? 'dark-mode' : ''
      } ${prefs.favoriteColor}`}
    >
      <div className='title-row'>
        <CustomIcon name='workout' size='m' padded={false} />
        <Typography variant='h5' className='bold-header'>
          {t('title')}
        </Typography>
        {/* The trainer dashboard has no workouts route */}
        {!isDashboard && (
          <CustomButton
            isIcon={true}
            icon={<Chevron />}
            variant='flat'
            size='small'
            ariaLabel={t('openWorkouts')}
            onClick={onOpenWorkouts}
          />
        )}
      </div>
      {renderContent()}
    </Card>
  )
}
