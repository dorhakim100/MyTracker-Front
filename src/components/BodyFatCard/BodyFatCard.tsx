import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CircularProgress, Typography } from '@mui/material'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import { uploadService } from '../../services/upload.service'
import { bodyFatService } from '../../services/bodyFat/bodyFat.service'
import { showErrorMsg } from '../../services/event-bus.service'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { WeightEdit } from '../WeightCard/WeightEdit'
import type { BodyFatResult } from '../../types/bodyFat/BodyFat'
import { BodyFatDetails } from '../BodyFatDetails/BodyFatDetails'
import PercentIcon from '@mui/icons-material/Percent'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import { displayWeight } from '../../services/units/units.service'

const DEFAULT_WEIGHT = 70

export function BodyFatCard() {
  const { t } = useTranslation()
  const { weightUnit } = useUnitPrefs()
  const prefs = useSelector(
    (storeState: RootState) => storeState.systemModule.prefs
  )
  const user = useSelector(
    (storeState: RootState) => storeState.userModule.user
  )
  const traineeUser = useSelector(
    (storeState: RootState) => storeState.userModule.traineeUser
  )

  const displayUser = traineeUser || user

  const [weightKg, setWeightKg] = useState(DEFAULT_WEIGHT)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isEstimating, setIsEstimating] = useState(false)
  const [slideDialog, setSlideDialog] = useState<{
    open: boolean
    component: 'weight-edit' | 'body-fat-result'
    title: string
  } | null>(null)
  const [result, setResult] = useState<BodyFatResult | null>(null)

  useEffect(() => {
    const logged = displayUser?.lastWeight?.kg
    if (logged) setWeightKg(logged)
  }, [displayUser?.lastWeight?.kg])

  const isBusy = isUploading || isEstimating

  const onPickPhoto = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    if (!ev.target.files?.length) return

    setResult(null)
    setIsUploading(true)

    try {
      const res = await uploadService.uploadBodyFatImg(ev)
      if (res?.secure_url) {
        setImageUrl(res.secure_url)
      } else {
        showErrorMsg(t('messages.error.uploadImg'))
      }
    } catch {
      showErrorMsg(t('messages.error.uploadImg'))
    } finally {
      setIsUploading(false)
      ev.target.value = ''
    }
  }

  const onEstimate = async () => {
    if (!user?._id) {
      showErrorMsg(t('messages.error.userNotFound'))
      return
    }
    if (!imageUrl) {
      showErrorMsg(t('bodyFat.errorNoPhoto'))
      return
    }
    if (!weightKg || weightKg <= 0) {
      showErrorMsg(t('bodyFat.errorInvalidWeight'))
      return
    }

    setResult(null)
    setIsEstimating(true)

    try {
      const estimateResult = await bodyFatService.estimate({
        imageUrl,
        weightKg,
        userId: user?._id,
      })
      setResult(estimateResult)
      setSlideDialog({ open: true, component: 'body-fat-result', title: t('bodyFat.resultTitle') })
    } catch {
      setResult({
        kind: 'error',
        message: t('bodyFat.errorGeneric'),
      })
    } finally {
      setIsEstimating(false)
    }
  }

  const onSaveWeight = (value: number) => {
    setWeightKg(value)
    setSlideDialog(null)
  }

  const getSlideDialogComponent = () => {
    if (slideDialog?.component === 'weight-edit') {
      return (
        <WeightEdit
          value={weightKg}
          onChange={onSaveWeight}
          onClose={() => setSlideDialog(null)}
        />
      )
    }
    if (slideDialog?.component === 'body-fat-result' && result && imageUrl) {
      return (
        <BodyFatDetails
          key={`${result.kind}-${imageUrl}-${weightKg}`}
          imageUrl={imageUrl}
          weightKg={weightKg}
          result={result}
        />
      )
    }
    return null
  }

  const getSlideDialogTitle = () => {
    if (slideDialog?.component === 'weight-edit') {
      return `${t('bodyFat.editWeight')} (${t(
        weightUnit === 'lbs' ? 'weight.lbs' : 'weight.kg'
      )})`
    }
    if (slideDialog?.component === 'body-fat-result') {
      return t('bodyFat.resultTitle')
    }
    return ''
  }

  const getSlideDialogType = () => {
    return slideDialog?.component === 'weight-edit' ? 'half' : 'full'
  }

  return (
    <>
      <Card
        variant='outlined'
        className={`card body-fat-card ${prefs.isDarkMode ? 'dark-mode' : ''} ${
          prefs.favoriteColor
        }`}
      >



<div className="controls-contianer">

        <div className='photo-section'>
          <div className='image-preview box-shadow white-outline'>
            {imageUrl ? (
              <img src={imageUrl} alt={t('bodyFat.photoAlt')} />
            ) : (
              <div className='placeholder'>{t('bodyFat.noPhoto')}</div>
            )}
          </div>
          <label
            className={`upload-button ${prefs.isDarkMode ? 'dark-mode' : ''} ${
              isBusy ? 'disabled' : ''
              }`}
              >
            <input
              type='file'
              accept='image/*'
              // capture='environment'
              onChange={onPickPhoto}
              disabled={isBusy}
              />
            {isUploading ?
            <span className='uploading-text'>
              { t('user.uploading')}
              <CircularProgress size={16} color='inherit' />
            </span>
            : t('bodyFat.uploadPhoto')}
          </label>
        </div>

        <div className='weight-row'>
          <Typography variant='h6' className='weight-value'>
            {displayWeight(weightKg, weightUnit)}
            <span className='weight-unit'>
              {t(weightUnit === 'lbs' ? 'weight.lbs' : 'weight.kg')}
            </span>
          </Typography>
          <CustomButton
            text={t('bodyFat.editWeight')}
            onClick={() => setSlideDialog({ open: true, component: 'weight-edit', title: t('bodyFat.editWeight') })}
            className={`${prefs.favoriteColor} edit-weight-btn`}
            disabled={isBusy}
            />
        </div>
            </div>
        <Typography variant='body2' className='photo-guidance'>
          {t('bodyFat.photoGuidance')}
        </Typography>

        <CustomButton
          text={
            isEstimating ? t('bodyFat.estimating') : t('bodyFat.getEstimate')
          }
          onClick={onEstimate}
          className={`${prefs.favoriteColor} estimate-btn`}
          disabled={isBusy || !imageUrl}
          icon={
          isEstimating ? <CircularProgress size={20} color='inherit' /> :
          <PercentIcon />
          }
        />

        <Typography variant='caption' className='disclaimer'>
          {t('bodyFat.disclaimer')}
        </Typography>
      </Card>

      <SlideDialog
        open={slideDialog?.open || false}
        onClose={() => setSlideDialog(null)}
        component={getSlideDialogComponent() || <></>}
        title={getSlideDialogTitle()}
        type={getSlideDialogType()}
      />
    </>
  )
}
