import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { User } from '../../types/user/User'
import { Settings } from '../../components/Settings/Settings'
import { EditUser } from '../../components/EditUser/EditUser'
import { useSlideDialogTabs } from '../../components/SlideDialog/slide-dialog-tabs'
import { CustomTabPanel } from '../../CustomMui/CustomTabs/CustomTabs'
import { tabToOpen } from '../../CustomMui/CustomTabs/tab-focus'
import {
  optimisticUpdateUser,
  setTrainees,
  updateUser,
} from '../../store/actions/user.actions'
import { showErrorMsg, showSuccessMsg } from '../../services/event-bus.service'
import { userSettingsNs } from './locals'
import './locals'
import { ScrollHint } from '../../components/ScrollHint/ScrollHint'

type SettingsTab = 'system' | 'user' | 'preferences'

const settingsTabs: { value: SettingsTab }[] = [
  { value: 'preferences' },
  { value: 'system' },
  { value: 'user' },
]

function initialSettingsTab(): SettingsTab {
  const saved = tabToOpen(settingsTabs)
  if (saved === 'system' || saved === 'user' || saved === 'preferences') {
    return saved
  }
  return 'preferences'
}

interface UserSettingsProps {
  person?: User
}

export function UserSettings({ person }: UserSettingsProps) {
  const { t } = useTranslation(userSettingsNs)
  const { t: tCommon } = useTranslation()
  const user = useSelector(
    (storeState: RootState) => storeState.userModule.user,
  )
  const trainees = useSelector(
    (storeState: RootState) => storeState.userModule.trainees,
  )
  const [tab, setTab] = useState<SettingsTab>(initialSettingsTab)

  const tabOptions = useMemo(
    () => [
      { value: 'preferences' as const, label: t('tabPreferences') },
      { value: 'system' as const, label: t('tabSystem') },
      { value: 'user' as const, label: t('tabUser') },
    ],
    [t],
  )

  const dialogTabs = useMemo(
    () => ({
      options: tabOptions,
      variant: 'fullWidth' as const,
      value: tab,
      onChange: (next: string) => {
        if (next === 'system' || next === 'user' || next === 'preferences') {
          setTab(next)
        }
      },
    }),
    [tab, tabOptions],
  )

  useSlideDialogTabs(dialogTabs)

  async function onSaveEditUser(userToUpdate: User) {
    if (userToUpdate._id === user?._id) {
      optimisticUpdateUser(userToUpdate)
    } else {
      const traineeIdx = trainees.findIndex(
        (trainee) => trainee._id === userToUpdate._id,
      )
      const newTrainees = [...trainees]
      newTrainees[traineeIdx] = userToUpdate
      setTrainees(newTrainees)
    }
    try {
      await updateUser(userToUpdate)
      showSuccessMsg(tCommon('messages.success.updateUser'))
    } catch {
      showErrorMsg(tCommon('messages.error.updateUser'))
      if (userToUpdate._id === user?._id) {
        optimisticUpdateUser(userToUpdate)
      }
    }
  }
  return (
    <div className='user-settings-container'>
      <ScrollHint position='bottom' justify='end' variant='strong' />
      <CustomTabPanel
        value={tab}
        options={tabOptions}
        className='slide-dialog-tab-panel'
      >
        {tab === 'system' && <Settings person={person} section='system' />}
        {tab === 'user' && (
          <EditUser onSave={onSaveEditUser} selectedUser={person} />
        )}
        {tab === 'preferences' && (
          <Settings person={person} section='preferences' />
        )}
      </CustomTabPanel>
    </div>
  )
}
