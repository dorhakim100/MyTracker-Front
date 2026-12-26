import Chip from '@mui/material/Chip'
import { useTranslation } from 'react-i18next'
import { InstructionsType } from '../../types/instructions/InstructionsType'
import { instructionsTypeBadgeNs } from './locals'

interface InstructionsTypeBadgeProps {
  type?: InstructionsType
  onClick?: () => void
}

export function InstructionsTypeBadge({
  type = 'regular',
  onClick,
}: InstructionsTypeBadgeProps) {
  const { t } = useTranslation(instructionsTypeBadgeNs)

  // A regular week shows a badge only where the user can change it
  if (type === 'regular' && !onClick) return null

  return (
    <Chip
      className={`instructions-type-badge-container ${type}`}
      label={t(type)}
      size='small'
      onClick={onClick}
    />
  )
}
