import { useState } from 'react'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { Avatar, Card, Chip, Typography } from '@mui/material'
import CheckIcon from '@mui/icons-material/Check'
import CloseIcon from '@mui/icons-material/Close'
import { RootState } from '../../store/store'
import { TrainerRequest } from '../../types/trainerRequest/TrainerRequest'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import { CustomAlertDialog } from '../../CustomMui/CustomAlertDialog/CustomAlertDialog'
import { ChatUnreadBadge } from '../../CustomMui/ChatUnreadBadge/ChatUnreadBadge'
import { SaveCancel } from '../SaveCancel/SaveCancel'
import {
  PENDING_STATUS,
  APPROVED_STATUS,
} from '../../assets/config/request-statuses'
import { avatarSrc } from '../../services/user/avatar.service'
import { trainerRequestCardNs } from './locals'
import './locals'

export interface TrainerRequestCardProps {
  request?: TrainerRequest
  variant?: 'trainee' | 'trainer'
  unreadCount?: number
  onAccept?: (request: TrainerRequest) => void
  onReject?: (request: TrainerRequest) => void
  onRemove?: (request: TrainerRequest) => void
  onOpenTrainees?: () => void
  onOpenTrainer?: (request: TrainerRequest) => void
}

export function TrainerRequestCard({
  request,
  variant = 'trainee',
  unreadCount = 0,
  onAccept,
  onReject,
  onRemove,
  onOpenTrainees,
  onOpenTrainer,
}: TrainerRequestCardProps) {
  const { t } = useTranslation(trainerRequestCardNs)
  const user = useSelector((state: RootState) => state.userModule.user)
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const [isRemoveOpen, setIsRemoveOpen] = useState(false)

  const isTrainerCard = variant === 'trainer'
  const displayName = isTrainerCard
    ? user?.details?.fullname || ''
    : request?.trainer?.details?.fullname || ''
  const displayImage = isTrainerCard
    ? avatarSrc(user?.details)
    : avatarSrc(request?.trainer?.details)

  if (isTrainerCard && !user) return null
  if (!isTrainerCard && !request) return null

  const handleAccept = () => {
    if (request && onAccept) onAccept(request)
  }

  const handleReject = () => {
    if (request && onReject) onReject(request)
  }

  const handleConfirmRemove = () => {
    setIsRemoveOpen(false)
    if (request && onRemove) onRemove(request)
  }

  let roleLabel = t('myTrainer')
  if (isTrainerCard) roleLabel = t('trainer')
  else if (request?.status === PENDING_STATUS) roleLabel = t('trainerRequest')

  const isPendingTrainee =
    !isTrainerCard && request?.status === PENDING_STATUS

  const roleChip = (
    <Chip
      label={roleLabel}
      size="small"
      variant="outlined"
      className={`trainer-role-badge ${prefs.favoriteColor || ""}`}
    />
  )

  return (
    <>
      <Card
        className={`trainer-request-card ${prefs.favoriteColor || ""} ${
          prefs.isDarkMode ? "dark-mode" : ""
        }`}
        elevation={0}
        onClick={() => {
          if (!isTrainerCard && request && onOpenTrainer) {
            onOpenTrainer(request)
          }
        }}
      >
        <div className="trainer-request-card-content">
          <div className="trainer-request-card-header">
            {isTrainerCard ? (
              <Avatar
                src={displayImage}
                alt={displayName}
                className="trainer-request-avatar"
              >
                {displayName}
              </Avatar>
            ) : (
              <ChatUnreadBadge
                count={unreadCount}
                className={prefs.favoriteColor}
              >
                <Avatar
                  src={displayImage}
                  alt={displayName}
                  className="trainer-request-avatar"
                >
                  {displayName}
                </Avatar>
              </ChatUnreadBadge>
            )}
            <div className="trainer-request-info">
              <Typography variant="subtitle1" className="trainer-request-name">
                {displayName}
              </Typography>
              {isPendingTrainee ? (
                <div className="trainer-request-actions">
                  <CustomButton
                    text={t('reject')}
                    icon={<CloseIcon />}
                    onClick={(event) => {
                      event.stopPropagation()
                      handleReject()
                    }}
                    className="reject-button red"
                    size="small"
                  />
                  <CustomButton
                    text={t('accept')}
                    icon={<CheckIcon />}
                    onClick={(event) => {
                      event.stopPropagation()
                      handleAccept()
                    }}
                    className="accept-button primary"
                    size="small"
                  />
                </div>
              ) : (
                roleChip
              )}
            </div>
          </div>

          {isTrainerCard ? (
            <div className="trainer-request-status my-trainees-open">
              <CustomButton
                text={t('myTrainees')}
                size="small"
                onClick={onOpenTrainees}
              />
              <ChatUnreadBadge
                count={unreadCount}
                variant="inline"
              />
            </div>
          ) : isPendingTrainee ? (
            <div className="trainer-request-status">{roleChip}</div>
          ) : request?.status === APPROVED_STATUS ? (
            <div className="trainer-request-status">
              <Chip
                label={t('accepted')}
                color="success"
                size="small"
                className="accepted-chip"
                onClick={(event) => {
                  event.stopPropagation()
                  setIsRemoveOpen(true)
                }}
              />
            </div>
          ) : null}
        </div>
      </Card>

      <CustomAlertDialog
        open={isRemoveOpen}
        onClose={() => setIsRemoveOpen(false)}
        title={t('removeTrainerTitle')}
      >
        <span>{t('removeTrainerBody', { name: displayName })}</span>
        <SaveCancel
          onCancel={() => setIsRemoveOpen(false)}
          onSave={handleConfirmRemove}
          cancelText={t('cancel')}
          saveText={t('remove')}
        />
      </CustomAlertDialog>
    </>
  )
}
