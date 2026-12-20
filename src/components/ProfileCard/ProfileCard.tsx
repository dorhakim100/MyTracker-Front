import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { Typography } from '@mui/material'
import { Card } from '@mui/material'

import { RootState } from '../../store/store'
import { EditUser } from '../EditUser/EditUser'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { User } from '../../types/user/User'
import {
  optimisticUpdateUser,
  setTrainees,
  setTraineeUser,
} from '../../store/actions/user.actions'
import { updateUser } from '../../store/actions/user.actions'
import { showSuccessMsg, showErrorMsg } from '../../services/event-bus.service'
import { CustomAlertDialog } from '../../CustomMui/CustomAlertDialog/CustomAlertDialog'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import { useLocation, useNavigate } from 'react-router'
import SettingsIcon from '@mui/icons-material/Settings'
import EditIcon from '@mui/icons-material/Edit'
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline'
import { Settings } from '../Settings/Settings'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import { formatHeight } from '../../services/units/units.service'
import { ChatInboxDialog } from '../ChatInboxDialog/ChatInboxDialog'
import { ChatUnreadBadge } from '../../CustomMui/ChatUnreadBadge/ChatUnreadBadge'
import { avatarSrc } from '../../services/user/avatar.service'
import { settingsNs } from '../Settings/locals'
import '../Settings/locals'

interface ProfileCardProps {
  userToDisplay?: User
}

export function ProfileCard({ userToDisplay }: ProfileCardProps) {
  const { t } = useTranslation()
  const { t: tSettings } = useTranslation(settingsNs)
  const { heightUnit } = useUnitPrefs()
  const prefs = useSelector(
    (storeState: RootState) => storeState.systemModule.prefs
  )

  const user = useSelector(
    (storeState: RootState) => storeState.userModule.user
  )

  const traineeUser = useSelector(
    (storeState: RootState) => storeState.userModule.traineeUser
  )

  const trainees = useSelector(
    (storeState: RootState) => storeState.userModule.trainees
  )

  const isDashboard = useSelector(
    (storeState: RootState) => storeState.systemModule.isDashboard
  )

  const navigate = useNavigate()

  const location = useLocation()

  const userToEdit = useMemo(() => {
    return userToDisplay || user
  }, [userToDisplay, user])

  const [isEditUserOpen, setIsEditUserOpen] = useState<boolean>(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isInboxOpen, setIsInboxOpen] = useState(false)
  const userUnreadCount = useSelector(
    (storeState: RootState) => storeState.systemModule.userUnreadCount
  )
  const showInbox = !isDashboard && userToEdit?._id === user?._id

  const [openAlertDialog, setOpenAlertDialog] = useState<boolean>(false)

  const onOpenEditUser = () => {
    setIsEditUserOpen(true)
  }

  const onCloseEditUser = () => {
    setIsEditUserOpen(false)
  }
  const onOpenAlertDialog = () => {
    setOpenAlertDialog(true)
  }
  const onCloseAlertDialog = () => {
    setOpenAlertDialog(false)
  }

  const onSaveEditUser = async (userToUpdate: User) => {
    if (userToUpdate._id === user?._id) {
      optimisticUpdateUser(userToUpdate)
    } else {
      const traineeIdx = trainees.findIndex(
        (trainee) => trainee._id === userToUpdate._id
      )
      const newTrainees = [...trainees]
      newTrainees[traineeIdx] = userToUpdate
      setTrainees(newTrainees)
    }
    onCloseEditUser()
    try {
      await updateUser(userToUpdate)
      showSuccessMsg(t('messages.success.updateUser'))
    } catch {
      showErrorMsg(t('messages.error.updateUser'))
      if (userToUpdate._id === user?._id) {
        optimisticUpdateUser(userToUpdate)
      }
    }
  }

  const handleViewProfile = () => {
    if (!userToDisplay) return
    setTraineeUser(userToDisplay)

    navigate(`/trainer/user`)
  }
  return (
    <>
      <Card
        variant='outlined'
        className={`card user-details ${prefs.isDarkMode ? 'dark-mode' : ''} ${
          traineeUser?._id === userToDisplay?._id ? 'selected' : ''
        } ${prefs.favoriteColor}`}
      >
        <div className='actions-container'>
          <CustomButton
            icon={<SettingsIcon />}
            isIcon={true}
            onClick={() => setIsSettingsOpen(true)}
            variant='flat'
            ariaLabel={tSettings('title')}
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
                variant='flat'
              />
            </ChatUnreadBadge>
          )}
          <CustomButton
            icon={<EditIcon />}
            isIcon={true}
            onClick={onOpenEditUser}
            variant='flat'
          />
        </div>
        <div
          className='profile-container'
          onClick={onOpenAlertDialog}
        >
          <img
            className='profile-avatar  box-shadow white-outline'
            src={avatarSrc(userToEdit?.details)}
            alt='Profile'
          />
          <div className='profile-info'>
            <Typography
              variant='h5'
              className='text-overflow'
            >
              {userToEdit?.details?.fullname || t('user.userProfile')}
            </Typography>

            <Typography variant='body1'>
              {formatHeight(userToEdit?.details?.height || 0, heightUnit)}{' '}
              {heightUnit === 'ft' ? '' : t('user.cm')}
            </Typography>
            <Typography variant='body1'>
              {new Date(userToEdit?.details?.birthdate || 0).toLocaleDateString(
                'he'
              )}
            </Typography>
          </div>
        </div>

        {isDashboard && location.pathname !== '/trainer/user' && (
          <div className='dashboard-actions-container'>
            <CustomButton
              text={t('user.viewProfile')}
              onClick={handleViewProfile}
              className={`${prefs.favoriteColor}`}
              disabled={!userToDisplay}
            />
          </div>
        )}
      </Card>
      <SlideDialog
        open={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        type='full'
        title={tSettings('title')}
        component={<Settings person={userToEdit || undefined} />}
      />
      <SlideDialog
        open={isEditUserOpen}
        onClose={onCloseEditUser}
        component={
          <EditUser
            onSave={onSaveEditUser}
            selectedUser={userToEdit}
          />
        }
        title={t('user.editUser')}
        // onSave={() => onSaveEditUser(user as User)}
        type='full'
      />
      {showInbox && (
        <ChatInboxDialog
          open={isInboxOpen}
          onClose={() => setIsInboxOpen(false)}
        />
      )}
      <CustomAlertDialog
        open={openAlertDialog}
        onClose={onCloseAlertDialog}
        title={t('user.profilePicture')}
      >
        <div className='modal-profile-picture-container'>
          <img
            src={avatarSrc(userToEdit?.details)}
            alt='Profile'
            className={`profile-picture box-shadow white-outline`}
          />
          <CustomButton
            text={t('common.cancel')}
            fullWidth
            onClick={onCloseAlertDialog}
            className={`${prefs.favoriteColor}`}
          />
        </div>
      </CustomAlertDialog>
    </>
  )
}
