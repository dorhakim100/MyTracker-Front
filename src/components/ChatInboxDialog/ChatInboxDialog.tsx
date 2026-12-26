import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import AddIcon from '@mui/icons-material/Add'
import { RootState } from '../../store/store'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { SlideDialogFilters } from '../SlideDialog/SlideDialogFilters'
import { useSlideDialogHeaderAction } from '../SlideDialog/slide-dialog-header-action'
import { CustomList } from '../../CustomMui/CustomList/CustomList'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import { CustomInput } from '../../CustomMui/CustomInput/CustomInput'
import { ChatUnreadBadge } from '../../CustomMui/ChatUnreadBadge/ChatUnreadBadge'
import { EmptyState } from '../ItemSearch/EmptyState/EmptyState'
import { DirectChatDialog } from '../DirectChatDialog/DirectChatDialog'
import { BottomReachIndicator } from '../BottomReachIndicator/BottomReachIndicator'
import { directChatService } from '../../services/directChat/direct-chat.service'
import {
  isDirectInboxLoaded,
  loadDirectInbox,
} from '../../services/directChat/direct-inbox.store'
import { useDirectInbox } from '../../hooks/useDirectInbox'
import {
  DirectChatInboxRow,
  DirectChatPerson,
} from '../../types/directChat/DirectChat'
import { avatarSrc } from '../../services/user/avatar.service'
import { showErrorMsg } from '../../services/event-bus.service'
import { ScrollHint } from '../ScrollHint/ScrollHint'
import { chatInboxNs } from './locals'
import './locals'

const PAGE_SIZE = 20

interface ChatInboxDialogProps {
  open: boolean
  onClose: () => void
}

