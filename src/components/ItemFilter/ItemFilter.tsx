import { useTranslation } from 'react-i18next'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import SearchIcon from '@mui/icons-material/Search'
import CloseIcon from '@mui/icons-material/Close'
import AddIcon from '@mui/icons-material/Add'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import QrCode2Icon from '@mui/icons-material/QrCode2'

import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { CustomInput } from '../../CustomMui/CustomInput/CustomInput'

import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import { CustomSelect } from '../../CustomMui/CustomSelect/CustomSelect'
import { Filter } from '../ItemSearch/ItemSearch'

interface ItemFilterProps {
  filter: Filter
  onFilterChange: (filter: Filter) => void
  onClearQuery: () => void
  onCustomLog?: () => void
  onScan?: () => void
  onBack?: () => void
  backLabel?: string
  backDisabled?: boolean
}

export function ItemFilter({
  filter,
  onFilterChange,
  onClearQuery,
  onCustomLog,
  onScan,
  onBack,
  backLabel,
  backDisabled,
}: ItemFilterProps) {
  const { t } = useTranslation()
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)

  const sortByOptions = [
    'relevance',
    'calories (high to low)',
    'calories (low to high)',
    'protein (high to low)',
    'protein (low to high)',
    'carbs (high to low)',
    'carbs (low to high)',
    'fat (high to low)',
    'fat (low to high)',
    'fiber (high to low)',
    'fiber (low to high)',
    'sugar (high to low)',
    'sugar (low to high)',
  ]

  const sortByValueLabels = {
    relevance: t('meals.sortRelevance'),
    'calories (high to low)': t('meals.sortCaloriesHighToLow'),
    'calories (low to high)': t('meals.sortCaloriesLowToHigh'),
    'protein (high to low)': t('meals.sortProteinHighToLow'),
    'protein (low to high)': t('meals.sortProteinLowToHigh'),
    'carbs (high to low)': t('meals.sortCarbsHighToLow'),
    'carbs (low to high)': t('meals.sortCarbsLowToHigh'),
    'fat (high to low)': t('meals.sortFatHighToLow'),
    'fat (low to high)': t('meals.sortFatLowToHigh'),
    'fiber (high to low)': t('meals.sortFiberHighToLow'),
    'fiber (low to high)': t('meals.sortFiberLowToHigh'),
    'sugar (high to low)': t('meals.sortSugarHighToLow'),
    'sugar (low to high)': t('meals.sortSugarLowToHigh'),
  }

  return (
    <Box className={`search-container ${prefs.isDarkMode ? 'dark-mode' : ''}`}>
      <div className='input-container'>
        <CustomInput
          value={filter.txt}
          onChange={(val) => onFilterChange({ ...filter, txt: val })}
          placeholder={t('meals.searchItems')}
          startIconFn={() => <SearchIcon />}
          endIconFn={() => (
            <IconButton
              aria-label='close'
              onClick={onClearQuery}
            >
              <CloseIcon />
            </IconButton>
          )}
          className={`${prefs.favoriteColor}`}
        />
        {onScan && (
          <CustomButton
            isIcon
            icon={<QrCode2Icon />}
            onClick={onScan}
            ariaLabel={t('meals.scanItem')}
          />
        )}
      </div>

      <div className='search-toolbar'>
        {onBack && (
          <CustomButton
            isIcon
            icon={<ArrowBackIcon />}
            onClick={onBack}
            ariaLabel={backLabel || 'Back'}
            variant='subtle'
            className='item-filter-back'
            disabled={backDisabled}
          />
        )}
        <CustomSelect
          tooltipTitle={t('meals.editSortBy')}
          value={filter.sortBy}
          onChange={(val) => onFilterChange({ ...filter, sortBy: val })}
          label={t('meals.sortBy')}
          values={sortByOptions}
          valueLabels={sortByValueLabels}
          className={`${prefs.favoriteColor} ${
            prefs.isDarkMode ? 'dark-mode' : ''
          } item-filter-select`}
        />
        {onCustomLog && (
          <CustomButton
            onClick={onCustomLog}
            text={t('meals.custom')}
            icon={<AddIcon />}
            className='custom-add-button'
          />
        )}
      </div>
    </Box>
  )
}
