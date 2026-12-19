import { useTranslation } from 'react-i18next'
import { EmptyState } from '../ItemSearch/EmptyState/EmptyState'
import { noResultsNs } from './locals'
import './locals'

interface NoResultsProps {
  text?: string
}

export function NoResults({ text }: NoResultsProps) {
  const { t } = useTranslation(noResultsNs)

  return (
    <EmptyState
      type='workout'
      text={text || t('noExercisesFound')}
    />
  )
}
