import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import SearchIcon from '@mui/icons-material/Search'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import { CustomTabPanel } from '../../CustomTabs/CustomTabs'
import { rememberTab, tabFocusKey, tabToOpen } from '../../CustomTabs/tab-focus'
import { ItemSearch } from '../../../components/ItemSearch/ItemSearch'
import { AiLogCompose } from '../../../components/AiLogCompose/AiLogCompose'
import '../../../components/AiLogCompose/locals'
import { useSlideDialogTabs } from '../../../components/SlideDialog/slide-dialog-tabs'
import type { AiLogEstimate } from '../../../types/aiLog/AiLog'
import { addFoodDialogNs } from './locals'
import './locals'

type AddFoodTab = 'search' | 'ai'

const addFoodTabs: { value: AddFoodTab }[] = [
  { value: 'search' },
  { value: 'ai' },
]

function initialAddFoodTab(): AddFoodTab {
  const saved = tabToOpen(addFoodTabs)
  if (saved === 'ai') return 'ai'
  return 'search'
}

interface AddFoodDialogProps {
  onEstimated: (estimate: AiLogEstimate) => void
}

export function AddFoodDialog({ onEstimated }: AddFoodDialogProps) {
  const { t } = useTranslation(addFoodDialogNs)
  const [tab, setTab] = useState<AddFoodTab>(initialAddFoodTab)

  const onTabChange = useCallback((next: string) => {
    if (next !== 'search' && next !== 'ai') return
    setTab(next)
  }, [])

  const tabOptions = useMemo(
    () => [
      {
        value: 'search' as const,
        label: t('search'),
        icon: <SearchIcon />,
      },
      {
        value: 'ai' as const,
        label: t('aiEstimate'),
        icon: <AutoAwesomeIcon />,
        withBeam: true,
        disableOnFocus: true,
      },
    ],
    [t],
  )

  const dialogTabs = useMemo(
    () => ({
      options: tabOptions,
      variant: 'fullWidth' as const,
      value: tab,
      onChange: onTabChange,
    }),
    [onTabChange, tab, tabOptions],
  )

  useSlideDialogTabs(dialogTabs)

  function onOpenSearch() {
    rememberTab(tabFocusKey(addFoodTabs), 'search')
    setTab('search')
  }

  return (
    <div className="add-food-dialog-container">
      <CustomTabPanel
        value={tab}
        options={tabOptions}
        className="slide-dialog-tab-panel"
      >
        {tab === 'search' && <ItemSearch />}
        {tab === 'ai' && (
          <AiLogCompose onEstimated={onEstimated} onOpenSearch={onOpenSearch} />
        )}
      </CustomTabPanel>
    </div>
  )
}
