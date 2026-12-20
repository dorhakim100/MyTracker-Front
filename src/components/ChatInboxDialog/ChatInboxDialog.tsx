import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import AddIcon from '@mui/icons-material/Add'
import { RootState } from '../../store/store'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { useSlideDialogHeaderAction } from '../SlideDialog/slide-dialog-header-action'
import { CustomList } from '../../CustomMui/CustomList/CustomList'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import { CustomInput } from '../../CustomMui/CustomInput/CustomInput'
import { ChatUnreadBadge } from '../../CustomMui/ChatUnreadBadge/ChatUnreadBadge'
import { EmptyState } from '../ItemSearch/EmptyState/EmptyState'
import { DirectChatDialog } from '../DirectChatDialog/DirectChatDialog'
import { directChatService } from '../../services/directChat/direct-chat.service'
import {
  isDirectInboxLoaded,
  loadDirectInbox,
} from '../../services/directChat/direct-inbox.store'
import { useDirectInbox } from '../../hooks/useDirectInbox'
import { DirectChatPerson } from '../../types/directChat/DirectChat'
import { avatarSrc } from '../../services/user/avatar.service'
import { showErrorMsg } from '../../services/event-bus.service'
import { chatInboxNs } from './locals'
import './locals'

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
    if (!open || isDirectInboxLoaded()) return
    loadDirectInbox().catch(() => {
      showErrorMsg(t('empty'))
    })
  }, [open, t])

  return (
    <div className='chat-inbox-dialog'>
      {rows.length === 0 ? (
        isDirectInboxLoaded() ? (
          <EmptyState
            type='workout'
            text={t('empty')}
          />
        ) : null
      ) : (
        <CustomList
          items={rows}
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
    loadPeople()
  }, [open, query])

  async function loadPeople() {
    setIsLoading(true)
    try {
      setPeople(await directChatService.people(query))
    } catch {
      showErrorMsg(t('noPeople'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className='chat-people-search'>
      <CustomInput
        value={draft}
        onChange={setDraft}
        placeholder={t('search')}
        isRemoveIcon={true}
      />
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
      )}
    </div>
  )
}
