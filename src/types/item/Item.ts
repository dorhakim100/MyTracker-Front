import { Macros } from '../macros/Macros'
import { MealItem } from '../mealItem/MealItem'
import { ItemName } from './LocalizedName'
import { ItemUnit } from './ItemUnit'

export interface Item {
  _id?: string
  name: ItemName
  searchId?: string
  image?: string
  macros: Macros
  type: 'food' | 'product' | 'meal' | 'custom' | ''
  items?: MealItem[]
  popularity?: number
  isCurated?: boolean
  searchTerms?: string[]
  categories?: string[]
  matchType?: 'direct' | 'similar'
  createdBy?: string
  unit?: ItemUnit
  /** Values taken from a similar product, not from the exact label. */
  estimatedNutrients?: ('fiber' | 'sugar')[]
}
