import noResultsArt from '../../../assets/empty/no-results.png'
import noResultsWorkoutArt from '../../../assets/empty/no-results-workout.png'
import { CustomAnimatedText } from '../../../CustomMui/CustomAnimatedText/CustomAnimatedText'

interface EmptyStateProps {
  text: string
  type?: 'food' | 'workout'
  animatedText?: boolean
}

export function EmptyState({
  text,
  type = 'food',
  animatedText = false,
}: EmptyStateProps) {
  const art = type === 'workout' ? noResultsWorkoutArt : noResultsArt

  return (
    <div className='item-search-empty'>
      <img
        src={art}
        alt=''
        className='item-search-empty-art'
        draggable={false}
      />
      {animatedText ? (
        <CustomAnimatedText
          className='item-search-empty-text'
          disableAnimation={false}
          startOnMount={true}
        >
          {text}
        </CustomAnimatedText>
      ) : (
        <p className='item-search-empty-text'>{text}</p>
      )}
    </div>
  )
}
