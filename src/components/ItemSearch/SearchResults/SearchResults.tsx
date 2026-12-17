import { useTranslation } from 'react-i18next'

import { ItemCardSkeleton } from '../../ItemCard/ItemCardSkeleton/ItemCardSkeleton'
import { EmptyState } from '../EmptyState/EmptyState'
import { ItemBrowseGrid } from '../ItemBrowseGrid/ItemBrowseGrid'
import { Item } from '../../../types/item/Item'
import { ItemCategoryId } from '../../../assets/config/item-categories'
import { useItemsByCategory } from '../../../hooks/useItemsByCategory'

interface SearchResultsProps {
  items: Item[]
  isLoading: boolean
  matchedCategory: ItemCategoryId | null
  sortBy: string
  onItemClick: (item: Item) => void
  onFavoriteClick: (item: Item) => void
}

function getSearchItemKey(item: Item) {
  return item.searchId || item._id || ''
}

function mergeUniqueItems(primary: Item[], extra: Item[]) {
  const ids = new Set(primary.map(getSearchItemKey).filter(Boolean))
  const incoming = extra.filter((item) => {
    const key = getSearchItemKey(item)
    return key && !ids.has(key)
  })
  return [...primary, ...incoming]
}

export function SearchResults({
  items,
  isLoading,
  matchedCategory,
  sortBy,
  onItemClick,
  onFavoriteClick,
}: SearchResultsProps) {
  const { t } = useTranslation()

  // A query that names a category keeps going through that category once the
  // search hits run out.
  const {
    items: categoryItems,
    isLoading: isCategoryLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useItemsByCategory({
    category: matchedCategory,
    sortBy,
  })

  const allItems = mergeUniqueItems(items, categoryItems)
  const hasMore = !!hasNextPage

  const onReachBottom = async () => {
    if (hasNextPage) await fetchNextPage()
  }

  if (isLoading || (!allItems.length && isCategoryLoading)) {
    return (
      <div className='search-results-container'>
        <div className='category-browse-grid'>
          {Array.from({ length: 10 }).map((_, index) => (
            <ItemCardSkeleton key={`search-results-skeleton-${index}`} />
          ))}
        </div>
      </div>
    )
  }

  if (!allItems.length) {
    return (
      <div className='search-results-container'>
        <EmptyState text={t('meals.noResults')} />
      </div>
    )
  }

  return (
    <div className='search-results-container'>
      <ItemBrowseGrid
        items={allItems}
        hasMore={hasMore}
        isLoadingMore={isFetchingNextPage}
        onItemClick={onItemClick}
        onFavoriteClick={onFavoriteClick}
        onReachBottom={onReachBottom}
      />
    </div>
  )
}
