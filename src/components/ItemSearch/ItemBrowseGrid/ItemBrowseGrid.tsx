import { useSelector } from 'react-redux'

import { ItemCard } from '../../ItemCard/ItemCard'
import { BottomReachIndicator } from '../../BottomReachIndicator/BottomReachIndicator'
import { VirtualList } from '../../../CustomMui/VirtualList/VirtualList'
import { Item } from '../../../types/item/Item'
import { searchService } from '../../../services/search/search-service'
import { RootState } from '../../../store/store'

interface ItemBrowseGridProps {
  items: Item[]
  hasMore: boolean
  isLoadingMore: boolean
  onItemClick: (item: Item) => void
  onFavoriteClick: (item: Item) => void
  onReachBottom: () => void | Promise<void>
  getScrollElement?: () => HTMLElement | null
  scrollElement?: HTMLElement | null
}

function getItemKey(item: Item) {
  return item.searchId || item._id || ''
}

export function ItemBrowseGrid({
  items,
  hasMore,
  isLoadingMore,
  onItemClick,
  onFavoriteClick,
  onReachBottom,
  getScrollElement,
  scrollElement,
}: ItemBrowseGridProps) {
  const user = useSelector((state: RootState) => state.userModule.user)

  return (
    <div className='item-browse-grid-container'>
      <VirtualList
        items={items}
        layout='grid'
        columns={2}
        className='item-browse-grid'
        getKey={getItemKey}
        getScrollElement={getScrollElement}
        scrollElement={scrollElement}
        renderItem={(item) => (
          <ItemCard
            item={item}
            isFavorite={searchService.isFavorite(item, user) || false}
            onClick={onItemClick}
            onFavoriteClick={onFavoriteClick}
          />
        )}
      />
      <div className='item-browse-grid-sentinel'>
        <BottomReachIndicator
          hasMore={hasMore}
          isLoading={isLoadingMore}
          onReachBottom={onReachBottom}
        />
      </div>
    </div>
  )
}
