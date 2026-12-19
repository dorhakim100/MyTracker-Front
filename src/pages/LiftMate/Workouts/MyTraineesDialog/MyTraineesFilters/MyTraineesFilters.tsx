import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import FilterAltOffIcon from '@mui/icons-material/FilterAltOff'
import { RootState } from '../../../../../store/store'
import { CustomInput } from '../../../../../CustomMui/CustomInput/CustomInput'
import { CustomSelect } from '../../../../../CustomMui/CustomSelect/CustomSelect'
import { CustomButton } from '../../../../../CustomMui/CustomButton/CustomButton'
import { myTraineesFiltersNs } from './locals'
import './locals'

interface MyTraineesFiltersProps {
  draft: string
  status: string
  onDraftChange: (value: string) => void
  onStatusChange: (value: string) => void
  onClear: () => void
}

export function MyTraineesFilters({
  draft,
  status,
  onDraftChange,
  onStatusChange,
  onClear,
}: MyTraineesFiltersProps) {
  const { t } = useTranslation(myTraineesFiltersNs)
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const isClearDisabled = !draft && status === 'all'

  return (
    <div className="my-trainees-filters">
      <CustomInput
        value={draft}
        onChange={onDraftChange}
        placeholder={t('search')}
        isRemoveIcon={true}
        className={`my-trainees-search ${prefs.favoriteColor}`}
      />
      <CustomSelect
        label={t('requests')}
        values={['all', 'approved', 'pending', 'rejected']}
        value={status}
        onChange={onStatusChange}
        className={`my-trainees-status-select ${prefs.favoriteColor}`}
        valueLabels={{
          all: t('all'),
          approved: t('accepted'),
          pending: t('pending'),
          rejected: t('rejected'),
        }}
      />
      <CustomButton
        icon={<FilterAltOffIcon />}
        isIcon={true}
        tooltipTitle={t('clearFilters')}
        onClick={onClear}
        disabled={isClearDisabled}
      />
    </div>
  )
}
