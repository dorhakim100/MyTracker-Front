import { LoggedToday } from '../../types/loggedToday/LoggedToday'
import { User } from '../../types/user/User'

export interface MacrosInGrams {
  protein: number
  carbs: number
  fats: number
}

export interface MacroCaloriesBreakdown {
  protein: number
  carbs: number
  fats: number
  total: number
}

const CALORIES_PER_GRAM = {
  protein: 4,
  carbs: 4,
  fats: 9,
} as const

// from grams to calories

export function calculateProteinCalories(proteinGrams: number): number {
  return Math.abs(proteinGrams * CALORIES_PER_GRAM.protein)
  return Math.abs(Math.round(proteinGrams * CALORIES_PER_GRAM.protein))
}

export function calculateCarbCalories(carbsGrams: number): number {
  return Math.abs(carbsGrams * CALORIES_PER_GRAM.carbs)
  return Math.abs(Math.round(carbsGrams * CALORIES_PER_GRAM.carbs))
}

export function calculateFatCalories(fatsGrams: number): number {
  return Math.abs(fatsGrams * CALORIES_PER_GRAM.fats)
  return Math.abs(Math.round(fatsGrams * CALORIES_PER_GRAM.fats))
}

// from calories to grams

export function calculateProteinFromCalories(calories: number): number {
  return Math.abs(calories / CALORIES_PER_GRAM.protein)
  return Math.abs(Math.round(calories / CALORIES_PER_GRAM.protein))
}

export function calculateCarbsFromCalories(calories: number): number {
  return Math.abs(calories / CALORIES_PER_GRAM.carbs)
  return Math.abs(Math.round(calories / CALORIES_PER_GRAM.carbs))
}

export function calculateFatFromCalories(calories: number): number {
  return Math.abs(calories / CALORIES_PER_GRAM.fats)
  return Math.abs(Math.round(calories / CALORIES_PER_GRAM.fats))
}

const PROTEIN_GRAMS_PER_KG = { lose: 2.5, maintain: 2.4, gain: 2.2 } as const
const FAT_SHARE_OF_REMAINING = 0.4

// Lose is 2.5g per kg, maintain 2.4, gain 2.2.
// Of the calories left, 40% go to fat and the rest to carbs.
export function suggestMacros(
  calories: number,
  weightKg = 0,
  target: 'lose' | 'maintain' | 'gain' = 'maintain'
) {
  const safe = Number.isFinite(calories) ? Math.max(0, Math.round(calories)) : 0
  const weight = Number.isFinite(weightKg) ? Math.max(0, weightKg) : 0
  const proteinPerKg = PROTEIN_GRAMS_PER_KG[target]
  const protein = weight
    ? Math.min(Math.round(weight * proteinPerKg), Math.floor(safe / 4))
    : Math.round(
        (safe * (target === 'gain' ? 0.25 : 0.3)) / CALORIES_PER_GRAM.protein
      )
  const remaining = Math.max(0, safe - protein * CALORIES_PER_GRAM.protein)
  const fat = Math.round(
    (remaining * FAT_SHARE_OF_REMAINING) / CALORIES_PER_GRAM.fats
  )
  const carbs = Math.max(
    0,
    Math.round(
      (remaining - fat * CALORIES_PER_GRAM.fats) / CALORIES_PER_GRAM.carbs
    )
  )
  return { protein, carbs, fat }
}

const CALORIES_DIFF = 400

export function caloriesForTarget(maintain: number, target?: string) {
  if (target === 'lose') return maintain - CALORIES_DIFF
  if (target === 'gain') return maintain + CALORIES_DIFF
  return maintain
}

export function calculateCaloriesFromMacros(
  macros: MacrosInGrams
): MacroCaloriesBreakdown {
  const protein = calculateProteinCalories(macros.protein)
  const carbs = calculateCarbCalories(macros.carbs)
  const fats = calculateFatCalories(macros.fats)
  const total = Math.abs(protein + carbs + fats)
  return { protein, carbs, fats, total }
}

export function roundToNearest50(value: number): number {
  // return Math.round(value / 50) * 50
  return Math.round(value)
}

export function roundCaloriesToNearest50(value: number): number {
  return Math.round(value / 50) * 50
  return Math.round(value)
}

export function getPercentageValue(type = 'calories', user: User | null) {
  if (user) {
    let percentage = 0
    switch (type) {
      case 'calories':
        percentage = Math.round(
          (user.loggedToday.calories / user?.currGoal?.dailyCalories) * 100
        )
        break
      case 'protein':
        percentage = Math.round(
          (getMacrosAmount('protein', user) / user?.currGoal?.macros.protein) *
            100
        )
        break
      case 'carbs':
        percentage = Math.round(
          (getMacrosAmount('carbs', user) / user?.currGoal?.macros.carbs) * 100
        )
        break
      case 'fat':
        percentage = Math.round(
          (getMacrosAmount('fat', user) / user?.currGoal?.macros.fat) * 100
        )
        break
    }
    return percentage > 100 ? 100 : percentage
  }
  return 0
}

export function getMacrosAmount(
  macro: 'protein' | 'carbs' | 'fat',
  user: User
) {
  return user
    ? Math.round(
        user.loggedToday.logs.reduce((acc, log) => acc + log.macros[macro], 0)
      )
    : 0
}
export function getMacrosAmountFromDay(
  day: LoggedToday,
  macro: 'protein' | 'carbs' | 'fat'
) {
  return day.logs
    ? day.logs.reduce((acc, log) => acc + log.macros[macro], 0).toFixed(0)
    : 0
}
