import { useTranslation } from 'react-i18next'
import { Typography } from '@mui/material'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import { installBannerNs } from './locals'
import './locals'

type InstallBannerProps = {
  onInstall: () => Promise<void>
  onDismiss: () => void
}

export function InstallBanner({ onInstall, onDismiss }: InstallBannerProps) {
  const { t } = useTranslation(installBannerNs)

  function onInstallClick() {
    onInstall().catch(() => undefined)
  }

  return (
    <div className='install-banner-container'>
      <Typography className='install-banner-label'>{t('label')}</Typography>
      <CustomButton text={t('install')} onClick={onInstallClick} />
      <CustomButton
        text={t('dismiss')}
        onClick={onDismiss}
        variant='subtle'
        className='install-banner-dismiss'
      />
    </div>
  )
}
