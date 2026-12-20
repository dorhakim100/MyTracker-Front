import { useTranslation } from 'react-i18next'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import EditIcon from '@mui/icons-material/Edit'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import { displayFood } from '../../services/units/units.service'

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

function macroValue(min: number, unit: string, max?: number) {
  const low = min.toFixed(unit === 'oz' ? 1 : 0)
  if (max == null) return `${low}${unit}`
  return `${low}${unit} - ${max.toFixed(unit === 'oz' ? 1 : 0)}${unit}`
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
  const { foodUnit } = useUnitPrefs()
  const unit = foodUnit === 'oz' ? 'oz' : 'g'
  const shownProtein = displayFood(protein, foodUnit)
  const shownCarbs = displayFood(carbs, foodUnit)
  const shownFats = displayFood(fats, foodUnit)
  const shownProteinMax =
    proteinMax == null ? undefined : displayFood(proteinMax, foodUnit)
  const shownCarbsMax =
    carbsMax == null ? undefined : displayFood(carbsMax, foodUnit)
  const shownFatsMax =
    fatsMax == null ? undefined : displayFood(fatsMax, foodUnit)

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
        <span className='value'>
          {macroValue(shownCarbs, unit, shownCarbsMax)}
        </span>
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
        <span className='value'>
          {macroValue(shownProtein, unit, shownProteinMax)}
        </span>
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
        <span className='value'>
          {macroValue(shownFats, unit, shownFatsMax)}
        </span>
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
