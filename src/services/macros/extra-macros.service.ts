import type { Goal } from '../../types/goal/Goal'
import type { Macros } from '../../types/macros/Macros'
import type { User } from '../../types/user/User'
import { roundTo } from '../units/units.service'

export type ExtraMacro = 'fiber' | 'sugar'
export type ExtraAmounts = Pick<Macros, ExtraMacro>

export interface ExtraMacroEntry {
  macro: ExtraMacro
  /** Missing means that no food has a known value. */
  amount?: number
  /** Amount before a pending change. Set it to preview the change. */
  baseline?: number
  target?: number
  /** How many foods have no value for this macro. */
  missingCount?: number
  isEstimated?: boolean
}

export const EXTRA_MACROS: ExtraMacro[] = ['fiber', 'sugar']

const TARGET_PER_1000_KCAL: Record<ExtraMacro, number> = {
  fiber: 14,
  sugar: 45,
}

function isKnown(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/** Copies the known values only, so a missing value stays missing. */
export function scaleExtraMacros(
  source: ExtraAmounts | undefined | null,
  factor = 1,
  digits = 1
): ExtraAmounts {
  const amounts: ExtraAmounts = {}
  for (const macro of EXTRA_MACROS) {
    const value = source?.[macro]
    if (isKnown(value)) amounts[macro] = roundTo(value * factor, digits)
  }
  return amounts
}

/** Total of the known values. A total stays missing when no food has a value. */
export function sumExtraMacros(
  foods: Array<{ macros?: ExtraAmounts | null }>
): ExtraAmounts {
  const totals: ExtraAmounts = {}
  for (const { macros } of foods) {
    for (const macro of EXTRA_MACROS) {
      const value = macros?.[macro]
      if (isKnown(value)) totals[macro] = (totals[macro] ?? 0) + value
    }
  }
  return scaleExtraMacros(totals)
}

export function getExtraMacroEntries(
  macros: ExtraMacro[],
  foods: Array<{ macros?: ExtraAmounts | null }>,
  targets?: ExtraAmounts
): ExtraMacroEntry[] {
  const totals = sumExtraMacros(foods)
  return macros.map((macro) => ({
    macro,
    amount: totals[macro],
    target: targets?.[macro],
    missingCount: foods.filter((food) => !isKnown(food.macros?.[macro])).length,
  }))
}

/**
 * Bar percents for an entry. `percentBefore` is the bar before the pending change.
 * A day that is already over the target has a full bar, so it does not pulse.
 */
export function getExtraMacroProgress({
  amount = 0,
  baseline = amount,
  target,
}: ExtraMacroEntry) {
  if (!target) return { percent: 0, percentBefore: 0, shouldPulse: false }

  const hasPendingChange = Math.round(amount - baseline) !== 0
  return {
    percent: (amount / target) * 100,
    percentBefore: (baseline / target) * 100,
    shouldPulse: hasPendingChange && baseline <= target,
  }
}

export function isOverSugarLimit({ macro, amount, target }: ExtraMacroEntry) {
  return macro === 'sugar' && !!target && (amount ?? 0) > target
}

export function getTrackedMacros(
  user: Pick<User, 'isTrackFiber' | 'isTrackSugar'> | null | undefined
): ExtraMacro[] {
  return EXTRA_MACROS.filter((macro) =>
    macro === 'fiber' ? user?.isTrackFiber : user?.isTrackSugar
  )
}

/** Locale key for the name of the tracked values: fiber, sugar, or both. */
export function getExtraMacrosTitle(macros: ExtraMacro[]) {
  return macros.length > 1 ? 'macros.fiberAndSugar' : `macros.${macros[0]}`
}

/** Fiber is a goal and sugar is a limit. Both follow the suggested calories. */
export function suggestExtraMacros(
  macros: ExtraMacro[],
  calories: number
): ExtraAmounts {
  const targets: ExtraAmounts = {}
  for (const macro of macros) {
    targets[macro] = Math.round((TARGET_PER_1000_KCAL[macro] * calories) / 1000)
  }
  return targets
}

export function getGoalExtraMacros(goal: Goal | undefined): ExtraAmounts {
  return scaleExtraMacros(goal?.macros, 1, 0)
}
