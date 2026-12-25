import { forwardRef, type HTMLAttributes } from 'react'
import CircularProgress from '@mui/material/CircularProgress'
import { useChat } from '@mui/x-chat-headless'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { ScrollHint } from '../ScrollHint/ScrollHint'

interface ChatMessageScrollerProps extends HTMLAttributes<HTMLDivElement> {
  ownerState?: unknown
}

export const ChatMessageScroller = forwardRef<
  HTMLDivElement,
  ChatMessageScrollerProps
>(function ChatMessageScroller(
  { children, className, ownerState: _ownerState, ...props },
  ref
) {
  const { isLoadingHistory, messages } = useChat()
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const showLoader = isLoadingHistory && messages.length === 0

  return (
    <div
      ref={ref}
      className={`chat-message-scroller ${className || ''}`}
      {...props}
    >
      {showLoader && (
        <div className='chat-messages-loader'>
          <CircularProgress
            size={50}
            className={`${prefs.favoriteColor || ''}`}
          />
        </div>
      )}
      {children}
      <ScrollHint
        position='top'
        justify='start'
        variant='strong'
      />
      <ScrollHint
        position='bottom'
        justify='end'
        variant='strong'
      />
    </div>
  )
})
