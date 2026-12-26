import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import TrendingDownIcon from '@mui/icons-material/TrendingDown'
import TrendingFlatIcon from '@mui/icons-material/TrendingFlat'
import TrendingUpIcon from '@mui/icons-material/TrendingUp'
import { CustomList } from '../../../../CustomMui/CustomList/CustomList'
import { InfoHint } from '../../../../components/InfoHint/InfoHint'
import { InstructionsTypeBadge } from '../../../../components/InstructionsTypeBadge/InstructionsTypeBadge'
import { instructionsTypeBadgeNs } from '../../../../components/InstructionsTypeBadge/locals'
import { SlideDialog } from '../../../../components/SlideDialog/SlideDialog'
import {
  INSTRUCTIONS_TYPES,
  InstructionsType,
} from '../../../../types/instructions/InstructionsType'
import { instructionsTypeEditNs } from './locals'

const TYPE_ICON: Record<InstructionsType, React.ReactElement> = {
  regular: <TrendingFlatIcon />,
  deload: <TrendingDownIcon />,
  peak: <TrendingUpIcon />,
}

interface InstructionsTypeEditProps {
  type?: InstructionsType
  onChange: (type: InstructionsType) => void
}

export function InstructionsTypeEdit({
  type,
  onChange,
}: InstructionsTypeEditProps) {
  const { t } = useTranslation(instructionsTypeEditNs)
  const { t: tType } = useTranslation(instructionsTypeBadgeNs)
  const [isOpen, setIsOpen] = useState(false)

  const onSelect = (selected: InstructionsType) => {
    onChange(selected)
    setIsOpen(false)
  }

  return (
    <div
      className="instructions-type-edit-container"
      onClick={() => {
        if (isOpen) return
        setIsOpen(true)
      }}
    >
      <span className="bold-header">{t('weekType')}</span>
      <InstructionsTypeBadge type={type} onClick={() => setIsOpen(true)} />
      <SlideDialog
        open={isOpen}
        onClose={() => setIsOpen(false)}
        title={t('title')}
        type="half"
        component={
          <div className="instructions-type-list">
            <CustomList
              items={[...INSTRUCTIONS_TYPES]}
              getKey={(item) => item}
              separator
              onItemClick={onSelect}
              renderPrimaryText={(item) => tType(item)}
              renderLeft={(item) => (
                <span className={`instructions-type-icon ${item}`}>
                  {TYPE_ICON[item]}
                </span>
              )}
              renderRight={(item) =>
                item === 'regular' ? null : (
                  <span
                    onClick={(event) => event.stopPropagation()}
                    onMouseDown={(event) => event.stopPropagation()}
                  >
                    <InfoHint
                      title={tType(item)}
                      description={t(`${item}Info`)}
                    />
                  </span>
                )
              }
            />
          </div>
        }
      />
    </div>
  )
}