export function ChatInboxDialog({ open, onClose }: ChatInboxDialogProps) {
  const { t } = useTranslation(chatInboxNs)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [chatPerson, setChatPerson] = useState<DirectChatPerson | null>(null)

  return (
    <>
      <SlideDialog
        open={open}
        onClose={onClose}
        type='full'
        title={t('title')}
        component={
          <ChatInboxContent
            open={open}
            onOpenSearch={() => setIsSearchOpen(true)}
            onOpenChat={setChatPerson}
          />
        }
      />

      <SlideDialog
        open={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        type='full'
        title={t('search')}
        component={
          <ChatPeopleSearch
            open={isSearchOpen}
            onPick={(person) => {
              setChatPerson(person)
              setIsSearchOpen(false)
            }}
          />
        }
      />

      <DirectChatDialog
        open={Boolean(chatPerson)}
        otherUser={chatPerson}
        onClose={() => {
          setChatPerson(null)
        }}
      />
    </>
  )
}

function matchesInboxRow(row: DirectChatInboxRow, txt: string) {
  const name = row.otherUser.details.fullname.toLowerCase()
  const email = row.otherUser.email.toLowerCase()
  const lastMessage = (row.lastMessageText || '').toLowerCase()
  return name.includes(txt) || email.includes(txt) || lastMessage.includes(txt)
}

function ChatInboxContent({
  open,
  onOpenSearch,
  onOpenChat,
}: {
  open: boolean
  onOpenSearch: () => void
  onOpenChat: (person: DirectChatPerson) => void
}) {
  const { t } = useTranslation(chatInboxNs)
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const rows = useDirectInbox()
  const [draft, setDraft] = useState('')
  const [query, setQuery] = useState('')

  const headerAction = useMemo(
    () => (
      <CustomButton
        isIcon={true}
        icon={<AddIcon />}
        variant='flat'
        className='slide-dialog-header-action'
        ariaLabel={t('openSearch')}
        onClick={onOpenSearch}
      />
    ),
    [onOpenSearch, t]
  )
  useSlideDialogHeaderAction(headerAction)

  useEffect(() => {
    if (!open) return
    setDraft('')
    setQuery('')
  }, [open])

  useEffect(() => {
    if (!draft) {
      setQuery('')
      return
    }
    const timer = window.setTimeout(() => setQuery(draft), 300)
    return () => window.clearTimeout(timer)
  }, [draft])

  useEffect(() => {
    if (!open || isDirectInboxLoaded()) return
    loadDirectInbox().catch(() => {
      showErrorMsg(t('empty'))
    })
  }, [open, t])

  const filteredRows = useMemo(() => {
    const txt = query.trim().toLowerCase()
    if (!txt) return rows
    return rows.filter((row) => matchesInboxRow(row, txt))
  }, [rows, query])

  return (
    <div className='chat-inbox-dialog'>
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
      <SlideDialogFilters>
        <CustomInput
          value={draft}
          onChange={setDraft}
          placeholder={t('searchInbox')}
          isRemoveIcon={true}
        />
      </SlideDialogFilters>
      {filteredRows.length === 0 ? (
        isDirectInboxLoaded() ? (
          <EmptyState
            type='workout'
            text={query.trim() ? t('noResults') : t('empty')}
          />
        ) : null
      ) : (
        <CustomList
          items={filteredRows}
          getKey={(row) => row.roomId}
          renderPrimaryText={(row) => row.otherUser.details.fullname}
          renderSecondaryText={(row) => row.lastMessageText}
          renderLeft={(row) => (
            <ChatUnreadBadge
              count={row.unreadCount}
              hasMessages={true}
              className={prefs.favoriteColor}
            >
              <img
                src={avatarSrc(row.otherUser.details)}
                alt={row.otherUser.details.fullname}
                className='chat-inbox-avatar'
              />
            </ChatUnreadBadge>
          )}
          onItemClick={(row) => onOpenChat(row.otherUser)}
        />
      )}
    </div>
  )
}

function ChatPeopleSearch({
  open,
  onPick,
}: {
  open: boolean
  onPick: (person: DirectChatPerson) => void
}) {
  const { t } = useTranslation(chatInboxNs)
  const [draft, setDraft] = useState('')
  const [query, setQuery] = useState('')
  const [people, setPeople] = useState<DirectChatPerson[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const peopleRef = useRef(people)
  const seqRef = useRef(0)
  peopleRef.current = people

  useEffect(() => {
    if (!draft) {
      setQuery('')
      return
    }
    const timer = window.setTimeout(() => setQuery(draft), 300)
    return () => window.clearTimeout(timer)
  }, [draft])

  useEffect(() => {
    if (!open) return
    loadPage(true)
  }, [open, query])

  async function loadPage(reset: boolean) {
    const seq = ++seqRef.current
    if (reset) {
      setIsLoading(true)
      setHasMore(false)
    } else {
      setIsLoadingMore(true)
    }
    try {
      const nextPeople = await directChatService.people(
        query,
        reset ? 0 : peopleRef.current.length,
        PAGE_SIZE
      )
      if (seq !== seqRef.current) return
      setPeople((current) => (reset ? nextPeople : [...current, ...nextPeople]))
      setHasMore(nextPeople.length === PAGE_SIZE)
    } catch {
      if (seq !== seqRef.current) return
      showErrorMsg(t('noPeople'))
    } finally {
      if (seq === seqRef.current) {
        setIsLoading(false)
        setIsLoadingMore(false)
      }
    }
  }

  return (
    <div className='chat-people-search'>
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
      <SlideDialogFilters>
        <CustomInput
          value={draft}
          onChange={setDraft}
          placeholder={t('search')}
          isRemoveIcon={true}
        />
      </SlideDialogFilters>
      {isLoading ? (
        <CustomList
          items={[]}
          isLoading={true}
          getKey={() => ''}
          renderPrimaryText={() => ''}
        />
      ) : people.length === 0 ? (
        <EmptyState
          type='workout'
          text={t('noPeople')}
        />
      ) : (
        <>
          <CustomList
            items={people}
            getKey={(person) => person._id}
            renderPrimaryText={(person) => person.details.fullname}
            renderSecondaryText={(person) => person.email}
            renderLeft={(person) => (
              <img
                src={avatarSrc(person.details)}
                alt={person.details.fullname}
                className='chat-inbox-avatar'
              />
            )}
            onItemClick={onPick}
          />
          {hasMore && (
            <BottomReachIndicator
              hasMore={hasMore}
              isLoading={isLoadingMore}
              onReachBottom={() => loadPage(false)}
            />
          )}
        </>
      )}
    </div>
  )
}
