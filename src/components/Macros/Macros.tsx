import { useTranslation } from 'react-i18next'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import EditIcon from '@mui/icons-material/Edit'

interface MacrosProps {
  protein: number
  carbs: number
  fats: number
  proteinMax?: number
  carbsMax?: number
  fatsMax?: number
  className?: string
  onRowClick?: (ev?: React.MouseEvent<HTMLDivElement>) => void
  displayEditButton?: boolean
}

function macroValue(min: number, max?: number) {
  const low = min.toFixed(0)
  if (max == null) return `${low}g`
  return `${low}g - ${max.toFixed(0)}g`
}

export function Macros({
  protein,
  carbs,
  fats,
  proteinMax,
  carbsMax,
  fatsMax,
  className = '',
  onRowClick,
  displayEditButton = false,
}: MacrosProps) {
  const { t } = useTranslation()

  return (
    <div
      className={`macros ${onRowClick ? 'clickable' : ''} ${className}`.trim()}
    >
      <div
        className='banner carbs'
        onClick={onRowClick}
      >
        <div className='swatch-macro-container'>
          <span className='swatch' />
          <span className='label'>{t('macros.carbs')}</span>
        </div>
        <span className='value'>{macroValue(carbs, carbsMax)}</span>
        {displayEditButton && (
          <CustomButton
            text={t('macros.edit')}
            variant='flat'
            isIcon
            icon={<EditIcon />}
          />
        )}
      </div>
      <div
        className='banner protein'
        onClick={onRowClick}
      >
        <div className='swatch-macro-container'>
          <span className='swatch' />
          <span className='label'>{t('macros.protein')}</span>
        </div>
        <span className='value'>{macroValue(protein, proteinMax)}</span>
        {displayEditButton && (
          <CustomButton
            text={t('macros.edit')}
            variant='flat'
            isIcon
            icon={<EditIcon />}
          />
        )}
      </div>
      <div
        className='banner fats'
        onClick={onRowClick}
      >
        <div className='swatch-macro-container'>
          <span className='swatch' />
          <span className='label'>{t('macros.fats')}</span>
        </div>
        <span className='value'>{macroValue(fats, fatsMax)}</span>
        {displayEditButton && (
          <CustomButton
            text={t('macros.edit')}
            variant='flat'
            isIcon
            icon={<EditIcon />}
          />
        )}
      </div>
    </div>
  )
}
