import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { CircularProgress, Typography } from '@mui/material'
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'
import { EmptyState } from '../../../../../components/ItemSearch/EmptyState/EmptyState'
import { CustomButton } from '../../../../../CustomMui/CustomButton/CustomButton'
import { CustomOptionsMenu } from '../../../../../CustomMui/CustomOptionsMenu/CustomOptionsMenu'
import { CustomAlertDialog } from '../../../../../CustomMui/CustomAlertDialog/CustomAlertDialog'
import { CustomIOSSwitch } from '../../../../../CustomMui/CustomIOSSwitch/CustomIOSSwitch'
import { ChatUnreadBadge } from '../../../../../CustomMui/ChatUnreadBadge/ChatUnreadBadge'
import { DirectChatDialog } from '../../../../../components/DirectChatDialog/DirectChatDialog'
import { SlideDialog } from '../../../../../components/SlideDialog/SlideDialog'
import { SaveCancel } from '../../../../../components/SaveCancel/SaveCancel'
import { TraineeStatusChip } from '../TraineeStatusChip/TraineeStatusChip'
import { TraineeWorkouts } from './TraineeWorkouts/TraineeWorkouts'
import { TraineeDay } from './TraineeDay/TraineeDay'
import { Statistics } from '../../Statistics/Statistics'
import { statisticsNs } from '../../Statistics/locals'
import '../../Statistics/locals'
import { userService } from '../../../../../services/user/user.service'
import { avatarSrc } from '../../../../../services/user/avatar.service'
import { showErrorMsg } from '../../../../../services/event-bus.service'
import { useDirectUnread } from '../../../../../hooks/useDirectUnread'
import { useUnitPrefs } from '../../../../../hooks/useUnitPrefs'
import {
  displayWeight,
  formatHeight,
} from '../../../../../services/units/units.service'
import {
  APPROVED_STATUS,
  PENDING_STATUS,
  STORED_REJECTED_STATUS,
} from '../../../../../assets/config/request-statuses'
import { TrainerPerson } from '../../../../../types/trainerRequest/TrainerRequest'
import { User } from '../../../../../types/user/User'
import { RootState } from '../../../../../store/store'
import { traineeSheetNs } from './locals'
import './locals'

interface TraineeSheetProps {
  person: TrainerPerson
  onAction: (person: TrainerPerson) => void
  isViewOnly?: boolean
}

