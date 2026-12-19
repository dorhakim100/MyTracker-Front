import noResultsArt from '../../../assets/empty/no-results.png'
import noResultsWorkoutArt from '../../../assets/empty/no-results-workout.png'

interface EmptyStateProps {
  text: string
  type?: 'food' | 'workout'
}

export function EmptyState({ text, type = 'food' }: EmptyStateProps) {
  const art = type === 'workout' ? noResultsWorkoutArt : noResultsArt

  return (
    <div className='item-search-empty'>
      <img
        src={art}
        alt=''
        className='item-search-empty-art'
        draggable={false}
      />
      <p className='item-search-empty-text'>{text}</p>
    </div>
  )
}
