import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { Typography } from '@mui/material'
import { RootState } from '../../store/store'
import { removeTraineeUser } from '../../store/actions/user.actions'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import { usePwaDetect } from '../../hooks/usePwaDetect'
import { avatarSrc } from '../../services/user/avatar.service'
import { traineeUserCardNs } from './locals'
import './locals'

export function TraineeUserCard() {
  const { t } = useTranslation(traineeUserCardNs)
  const { isPwaInstalled } = usePwaDetect()
  const traineeUser = useSelector(
    (state: RootState) => state.userModule.traineeUser
  )
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const isRtl = prefs.lang === 'he'
  const displayName = traineeUser?.details.fullname
  const displayImage = avatarSrc(traineeUser?.details)
  const [isHidden, setIsHidden] = useState(true)

  const getMode = () => {
    if (prefs.isNative) return 'native'
    if (isPwaInstalled) return 'pwa'
    return 'web'
  }

  return (
    <div
      className={`trainee-user-card-container ${
        prefs.isDarkMode ? 'dark-mode' : ''
      } ${isHidden ? 'hidden' : ''} ${prefs.favoriteColor} ${
        isRtl ? 'rtl' : ''
      } ${getMode()}`}
      onClick={() => {
        setIsHidden(!isHidden)
      }}
    >
      <div className='trainee-details'>
        <img
          src={displayImage}
          alt={displayName}
        />
        <div className='trainee-user-card-copy'>
          <Typography variant='subtitle1'>{displayName}</Typography>
          <Typography
            variant='caption'
            className='trainee-user-card-viewing'
          >
            {t('viewing')}
          </Typography>
        </div>
      </div>
      <CustomButton
        text={t('stop')}
        className='disable-button'
        onClick={() => {
          removeTraineeUser()
        }}
      />
      <span className={`handle ${prefs.isDarkMode ? 'dark-mode' : ''}`}></span>
    </div>
  )
}
