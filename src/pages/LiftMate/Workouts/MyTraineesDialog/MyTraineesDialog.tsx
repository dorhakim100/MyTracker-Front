import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { RootState } from '../../../../store/store'
import { SlideDialog } from '../../../../components/SlideDialog/SlideDialog'
import { SlideDialogFilters } from '../../../../components/SlideDialog/SlideDialogFilters'
import { CustomList } from '../../../../CustomMui/CustomList/CustomList'
import { MyTraineesFilters } from './MyTraineesFilters/MyTraineesFilters'
import { TraineeStatusChip } from './TraineeStatusChip/TraineeStatusChip'
import { CustomAlertDialog } from '../../../../CustomMui/CustomAlertDialog/CustomAlertDialog'
import { ChatUnreadBadge } from '../../../../CustomMui/ChatUnreadBadge/ChatUnreadBadge'
import { EmptyState } from '../../../../components/ItemSearch/EmptyState/EmptyState'
import { BottomReachIndicator } from '../../../../components/BottomReachIndicator/BottomReachIndicator'
import { SaveCancel } from '../../../../components/SaveCancel/SaveCancel'
import { userService } from '../../../../services/user/user.service'
import { avatarSrc } from '../../../../services/user/avatar.service'
import { showErrorMsg } from '../../../../services/event-bus.service'
import { useUnreadSummary } from '../../../../hooks/useUnreadSummary'
import { useDirectUnread } from '../../../../hooks/useDirectUnread'
import {
  APPROVED_STATUS,
  PENDING_STATUS,
  STORED_REJECTED_STATUS,
} from '../../../../assets/config/request-statuses'
import { TrainerPerson } from '../../../../types/trainerRequest/TrainerRequest'
import { TraineeSheet } from './TraineeSheet/TraineeSheet'
import { myTraineesDialogNs } from './locals'
import './locals'

interface MyTraineesDialogProps {
  open: boolean
  onClose: () => void
}

type ConfirmKind = 'end' | 'rerequest'

