import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { Checkbox, FormControlLabel } from '@mui/material'
import { RootState } from '../../store/store'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { SlideDialogFilters } from '../SlideDialog/SlideDialogFilters'
import { CustomInput } from '../../CustomMui/CustomInput/CustomInput'
import { CustomSelect } from '../../CustomMui/CustomSelect/CustomSelect'
import { InfoHint } from '../InfoHint/InfoHint'
import { EmptyState } from '../ItemSearch/EmptyState/EmptyState'
import { WorkoutSearchTemplate } from '../WorkoutSearchTemplate/WorkoutSearchTemplate'
import { WorkoutCard } from '../../pages/LiftMate/Workouts/WorkoutCard'
import CustomSkeleton from '../../CustomMui/CustomSkeleton/CustomSkeleton'
import { workoutService } from '../../services/workout/workout.service'
import { duplicateWorkout } from '../../store/actions/workout.action'
import { showErrorMsg, showSuccessMsg } from '../../services/event-bus.service'
import { Workout } from '../../types/workout/Workout'
import {
  DEFAULT_PAST_ROUTINES_RANGE,
  PAST_ROUTINES_RANGES,
  PAST_ROUTINES_RANGE_VALUES,
  PastRoutinesRange,
} from '../../types/workoutFilter/WorkoutFilter'
import { workoutSearchNs } from './locals'
import './locals'
import { ScrollHint } from '../ScrollHint/ScrollHint'
import { BottomReachIndicator } from '../BottomReachIndicator/BottomReachIndicator'
import LanguageIcon from '@mui/icons-material/Language'
import RemoveDoneIcon from '@mui/icons-material/RemoveDone'
import { Stack } from '@mui/system'

const SEARCH_PAGE_SIZE = 10

interface WorkoutSearchDialogProps {
  open: boolean
  onClose: () => void
  forUserId: string
  trainerId?: string
  copyToUserId: string
  isTraineeScope?: boolean
  defaultPastOnly?: boolean
  allowCopy?: boolean
  onCopied?: () => void
}

