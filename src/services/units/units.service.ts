import { getArrayOfNumbers } from '../util.service'

export type WeightUnit = 'kg' | 'lbs'
export type HeightUnit = 'cm' | 'ft'
export type FoodUnit = 'g' | 'oz'
export type DistanceUnit = 'km' | 'mi'

export const DEFAULT_WEIGHT_UNIT: WeightUnit = 'kg'
export const DEFAULT_HEIGHT_UNIT: HeightUnit = 'cm'
export const DEFAULT_FOOD_UNIT: FoodUnit = 'g'
export const DEFAULT_DISTANCE_UNIT: DistanceUnit = 'km'

const KG_TO_LBS = 2.2046226218
const CM_TO_IN = 1 / 2.54
const G_TO_OZ = 0.03527396195
const KM_TO_MI = 0.6213711922

export function toWeightUnit(value: unknown): WeightUnit {
  return value === 'lbs' ? 'lbs' : DEFAULT_WEIGHT_UNIT
}

export function toHeightUnit(value: unknown): HeightUnit {
  return value === 'ft' ? 'ft' : DEFAULT_HEIGHT_UNIT
}

export function toFoodUnit(value: unknown): FoodUnit {
  return value === 'oz' ? 'oz' : DEFAULT_FOOD_UNIT
}

export function toDistanceUnit(value: unknown): DistanceUnit {
  return value === 'mi' ? 'mi' : DEFAULT_DISTANCE_UNIT
}

export function kgToLbs(kg: number) {
  return kg * KG_TO_LBS
}

export function lbsToKg(lbs: number) {
  return lbs / KG_TO_LBS
}

export function cmToInches(cm: number) {
  return cm * CM_TO_IN
}

export function inchesToCm(inches: number) {
  return inches / CM_TO_IN
}

export function gToOz(grams: number) {
  return grams * G_TO_OZ
}

export function ozToG(oz: number) {
  return oz / G_TO_OZ
}

export function kmToMi(km: number) {
  return km * KM_TO_MI
}

export function miToKm(mi: number) {
  return mi / KM_TO_MI
}

export function roundTo(value: number, digits: number) {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

export function cmToFeetInches(cm: number) {
  const totalInches = Math.round(cmToInches(cm))
  const feet = Math.floor(totalInches / 12)
  const inches = totalInches - feet * 12
  return { feet, inches }
}

export function feetInchesToCm(feet: number, inches: number) {
  return Math.round(inchesToCm(feet * 12 + inches))
}

export function displayWeight(kg: number, unit: WeightUnit) {
  if (unit === 'lbs') return roundTo(kgToLbs(kg), 1)
  return kg
}

export function storeWeight(value: number, unit: WeightUnit) {
  if (unit === 'lbs') return roundTo(lbsToKg(value), 1)
  return value
}

export function displayLength(cm: number, unit: HeightUnit) {
  if (unit === 'ft') return roundTo(cmToInches(cm), 1)
  return cm
}

export function storeLength(value: number, unit: HeightUnit) {
  if (unit === 'ft') return roundTo(inchesToCm(value), 1)
  return value
}

export function displayFood(grams: number, unit: FoodUnit) {
  if (unit === 'oz') return roundTo(gToOz(grams), 1)
  return grams
}

export function storeFood(value: number, unit: FoodUnit) {
  if (unit === 'oz') return roundTo(ozToG(value), 1)
  return value
}

export function displayDistance(km: number, unit: DistanceUnit) {
  if (unit === 'mi') return roundTo(kmToMi(km), 2)
  return km
}

export function formatHeight(cm: number, unit: HeightUnit) {
  if (unit !== 'ft') return `${Math.round(cm)}`
  const { feet, inches } = cmToFeetInches(cm)
  return `${feet}'${inches}"`
}

export function convertSeries(
  values: Array<number | null>,
  convert: (value: number) => number
) {
  return values.map((value) => (value == null ? null : convert(value)))
}

export function pickerNumbers(min: number, max: number) {
  return getArrayOfNumbers(min, max) as number[]
}

export function weightPickerRange(
  minKg: number,
  maxKg: number,
  unit: WeightUnit
) {
  if (unit === 'kg') return { min: minKg, max: maxKg }
  return {
    min: Math.round(kgToLbs(minKg)),
    max: Math.round(kgToLbs(maxKg)),
  }
}

export function lengthPickerRange(
  minCm: number,
  maxCm: number,
  unit: HeightUnit
) {
  if (unit === 'cm') return { min: minCm, max: maxCm }
  return {
    min: Math.round(cmToInches(minCm)),
    max: Math.round(cmToInches(maxCm)),
  }
}

export function foodPickerRange(minG: number, maxG: number, unit: FoodUnit) {
  if (unit === 'g') return { min: minG, max: maxG }
  return {
    min: 0,
    max: Math.ceil(gToOz(maxG)),
  }
}

export function tenthValues(min: number, max: number) {
  const values: number[] = []
  for (let step = Math.round(min * 10); step <= Math.round(max * 10); step++) {
    values.push(step / 10)
  }
  return values
}

export function feetPickerValues(minCm: number, maxCm: number) {
  const minFeet = cmToFeetInches(minCm).feet
  const maxFeet = cmToFeetInches(maxCm).feet
  return pickerNumbers(minFeet, maxFeet)
}

export const unitsService = {
  toWeightUnit,
  toHeightUnit,
  toFoodUnit,
  toDistanceUnit,
  displayWeight,
  storeWeight,
  displayLength,
  storeLength,
  displayFood,
  storeFood,
  displayDistance,
  formatHeight,
  cmToFeetInches,
  feetInchesToCm,
  convertSeries,
  pickerNumbers,
  weightPickerRange,
  lengthPickerRange,
  foodPickerRange,
  tenthValues,
  feetPickerValues,
}