export function MyTraineesDialog({ open, onClose }: MyTraineesDialogProps) {
  const { t } = useTranslation(myTraineesDialogNs)
  const { t: tApp } = useTranslation()
  const user = useSelector((state: RootState) => state.userModule.user)
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const { getTraineeCount } = useUnreadSummary('trainer')
  const { getUserCount, hasUserMessages } = useDirectUnread()

  const [draft, setDraft] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [rows, setRows] = useState<TrainerPerson[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [selected, setSelected] = useState<TrainerPerson | null>(null)
  const [confirm, setConfirm] = useState<{
    kind: ConfirmKind
    person: TrainerPerson
  } | null>(null)

  const rowsRef = useRef(rows)
  const seqRef = useRef(0)
  const wasOpenRef = useRef(false)
  const addPromisesRef = useRef<Record<string, Promise<{ _id: string }>>>({})
  rowsRef.current = rows

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setDraft('')
      setQuery('')
      setStatus('all')
      setSelected(null)
      setConfirm(null)
    }
    wasOpenRef.current = open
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
    if (!open || !user?._id) return
    loadPage(true)
  }, [open, query, status, user?._id])

  async function loadPage(reset: boolean) {
    if (!user?._id) return
    const seq = ++seqRef.current
    if (reset) setIsLoading(true)
    else setIsLoadingMore(true)
    try {
      const page = await userService.listTrainerPeople({
        trainerId: user._id,
        txt: query,
        status,
        skip: reset ? 0 : rowsRef.current.length,
      })
      if (seq !== seqRef.current) return
      setRows((current) => (reset ? page.items : [...current, ...page.items]))
      setHasMore(page.hasMore)
    } catch {
      if (seq === seqRef.current) {
        showErrorMsg(tApp('messages.error.getRequests'))
      }
    } finally {
      if (seq === seqRef.current) {
        setIsLoading(false)
        setIsLoadingMore(false)
      }
    }
  }

  function updateRow(personId: string, next: Partial<TrainerPerson>) {
    setRows((current) =>
      current.map((row) => (row._id === personId ? { ...row, ...next } : row)),
    )
  }

  async function onAdd(person: TrainerPerson) {
    if (!user?._id) return
    updateRow(person._id, { requestId: person._id, status: PENDING_STATUS })
    const addPromise = userService.requestTrainee({
      trainer: user._id,
      trainee: person._id,
    })
    addPromisesRef.current[person._id] = addPromise
    try {
      const created = await addPromise
      setRows((current) =>
        current.map((row) => {
          if (row._id !== person._id) return row
          if (row.status !== PENDING_STATUS) return row
          return { ...row, requestId: created._id, status: PENDING_STATUS }
        }),
      )
    } catch {
      updateRow(person._id, {
        requestId: person.requestId,
        status: person.status,
      })
      showErrorMsg(tApp('messages.error.addTrainee'))
    } finally {
      delete addPromisesRef.current[person._id]
    }
  }

  async function onCancel(person: TrainerPerson) {
    if (!person.requestId) return
    updateRow(person._id, { requestId: undefined, status: undefined })
    let requestId = person.requestId
    try {
      const inFlight = addPromisesRef.current[person._id]
      if (inFlight) {
        try {
          const created = await inFlight
          requestId = created._id
        } catch {
          return
        }
      }
      await userService.updateTrainerRequest(requestId, 'cancel')
    } catch {
      updateRow(person._id, {
        requestId,
        status: PENDING_STATUS,
      })
      showErrorMsg(tApp('messages.error.updateRequest'))
    }
  }

  async function onConfirm() {
    if (!confirm?.person.requestId) return
    const person = confirm.person
    const requestId = confirm.person.requestId
    const action = confirm.kind === 'end' ? 'end' : 'rerequest'
    setConfirm(null)
    if (action === 'end') {
      updateRow(person._id, { requestId: undefined, status: undefined })
      setSelected(null)
    } else {
      updateRow(person._id, { status: PENDING_STATUS })
    }
    try {
      await userService.updateTrainerRequest(requestId, action)
    } catch {
      updateRow(person._id, {
        requestId,
        status: person.status,
      })
      showErrorMsg(tApp('messages.error.updateRequest'))
    }
  }

  function onBadge(person: TrainerPerson) {
    if (!person.requestId) {
      onAdd(person)
      return
    }
    if (!person.status) return
    if (person.status === PENDING_STATUS) {
      onCancel(person)
      return
    }
    if (person.status === STORED_REJECTED_STATUS) {
      setConfirm({ kind: 'rerequest', person })
      return
    }
    if (person.status === APPROVED_STATUS) {
      setConfirm({ kind: 'end', person })
    }
  }

  function statusLabel(person: TrainerPerson) {
    if (person.status === APPROVED_STATUS) return t('accepted')
    if (person.status === PENDING_STATUS) return t('pending')
    if (person.status === STORED_REJECTED_STATUS) return t('rejected')
    return ''
  }

  function statusColor(person: TrainerPerson) {
    if (person.status === APPROVED_STATUS) return 'success' as const
    if (person.status === PENDING_STATUS) return 'warning' as const
    if (person.status === STORED_REJECTED_STATUS) return 'error' as const
    return 'default' as const
  }

  function onClearFilters() {
    setDraft('')
    setQuery('')
    setStatus('all')
  }

  const emptyText = query ? t('noResults') : t('noTrainees')
  const selectedPerson = selected
    ? rows.find((row) => row._id === selected._id) || selected
    : null

  return (
    <>
      <SlideDialog
        open={open}
        onClose={onClose}
        type="full"
        title={t('title')}
        component={
          <div className="my-trainees-dialog">
            <SlideDialogFilters>
              <MyTraineesFilters
                draft={draft}
                status={status}
                onDraftChange={setDraft}
                onStatusChange={setStatus}
                onClear={onClearFilters}
              />
            </SlideDialogFilters>

            {/* {isLoading ? ( */}
            {!isLoading && rows.length === 0 && (
              <EmptyState type="workout" text={emptyText} />
            )}
            <>
              <CustomList
                items={rows}
                isLoading={isLoading}
                getKey={(person) => person._id}
                className={`my-trainees-list ${
                  prefs.isDarkMode ? "dark-mode" : ""
                }`}
                itemClassName={prefs.isDarkMode ? "dark-mode" : ""}
                renderPrimaryText={(person) => person.details.fullname}
                renderSecondaryText={(person) => person.email}
                renderLeft={(person) => (
                  <ChatUnreadBadge
                    count={getTraineeCount(person._id) + getUserCount(person._id)}
                    hasMessages={hasUserMessages(person._id)}
                    className={prefs.favoriteColor}
                  >
                    <img
                      src={avatarSrc(person.details)}
                      alt={person.details.fullname}
                      className="my-trainees-person-avatar"
                    />
                  </ChatUnreadBadge>
                )}
                renderRight={(person) => (
                  <TraineeStatusChip
                    label={person.requestId ? statusLabel(person) : t('train')}
                    color={person.requestId ? statusColor(person) : 'default'}
                    className={
                      person.requestId ? 'request-status-chip' : 'train-chip'
                    }
                  />
                )}
                onRightClick={onBadge}
                onItemClick={setSelected}
              />
              <BottomReachIndicator
                hasMore={hasMore}
                isLoading={isLoadingMore}
                onReachBottom={() => loadPage(false)}
              />
            </>
          </div>
        }
      />

      <SlideDialog
        open={Boolean(selectedPerson)}
        onClose={() => setSelected(null)}
        type="full"
        title={selectedPerson?.details.fullname || ''}
        component={
          selectedPerson ? (
            <TraineeSheet
              person={selectedPerson}
              onAction={onBadge}
            />
          ) : (
            <div className="trainee-sheet" />
          )
        }
      />

      <CustomAlertDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={
          confirm?.kind === 'rerequest'
            ? t('rerequestTitle')
            : t('removeTraineeTitle')
        }
      >
        <span>
          {confirm?.kind === 'rerequest'
            ? t('rerequestBody', { name: confirm.person.details.fullname })
            : t('removeTraineeBody', {
                name: confirm?.person.details.fullname || '',
              })}
        </span>
        <SaveCancel
          onCancel={() => setConfirm(null)}
          onSave={onConfirm}
          cancelText={t('cancel')}
          saveText={confirm?.kind === 'rerequest' ? t('send') : t('remove')}
        />
      </CustomAlertDialog>
    </>
  )
}
