import { ITEM_CATEGORY_ART } from '../../assets/config/item-categories'
import { CustomIcon } from '../../CustomMui/CustomIcon/CustomIcon'

const CATEGORY_MACRO_IMG: Record<string, string> = {
  proteins: ITEM_CATEGORY_ART.proteins.still,
  carbs: ITEM_CATEGORY_ART.carbs.still,
  fats: ITEM_CATEGORY_ART.fatsOils.still,
  sugars: ITEM_CATEGORY_ART.sweets.still,
}

export function MacroIcon({ macro }: { macro: string }) {
  const src = CATEGORY_MACRO_IMG[macro] || `/macros/${macro}.svg`
  return (
    <CustomIcon
      icon={<img src={src} alt={macro} />}
      size='xs'
      variant='flat'
    />
  )
}