export function WorkoutSearchDialog({
  open,
  onClose,
  forUserId,
  trainerId,
  copyToUserId,
  isTraineeScope = false,
  defaultPastOnly = false,
  allowCopy = true,
  onCopied,
}: WorkoutSearchDialogProps) {
  const { t } = useTranslation(workoutSearchNs)
  const { t: tApp } = useTranslation()
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const [draft, setDraft] = useState('')
  const [query, setQuery] = useState('')
  const [isPastOnly, setIsPastOnly] = useState(defaultPastOnly)
  const [isPublic, setIsPublic] = useState(false)
  const [range, setRange] = useState<PastRoutinesRange>(
    DEFAULT_PAST_ROUTINES_RANGE,
  )
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const searchSeqRef = useRef(0)
  const workoutsRef = useRef(workouts)
  workoutsRef.current = workouts

  useEffect(() => {
    if (!open) return
    setIsPastOnly(defaultPastOnly)
    setIsPublic(false)
    setRange(DEFAULT_PAST_ROUTINES_RANGE)
    setDraft('')
    setQuery('')
    setSelectedWorkout(null)
    setIsLoading(true)
  }, [open, defaultPastOnly])

  useEffect(() => {
    if (!draft) {
      setQuery('')
      return
    }
    const timer = window.setTimeout(() => setQuery(draft), 300)
    return () => window.clearTimeout(timer)
  }, [draft])

  useEffect(() => {
    if (!open || !forUserId) return
    loadPage(true)
  }, [open, forUserId, query, isPastOnly, isPublic, range])

  async function loadPage(reset: boolean) {
    const seq = ++searchSeqRef.current
    const isLast6 = !query && range === PAST_ROUTINES_RANGES.LAST_6
    if (reset) {
      setIsLoading(true)
      setHasMore(false)
    } else {
      setIsLoadingMore(true)
    }
    try {
      const pastFilter = workoutService.getPastRoutinesFilter(forUserId, range)
      const rows = await workoutService.search({
        forUserId,
        trainerId,
        txt: query,
        isPastOnly,
        isPublic,
        from: !query ? pastFilter.from : undefined,
        to: !query ? pastFilter.to : undefined,
        limit: isLast6 ? pastFilter.limit : SEARCH_PAGE_SIZE,
        all: !query ? pastFilter.all : undefined,
        skip: isLast6 ? undefined : reset ? 0 : workoutsRef.current.length,
      })
      if (seq !== searchSeqRef.current) return
      setWorkouts((current) => (reset ? rows : [...current, ...rows]))
      setHasMore(!isLast6 && rows.length === SEARCH_PAGE_SIZE)
    } catch {
      if (seq !== searchSeqRef.current) return
      showErrorMsg(tApp('messages.error.getWorkouts'))
    } finally {
      if (seq === searchSeqRef.current) {
        setIsLoading(false)
        setIsLoadingMore(false)
      }
    }
  }

  async function onCopy(workout: Workout) {
    try {
      await duplicateWorkout(
        workout,
        copyToUserId,
        tApp('workout.copyName', { name: workout.name }),
      )
      showSuccessMsg(t('copied'))
      onCopied?.()
    } catch {
      showErrorMsg(tApp('messages.error.duplicateWorkout'))
    }
  }

  function onPublicChange(checked: boolean) {
    setIsPublic(checked)
    if (checked) {
      setIsPastOnly(false)
      setRange(PAST_ROUTINES_RANGES.ALL)
    }
  }

  return (
    <>
      <SlideDialog
        open={open}
        onClose={onClose}
        type='full'
        title={t('title')}
        component={
          <div className='workout-search-dialog'>
            <ScrollHint position='top' justify='start' variant='strong' />
            <ScrollHint position='bottom' justify='end' variant='strong' />
            <SlideDialogFilters>
              <div className='workout-search-filters'>
                <CustomInput
                  value={draft}
                  onChange={setDraft}
                  placeholder={t('search')}
                  isRemoveIcon={true}
                />

                <div className='workout-search-checks'>
                  <FormControlLabel
                    className='workout-search-check workout-search-past'
                    control={
                      <Checkbox
                        className={prefs.favoriteColor}
                        checked={isPastOnly}
                        disabled={isPublic}
                        onChange={(event) => setIsPastOnly(event.target.checked)}
                      />
                    }
                    label={
                      <Stack direction='row' alignItems='center' gap={0.8}>
                        {t('pastOnly')}
                        <RemoveDoneIcon />
                      </Stack>
                    }
                  />
                  <div className='workout-search-public'>
                    <FormControlLabel
                      className='workout-search-check'
                      control={
                        <Checkbox
                          className={prefs.favoriteColor}
                          checked={isPublic}
                          onChange={(event) =>
                            onPublicChange(event.target.checked)
                          }
                        />
                      }
                      label={
                        <Stack direction='row' alignItems='center' gap={0.8}>
                          {t('publicSearch')}
                          <LanguageIcon />
                        </Stack>
                      }
                    />
                    <InfoHint
                      title={t('publicHintTitle')}
                      description={t('publicHint')}
                    />
                  </div>
                </div>
                <CustomSelect
                  label={tApp('workout.pastRoutinesRange')}
                  values={[...PAST_ROUTINES_RANGE_VALUES]}
                  value={range}
                  onChange={(value: string) =>
                    setRange(value as PastRoutinesRange)
                  }
                  valueLabels={{
                    [PAST_ROUTINES_RANGES.LAST_6]: tApp('workout.pastRangeLast6'),
                    [PAST_ROUTINES_RANGES.LAST_3_MONTHS]: tApp(
                      'workout.pastRangeLast3Months',
                    ),
                    [PAST_ROUTINES_RANGES.LAST_6_MONTHS]: tApp(
                      'workout.pastRangeLast6Months',
                    ),
                    [PAST_ROUTINES_RANGES.LAST_YEAR]: tApp(
                      'workout.pastRangeLastYear',
                    ),
                    [PAST_ROUTINES_RANGES.ALL]: tApp('workout.pastRangeAll'),
                  }}
                  className={`${prefs.favoriteColor} workout-search-range`}
                />
              </div>
            </SlideDialogFilters>

            {isLoading ? (
              <div className='workouts-list-container workout-search-list skeleton'>
                {Array.from({ length: 6 }).map((_, index) => (
                  <CustomSkeleton
                    key={`workout-search-skeleton-${index}`}
                    height='140px'
                    width='100%'
                    variant='rounded'
                    isDarkMode={prefs.isDarkMode}
                  />
                ))}
              </div>
            ) : workouts.length === 0 ? (
              <EmptyState type='workout' text={t('noResults')} />
            ) : (
              <div className='workouts-list-container workout-search-list'>
                {workouts.map((workout) => (
                  <WorkoutCard
                    key={workout._id || workout.name}
                    workout={workout}
                    className={`workout-card ${prefs.favoriteColor}`}
                    onStartWorkout={() => undefined}
                    selectedWorkoutId={null}
                    isRenderStartButtons={false}
                    onReorderWorkouts={() => undefined}
                    workouts={workouts}
                    onDuplicateWorkout={async () => undefined}
                    isSearchLayout={true}
                    onCopy={allowCopy ? onCopy : undefined}
                    onOpen={setSelectedWorkout}
                    displayProgress={
                      workout.forUserId === forUserId && workout.isActive
                    }
                  />
                ))}
                {hasMore && (
                  <BottomReachIndicator
                    hasMore={hasMore}
                    isLoading={isLoadingMore}
                    onReachBottom={() => loadPage(false)}
                  />
                )}
              </div>
            )}
          </div>
        }
      />

      {selectedWorkout && (
        <WorkoutSearchTemplate
          open={Boolean(selectedWorkout)}
          workout={selectedWorkout}
          copyToUserId={copyToUserId}
          isTraineeScope={isTraineeScope}
          onClose={() => setSelectedWorkout(null)}
          onCopied={onCopied}
        />
      )}
    </>
  )
}
