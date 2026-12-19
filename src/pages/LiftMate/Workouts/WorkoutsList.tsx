import { Workout } from '../../../types/workout/Workout'
import { CustomBasicList } from '../../../CustomMui/CustomBasicList/CustomBasicList'
import { WorkoutCard } from './WorkoutCard'
import { useSelector } from 'react-redux'
import { RootState } from '../../../store/store'

interface WorkoutsListProps {
  workouts: Workout[]
  className?: string
  onStartWorkout: (workout: Workout) => void
  selectedWorkoutId: string | null
  isRenderStartButtons: boolean
  onReorderWorkouts: (workouts: Workout[]) => void
  onDuplicateWorkout: (workout: Workout) => Promise<void>
  forUserId?: string
  skipStoreReload?: boolean
  onChanged?: () => void
  isReadOnly?: boolean
}

export function WorkoutsList({
  workouts,
  className,
  onStartWorkout,
  selectedWorkoutId,
  isRenderStartButtons = true,
  onReorderWorkouts,
  onDuplicateWorkout,
  forUserId,
  skipStoreReload,
  onChanged,
  isReadOnly = false,
}: WorkoutsListProps) {
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  return (
    <CustomBasicList<Workout>
      items={workouts}
      renderItem={(workout) => (
        <WorkoutCard
          workout={workout}
          className={`workout-card ${prefs.favoriteColor}`}
          onStartWorkout={onStartWorkout}
          selectedWorkoutId={selectedWorkoutId}
          isRenderStartButtons={isRenderStartButtons}
          onReorderWorkouts={onReorderWorkouts}
          workouts={workouts}
          onDuplicateWorkout={onDuplicateWorkout}
          forUserId={forUserId}
          skipStoreReload={skipStoreReload}
          onChanged={onChanged}
          isReadOnly={isReadOnly}
        />
      )}
      getKey={(workout, index) => workout._id || `workout-${index}`}
      containerClassName={`workouts-list-container ${className || ''}`}
      emptyMessage='No workouts found'
      onReorder={onReorderWorkouts}

    />
  )
}
