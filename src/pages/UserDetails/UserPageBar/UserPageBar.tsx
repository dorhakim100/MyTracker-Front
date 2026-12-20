import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import SettingsIcon from '@mui/icons-material/Settings'
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline'
import { RootState } from '../../../store/store'
import { User } from '../../../types/user/User'
import { CustomButton } from '../../../CustomMui/CustomButton/CustomButton'
import { ChatUnreadBadge } from '../../../CustomMui/ChatUnreadBadge/ChatUnreadBadge'
import { ChatInboxDialog } from '../../../components/ChatInboxDialog/ChatInboxDialog'
import { CustomAlertDialog } from '../../../CustomMui/CustomAlertDialog/CustomAlertDialog'
import { SlideDialog } from '../../../components/SlideDialog/SlideDialog'
import { UserSettings } from '../../UserSettings/UserSettings'
import { userSettingsNs } from '../../UserSettings/locals'
import '../../UserSettings/locals'
import { avatarSrc } from '../../../services/user/avatar.service'
import { userPageBarNs } from './locals'
import './locals'

interface UserPageBarProps {
  userToDisplay?: User
}

export function UserPageBar({ userToDisplay }: UserPageBarProps) {
  const { t } = useTranslation(userPageBarNs)
  const { t: tSettings } = useTranslation(userSettingsNs)
  const prefs = useSelector(
    (storeState: RootState) => storeState.systemModule.prefs,
  )
  const user = useSelector(
    (storeState: RootState) => storeState.userModule.user,
  )
  const isDashboard = useSelector(
    (storeState: RootState) => storeState.systemModule.isDashboard,
  )
  const userUnreadCount = useSelector(
    (storeState: RootState) => storeState.systemModule.userUnreadCount,
  )

  const viewedUser = userToDisplay || user
  const showInbox = !isDashboard && viewedUser?._id === user?._id
  const [isInboxOpen, setIsInboxOpen] = useState(false)
  const [isPictureOpen, setIsPictureOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  function onOpenSettings() {
    setIsSettingsOpen(true)
  }

  return (
    <>
      <div className="user-page-bar-container">
        <button
          type="button"
          className="user-page-bar-avatar"
          onClick={() => setIsPictureOpen(true)}
          aria-label={t('profilePicture')}
        >
          <img src={avatarSrc(viewedUser?.details)} alt="" />
        </button>
        <div className="user-page-bar-actions">
          <CustomButton
            icon={<SettingsIcon />}
            isIcon={true}
            onClick={onOpenSettings}
            variant="flat"
            ariaLabel={t('settings')}
          />
          {showInbox && (
            <ChatUnreadBadge
              count={userUnreadCount}
              className={prefs.favoriteColor}
            >
              <CustomButton
                icon={<ChatBubbleOutlineIcon />}
                isIcon={true}
                onClick={() => setIsInboxOpen(true)}
                variant="flat"
                ariaLabel={t('chat')}
              />
            </ChatUnreadBadge>
          )}
        </div>
      </div>
      {showInbox && (
        <ChatInboxDialog
          open={isInboxOpen}
          onClose={() => setIsInboxOpen(false)}
        />
      )}
      <SlideDialog
        open={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        type="full"
        title={tSettings('title')}
        component={<UserSettings person={viewedUser || undefined} />}
      />
      <CustomAlertDialog
        open={isPictureOpen}
        onClose={() => setIsPictureOpen(false)}
        title={t('profilePicture')}
      >
        <div className="user-page-bar-picture-container">
          <img
            src={avatarSrc(viewedUser?.details)}
            alt=""
            className="profile-picture box-shadow white-outline"
          />
          <CustomButton
            text={t('cancel')}
            fullWidth
            onClick={() => setIsPictureOpen(false)}
            className={`${prefs.favoriteColor}`}
          />
        </div>
      </CustomAlertDialog>
    </>
  )
}
