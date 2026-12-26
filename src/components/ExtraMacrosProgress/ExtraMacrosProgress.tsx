import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { Card, Typography } from '@mui/material'

import { CustomIcon } from '../../CustomMui/CustomIcon/CustomIcon'
import { FillProgress } from '../../CustomMui/FillProgress/FillProgress'
import { resolveFillColor } from '../../CustomMui/fillColors'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import {
  getExtraMacroProgress,
  getExtraMacrosTitle,
  isOverSugarLimit,
  type ExtraMacroEntry,
} from '../../services/macros/extra-macros.service'
import { displayFood } from '../../services/units/units.service'
import { RootState } from '../../store/store'
import { CircularProgress } from '../CircularProgress/CircularProgress'
import { DayGoalEdit } from '../DayGoalEdit/DayGoalEdit'
import { EditIcon } from '../EditIcon/EditIcon'
import { EXTRA_MACRO_COLORS } from '../ExtraMacros/ExtraMacros'
import { extraMacrosNs } from '../ExtraMacros/locals'
import { GoalBanner } from '../GoalBanner/GoalBanner'
import { MacroIcon } from '../MacroIcon/MacroIcon'
import { SlideDialog } from '../SlideDialog/SlideDialog'

interface ExtraMacrosProgressProps {
  /** One entry for each tracked value: fiber, sugar, or both. */
  entries: ExtraMacroEntry[]
  isEditButton?: boolean
}

export function ExtraMacrosProgress({
  entries,
  isEditButton = true,
}: ExtraMacrosProgressProps) {
  const { t } = useTranslation()
  const { t: tExtra } = useTranslation(extraMacrosNs)
  const { foodUnit } = useUnitPrefs()
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const [isEditOpen, setIsEditOpen] = useState(false)

  const title = t(getExtraMacrosTitle(entries.map((entry) => entry.macro)))

  function toShown(grams = 0) {
    return displayFood(grams, foodUnit).toFixed(foodUnit === 'oz' ? 1 : 0)
  }

  function getColor(entry: ExtraMacroEntry) {
    const name = isOverSugarLimit(entry)
      ? 'danger'
      : EXTRA_MACRO_COLORS[entry.macro]
    return resolveFillColor(name)[prefs.isDarkMode ? 'dark' : 'light']
  }

  return (
    <>
      <Card
        className={`card macros-progress extra-macros-progress ${
          prefs.isDarkMode ? 'dark-mode' : ''
        } ${prefs.favoriteColor}`}
      >
        <div className='title-row'>
          <CustomIcon name='macros' size='m' padded={false} />
          <Typography variant='h5' className='bold-header'>
            {title}
          </Typography>
        </div>
        {isEditButton && <EditIcon onClick={() => setIsEditOpen(true)} />}
        <div className='macros-container'>
          {entries.map((entry) => {
            const { percent } = getExtraMacroProgress(entry)
            return (
              <div className='macro-container' key={entry.macro}>
                <CircularProgress
                  value={percent}
                  text={toShown(entry.target)}
                  color={getColor(entry)}
                  // Sugar is a limit, so it never gets the goal pulse.
                  hasGoalPulse={entry.macro === 'fiber'}
                />
                <span>{t(`macros.${entry.macro}`)}</span>
                <FillProgress
                  value={percent}
                  color={getColor(entry)}
                  position='bottom'
                  className='macros-progress-container'
                >
                  <GoalBanner
                    current={toShown(entry.amount)}
                    goal={toShown(entry.target)}
                    isGoal={!!entry.target}
                    afterValue={foodUnit}
                    icon={<MacroIcon macro={EXTRA_MACRO_COLORS[entry.macro]} />}
                  />
                </FillProgress>
                {!!entry.missingCount && (
                  <span className='missing-caption'>
                    {tExtra('missing', { count: entry.missingCount })}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </Card>
      <SlideDialog
        open={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        component={
          <DayGoalEdit
            open={isEditOpen}
            onClose={() => setIsEditOpen(false)}
            field='extraMacros'
            successMessage={t('messages.success.updateMacros')}
            errorMessage={t('messages.error.updateMacros')}
          />
        }
        title={t('goal.editGoal')}
        type='half'
      />
    </>
  )
}
