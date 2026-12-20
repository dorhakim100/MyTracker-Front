import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Typography } from '@mui/material'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { CustomAnimatedText } from '../../CustomMui/CustomAnimatedText/CustomAnimatedText'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import type { BodyFatResult } from '../../types/bodyFat/BodyFat'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import { displayWeight } from '../../services/units/units.service'

export interface BodyFatDetailsProps {
  imageUrl: string
  weightKg: number
  result: BodyFatResult
  applyLabel?: string
  onApply?: () => void
}

export function BodyFatDetails({
  imageUrl,
  weightKg,
  result,
  applyLabel,
  onApply,
}: BodyFatDetailsProps) {
  const { t } = useTranslation()
  const { weightUnit } = useUnitPrefs()
  const prefs = useSelector(
    (storeState: RootState) => storeState.systemModule.prefs
  )

  const animatedText = useMemo(() => {
    if (result.kind === 'success') return result.note
    return result.message
  }, [result])

  const isRtl = prefs.lang === 'he'

  const minBodyFat = result.kind === 'success' ? result.minPercent : 0
const maxBodyFat = result.kind === 'success' ? result.maxPercent : 0


    return (
      <div
        className={`body-fat-details ${prefs.isDarkMode ? 'dark-mode' : ''} ${
          isRtl ? 'rtl' : ''
        }`}
      >
        <div className='details-photo box-shadow white-outline'>
          <img src={imageUrl} alt={t('bodyFat.photoAlt')} />
        </div>

        <div className='details-meta'>
          <div className='meta-item result-item'>
            <Typography variant='h4' className='meta-value result-range'>
              {t('bodyFat.resultRange', {
                min: minBodyFat,
                max: maxBodyFat,
              })}
            </Typography>
              <Typography variant='caption' className='meta-label'>
                {t('bodyFat.detailsBodyFat')}
              </Typography>
          </div>
          <div className='meta-item'>
            <Typography variant='h4' className='meta-value'>
              {displayWeight(weightKg, weightUnit)}
              <span className='meta-unit'>
                {t(weightUnit === 'lbs' ? 'weight.lbs' : 'weight.kg')}
              </span>
            </Typography>
            <Typography variant='caption' className='meta-label'>
              {t('bodyFat.detailsWeight')}
            </Typography>
          </div>

        </div>

        <div className='details-note typewriter-container subtle-bg'>
          <Typography variant='body1' component='div' className='note-text'>
            <CustomAnimatedText>{animatedText}</CustomAnimatedText>
          </Typography>
        </div>
        {onApply && applyLabel && result.kind === 'success' && (
          <CustomButton
            text={applyLabel}
            onClick={onApply}
            fullWidth
            className={prefs.favoriteColor}
          />
        )}
      </div>
    )

}