export function TraineeSheet({
  person,
  onAction,
  isViewOnly = false,
}: TraineeSheetProps) {
  const { t } = useTranslation(traineeSheetNs)
  const { t: tStats } = useTranslation(statisticsNs)
  const { weightUnit, heightUnit } = useUnitPrefs()
  const { t: tList } = useTranslation('MyTraineesDialog')
  const { getUserCount, hasUserMessages } = useDirectUnread()
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [isDisplayOpen, setIsDisplayOpen] = useState(false)
  const [isStatsOpen, setIsStatsOpen] = useState(false)
  const [trainee, setTrainee] = useState<User | null>(null)
  const [isTraineeLoaded, setIsTraineeLoaded] = useState(false)
  const [isWorkoutsReady, setIsWorkoutsReady] = useState(false)
  const [showWorkouts, setShowWorkouts] = useState(
    person.showWorkouts !== false,
  )
  const [showDailyMacros, setShowDailyMacros] = useState(
    person.showDailyMacros !== false,
  )
  const [showDiary, setShowDiary] = useState(person.showDiary !== false)

  const isAccepted = person.status === APPROVED_STATUS
  const emptyText = emptyCopy(person, t)

  useEffect(() => {
    setShowWorkouts(person.showWorkouts !== false)
    setShowDailyMacros(person.showDailyMacros !== false)
    setShowDiary(person.showDiary !== false)
  }, [
    person._id,
    person.showWorkouts,
    person.showDailyMacros,
    person.showDiary,
  ])

  useEffect(() => {
    if (!isAccepted) {
      setTrainee(null)
      setIsTraineeLoaded(false)
      setIsWorkoutsReady(false)
      return
    }
    setTrainee(null)
    setIsTraineeLoaded(false)
    setIsWorkoutsReady(false)
    loadTrainee()
  }, [isAccepted, person._id])

  async function loadTrainee() {
    try {
      const nextTrainee = await userService.getById(person._id)
      setTrainee(nextTrainee)
    } catch {
      showErrorMsg(tList('noResults'))
    } finally {
      setIsTraineeLoaded(true)
    }
  }

  async function onSaveDisplay() {
    if (!person.requestId) return
    try {
      await userService.updateTrainerDisplay(person.requestId, {
        showWorkouts,
        showDailyMacros,
        showDiary,
      })
      setIsDisplayOpen(false)
    } catch {
      showErrorMsg(tList('noResults'))
    }
  }

  return (
    <div className='trainee-sheet-container'>
      <div className='trainee-sheet-profile'>
        <img
          src={avatarSrc(person.details)}
          alt={person.details.fullname}
          className='trainee-sheet-avatar'
        />
        <div className='trainee-sheet-identity'>
          <Typography className='trainee-sheet-name'>
            {person.details.fullname}
          </Typography>
          {!isAccepted && (
            <>
              <Typography variant='body2' className='trainee-sheet-email'>
                {person.email}
              </Typography>
              <Typography variant='caption' className='trainee-sheet-private'>
                {t('privateProfile')}
              </Typography>
            </>
          )}
        </div>
        <div className='trainee-sheet-actions'>
          <ChatUnreadBadge
            count={getUserCount(person._id)}
            hasMessages={hasUserMessages(person._id)}
          >
            <CustomButton
              isIcon={true}
              icon={<ChatBubbleOutlineIcon />}
              variant='flat'
              ariaLabel={t('chat')}
              onClick={() => setIsChatOpen(true)}
            />
          </ChatUnreadBadge>
          {!isAccepted && (
            <TraineeStatusChip
              label={statusLabel(person, tList)}
              color={statusColor(person)}
              className={
                person.requestId ? 'request-status-chip' : 'train-chip'
              }
              onClick={() => onAction(person)}
            />
          )}
          {isAccepted && !isViewOnly && (
            <CustomOptionsMenu
              options={[
                {
                  title: t('display'),
                  onClick: () => setIsDisplayOpen(true),
                },
                {
                  title: t('removeTrainee'),
                  onClick: () => onAction(person),
                },
              ]}
              triggerElement={
                <CustomButton
                  isIcon={true}
                  icon={<MoreHorizIcon />}
                  variant='flat'
                />
              }
            />
          )}
        </div>
      </div>

      {isAccepted &&
        (!isTraineeLoaded || (showWorkouts && trainee && !isWorkoutsReady)) && (
          <div className='trainee-sheet-loader'>
            <CircularProgress size={50} className={prefs.favoriteColor} />
          </div>
        )}

      {isAccepted && trainee && (!showWorkouts || isWorkoutsReady) && (
        <div className='trainee-sheet-stats'>
          <Stat
            label={t('age')}
            value={ageValue(trainee, t('dash'))}
            caption={birthCaption(trainee.details?.birthdate)}
          />
          <Stat
            label={t('height')}
            value={
              trainee.details?.height
                ? `${formatHeight(trainee.details.height, heightUnit)}${
                    heightUnit === 'ft' ? '' : ` ${t('cm')}`
                  }`
                : t('dash')
            }
          />
          <Stat
            label={t('weight')}
            value={
              trainee.lastWeight?.kg != null
                ? `${displayWeight(trainee.lastWeight.kg, weightUnit)} ${t(
                    weightUnit === 'lbs' ? 'lbs' : 'kg',
                  )}`
                : t('dash')
            }
            caption={weightCaption(trainee.lastWeight?.createdAt)}
          />
        </div>
      )}

      {!isAccepted && (
        <EmptyState type='workout' text={emptyText} animatedText={true} />
      )}

      {isAccepted && trainee && showWorkouts && (
        <div className={isWorkoutsReady ? undefined : 'trainee-sheet-pending'}>
          <TraineeWorkouts
            trainee={trainee}
            isViewOnly={isViewOnly}
            onReady={() => setIsWorkoutsReady(true)}
            onStatistics={() => setIsStatsOpen(true)}
          />
        </div>
      )}
      {isAccepted &&
        trainee &&
        !isViewOnly &&
        (!showWorkouts || isWorkoutsReady) &&
        (showDailyMacros || showDiary) && (
          <TraineeDay
            trainee={trainee}
            showMacros={showDailyMacros}
            showDiary={showDiary}
          />
        )}

      {trainee && (
        <SlideDialog
          open={isStatsOpen}
          onClose={() => setIsStatsOpen(false)}
          type='full'
          title={tStats('title')}
          component={<Statistics forUserId={trainee._id} />}
        />
      )}

      <DirectChatDialog
        open={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        otherUser={{
          _id: person._id,
          email: person.email,
          details: person.details,
        }}
      />

      {!isViewOnly && (
        <CustomAlertDialog
          open={isDisplayOpen}
          onClose={() => setIsDisplayOpen(false)}
          title={t('displayTitle')}
        >
          <DisplayRow
            label={t('showWorkouts')}
            checked={showWorkouts}
            onChange={setShowWorkouts}
          />
          <DisplayRow
            label={t('showDailyMacros')}
            checked={showDailyMacros}
            onChange={setShowDailyMacros}
          />
          <DisplayRow
            label={t('showDiary')}
            checked={showDiary}
            onChange={setShowDiary}
          />
          <SaveCancel
            onCancel={() => setIsDisplayOpen(false)}
            onSave={onSaveDisplay}
            cancelText={t('cancel')}
            saveText={t('save')}
          />
        </CustomAlertDialog>
      )}
    </div>
  )
}

function Stat({
  label,
  value,
  caption,
}: {
  label: string
  value: string
  caption?: string
}) {
  return (
    <div className='trainee-sheet-stat'>
      <Typography variant='caption' className='trainee-sheet-stat-caption'>
        {label}
      </Typography>
      <Typography className='trainee-sheet-stat-value'>{value}</Typography>
      {caption && (
        <Typography variant='caption' className='trainee-sheet-stat-caption'>
          {caption}
        </Typography>
      )}
    </div>
  )
}

function DisplayRow({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className='trainee-sheet-display-row'>
      <span>{label}</span>
      <CustomIOSSwitch
        checked={checked}
        onChange={(_, next) => onChange(next)}
      />
    </div>
  )
}

function statusLabel(person: TrainerPerson, tList: (key: string) => string) {
  if (person.status === APPROVED_STATUS) return tList('accepted')
  if (person.status === PENDING_STATUS) return tList('pending')
  if (person.status === STORED_REJECTED_STATUS) return tList('rejected')
  return tList('train')
}

function statusColor(person: TrainerPerson) {
  if (person.status === APPROVED_STATUS) return 'success' as const
  if (person.status === PENDING_STATUS) return 'warning' as const
  if (person.status === STORED_REJECTED_STATUS) return 'error' as const
  return 'default' as const
}

function emptyCopy(person: TrainerPerson, t: (key: string) => string) {
  if (person.status === PENDING_STATUS) return t('waitingAccept')
  if (person.status === STORED_REJECTED_STATUS) return t('rejectedRequest')
  return t('sendRequest')
}

function ageValue(trainee: User, dash: string) {
  const birthdate = trainee.details?.birthdate
  if (!birthdate) return dash
  const birth = new Date(birthdate)
  if (Number.isNaN(birth.getTime())) return dash
  const now = new Date()
  let age = now.getFullYear() - birth.getFullYear()
  const monthDiff = now.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
    age -= 1
  }
  return String(age)
}

function birthCaption(birthdate?: number) {
  if (!birthdate) return '—'
  const date = new Date(birthdate)
  if (Number.isNaN(date.getTime())) return '—'
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = String(date.getFullYear()).slice(-2)
  return `${day}/${month}/${year}`
}

function weightCaption(createdAt: string | number | undefined) {
  if (!createdAt) return ''
  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return ''
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = String(date.getFullYear()).slice(-2)
  return `${day}/${month}/${year}`
}
