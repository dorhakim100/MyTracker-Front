import { useTranslation } from 'react-i18next'
import { FillProgress } from '../../../CustomMui/FillProgress/FillProgress'
import { useUnitPrefs } from '../../../hooks/useUnitPrefs'
import {
  getExtraMacroProgress,
  isOverSugarLimit,
  type ExtraMacroEntry,
} from '../../../services/macros/extra-macros.service'
import { displayFood, roundTo } from '../../../services/units/units.service'
import { GoalBanner } from '../../GoalBanner/GoalBanner'
import { extraMacrosNs } from '../locals'

interface TrackedMacroProps {
  entry: ExtraMacroEntry
  color: 'fibers' | 'sugars'
}

export function TrackedMacro({ entry, color }: TrackedMacroProps) {
  const { t } = useTranslation()
  const { t: tExtra } = useTranslation(extraMacrosNs)
  const { foodUnit } = useUnitPrefs()

  const { macro, amount = 0, target, missingCount } = entry
  const { percent, percentBefore, shouldPulse } = getExtraMacroProgress(entry)
  const isOverLimit = isOverSugarLimit(entry)

  function toShown(grams: number) {
    return roundTo(displayFood(grams, foodUnit), 1)
  }

  return (
    <div className={`tracked-macro ${isOverLimit ? 'over-limit' : ''}`}>
      <span className='label'>{t(`macros.${macro}`)}</span>
      <FillProgress
        value={percent}
        color={isOverLimit ? 'danger' : color}
        position='bottom'
        className='tracked-macro-progress'
        pulseAnimation={shouldPulse}
        pulseFrom={percentBefore}
      >
        <GoalBanner
          current={toShown(amount)}
          goal={target ? toShown(target) : undefined}
          isGoal={!!target}
          animateCurrent
          afterValue={foodUnit}
          icon={<img src={`/macros/${color}.svg`} alt='' />}
          iconPlacement='left'
        />
      </FillProgress>
      {isOverLimit && (
        <span className='extra-macro-caption warning'>
          {tExtra('overLimit', {
            amount: `${toShown(amount - (target ?? 0))}${foodUnit}`,
          })}
        </span>
      )}
      {!!missingCount && (
        <span className='extra-macro-caption'>
          {tExtra('missing', { count: missingCount })}
        </span>
      )}
    </div>
  )
}
