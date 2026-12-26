import { useTranslation } from 'react-i18next'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import { displayFood, roundTo } from '../../services/units/units.service'
import type {
  ExtraMacro,
  ExtraMacroEntry,
} from '../../services/macros/extra-macros.service'
import { TrackedMacro } from './TrackedMacro/TrackedMacro'
import { extraMacrosNs } from './locals'
import './locals'

export const EXTRA_MACRO_COLORS: Record<ExtraMacro, 'fibers' | 'sugars'> = {
  fiber: 'fibers',
  sugar: 'sugars',
}

interface ExtraMacrosProps {
  /** `grams` shows the amounts. `tracking` also shows progress to the target. */
  mode: 'grams' | 'tracking'
  entries: ExtraMacroEntry[]
  onClick?: (event: React.MouseEvent<HTMLDivElement>) => void
}

export function ExtraMacros({ mode, entries, onClick }: ExtraMacrosProps) {
  const { t } = useTranslation()
  const { t: tExtra } = useTranslation(extraMacrosNs)
  const { foodUnit } = useUnitPrefs()

  if (!entries.length) return null

  function getCaption(entry: ExtraMacroEntry) {
    if (entry.amount == null) return ''
    if (entry.missingCount) {
      return tExtra('missing', { count: entry.missingCount })
    }
    return entry.isEstimated ? tExtra('estimated') : ''
  }

  function getValue({ amount, isEstimated }: ExtraMacroEntry) {
    if (amount == null) return tExtra('noData')
    const shown = roundTo(displayFood(amount, foodUnit), 1)
    return `${isEstimated ? '~' : ''}${shown}${foodUnit}`
  }

  return (
    <div
      className={`extra-macros-container ${mode} ${onClick ? 'clickable' : ''}`}
      onClick={onClick}
    >
      {entries.map((entry) => (
        <div
          key={entry.macro}
          className={`extra-macro ${EXTRA_MACRO_COLORS[entry.macro]}`}
        >
          {mode === 'tracking' ? (
            <TrackedMacro
              entry={entry}
              color={EXTRA_MACRO_COLORS[entry.macro]}
            />
          ) : (
            <>
              <div className='banner'>
                <div className='swatch-macro-container'>
                  <span className='swatch' />
                  <span className='label'>{t(`macros.${entry.macro}`)}</span>
                </div>
                <span
                  className={`value ${entry.amount == null ? 'no-data' : ''}`}
                >
                  {getValue(entry)}
                </span>
              </div>
              {getCaption(entry) && (
                <span className='extra-macro-caption'>{getCaption(entry)}</span>
              )}
            </>
          )}
        </div>
      ))}
    </div>
  )
}
