import { useTranslation } from 'react-i18next'

import { ItemCardSkeleton } from '../../ItemCard/ItemCardSkeleton/ItemCardSkeleton'
import { EmptyState } from '../EmptyState/EmptyState'
import { ItemBrowseGrid } from '../ItemBrowseGrid/ItemBrowseGrid'
import { Item } from '../../../types/item/Item'
import { ItemCategoryId } from '../../../assets/config/item-categories'
import { useItemsByCategory } from '../../../hooks/useItemsByCategory'
import { itemSearchCategoriesNs } from '../locals'

interface CategoryBrowseProps {
  category: ItemCategoryId
  sortBy: string
  txt: string
  onItemClick: (item: Item) => void
  onFavoriteClick: (item: Item) => void
}

export function CategoryBrowse({
  category,
  sortBy,
  txt,
  onItemClick,
  onFavoriteClick,
}: CategoryBrowseProps) {
  const { t } = useTranslation(itemSearchCategoriesNs)
  const {
    items,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isError,
  } = useItemsByCategory({
    category,
    txt,
    sortBy,
  })

  return (
    <div className='category-browse'>
      <h3 className='bold-header category-section-title'>
        {t(`categories.${category}`)}
      </h3>

      {isError ? (
        <EmptyState text={t('noCategoryResults')} />
      ) : isLoading && !items.length ? (
        <div className='category-browse-grid'>
          {Array.from({ length: 10 }).map((_, index) => (
            <ItemCardSkeleton key={`category-browse-skeleton-${index}`} />
          ))}
        </div>
      ) : !items.length ? (
        <EmptyState text={t('noCategoryResults')} />
      ) : (
        <ItemBrowseGrid
          items={items}
          hasMore={!!hasNextPage}
          isLoadingMore={isFetchingNextPage}
          onItemClick={onItemClick}
          onFavoriteClick={onFavoriteClick}
          onReachBottom={async () => {
            await fetchNextPage()
          }}
        />
      )}
    </div>
  )
}
