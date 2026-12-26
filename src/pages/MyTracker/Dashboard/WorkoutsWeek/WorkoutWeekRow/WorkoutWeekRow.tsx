import { useTranslation } from 'react-i18next'
import DoneAllIcon from '@mui/icons-material/DoneAll'

import { InstructionsTypeBadge } from '../../../../../components/InstructionsTypeBadge/InstructionsTypeBadge'
import { MarqueeText } from '../../../../../components/MarqueeText/MarqueeText'
import { workoutsWeekNs } from '../locals'
import { WorkoutWeek } from '../utils'

interface WorkoutWeekRowProps {
  workoutWeek: WorkoutWeek
}

export function WorkoutWeekRow({ workoutWeek }: WorkoutWeekRowProps) {
  const { t } = useTranslation(workoutsWeekNs)
  const { workout, week, doneTimes, timesPerWeek } = workoutWeek

  return (
    <div className='workout-week-row-container'>
      <div className='workout-week-info'>
        <MarqueeText variant='body1' className='workout-week-name'>
          {workout.name}
        </MarqueeText>
        <div className='workout-week-meta'>
          <span className='workout-week-number'>
            {t('week', { number: week.weekNumber })}
          </span>
          <InstructionsTypeBadge type={week.type} size='small' />
        </div>
      </div>
      {week.isDone ? (
        <DoneAllIcon
          className='workout-week-done'
          titleAccess={t('weekFinished')}
        />
      ) : (
        <span className='workout-week-times' dir='ltr'>
          {doneTimes} / {timesPerWeek}
        </span>
      )}
    </div>
  )
}
