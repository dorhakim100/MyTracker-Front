import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { CircularProgress } from '../../../../components/CircularProgress/CircularProgress'
import { Chevron } from '../../../../CustomMui/Chevron/Chevron'
import { RootState } from '../../../../store/store'
import { Exercise } from '../../../../types/exercise/Exercise'
import {
  WeekMode,
  WeekRecord,
  WeekSummary,
} from '../../../../types/stats/WorkoutStats'
import { statsService } from '../../../../services/stats/stats.service'
import { indexedDbService } from '../../../../services/indexeddb.service'
import { STATISTICS_WEEK_MODE_STORE_NAME } from '../../../../constants/store.constants'
import { showErrorMsg } from '../../../../services/event-bus.service'
import { CustomSelect } from '../../../../CustomMui/CustomSelect/CustomSelect'
import { CustomList } from '../../../../CustomMui/CustomList/CustomList'
import { CustomSkeleton } from '../../../../CustomMui/CustomSkeleton/CustomSkeleton'
import { SlideDialog } from '../../../../components/SlideDialog/SlideDialog'
import { ExerciseDetails } from '../../../../components/ExerciseDetails/ExerciseDetails'
import { CachedImage } from '../../../../components/CachedImage/CachedImage'
import { PrBadge } from '../../../../components/PrBadge/PrBadge'
import { exerciseImage } from '../../../../assets/config/exercise-image'
import { statisticsNs } from './locals'
import { WeekStrip } from './WeekStrip/WeekStrip'
import { MuscleDistribution } from './MuscleDistribution/MuscleDistribution'
import { EquipmentDistribution } from './EquipmentDistribution/EquipmentDistribution'
import './locals'
import {
  capitalizeFirstLetter,
  getArrayOfNumbers,
} from '../../../../services/util.service'
import { useUnitPrefs } from '../../../../hooks/useUnitPrefs'
import { displayWeight } from '../../../../services/units/units.service'
import { Typography } from '@mui/material'
import { ActivityMedal } from '../../../../components/ActivityMedal/ActivityMedal'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'

interface StatisticsProps {
  forUserId: string
}

interface ExerciseWeekRecords {
  exerciseId: string
  name: string
  image?: string
  weight: number | null
  volume: number | null
}

function formatAmount(value: number) {
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

function groupWeekRecords(records: WeekRecord[]): ExerciseWeekRecords[] {
  const grouped: ExerciseWeekRecords[] = []
  for (const record of records) {
    let exercise = grouped.find((item) => item.exerciseId === record.exerciseId)
    if (!exercise) {
      exercise = {
        exerciseId: record.exerciseId,
        name: record.name,
        image: record.image,
        weight: null,
        volume: null,
      }
      grouped.push(exercise)
    }
    exercise[record.type] = record.current
  }
  return grouped
}

async function readWeekMode(userId: string): Promise<WeekMode> {
  try {
    const saved = await indexedDbService.get<{ _id: string; mode: WeekMode }>(
      STATISTICS_WEEK_MODE_STORE_NAME,
      userId
    )
    if (saved?.mode === 'thisWeek' || saved?.mode === 'last7') return saved.mode
  } catch {
    return 'thisWeek'
  }
  return 'thisWeek'
}

async function writeWeekMode(userId: string, mode: WeekMode) {
  try {
    await indexedDbService.put(STATISTICS_WEEK_MODE_STORE_NAME, {
      _id: userId,
      mode,
    })
  } catch {
    return
  }
}

export function Statistics({ forUserId }: StatisticsProps) {
  const { t } = useTranslation(statisticsNs)
  const { t: tDistribution } = useTranslation('MuscleDistribution')
  const { weightUnit } = useUnitPrefs()
  const volumeKey = weightUnit === 'lbs' ? 'lbs' : 'kg'
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const [mode, setMode] = useState<WeekMode | null>(null)
  const [summary, setSummary] = useState<WeekSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [distributionOpen, setDistributionOpen] = useState<
    'muscle' | 'equipment' | null
  >(null)
  const [record, setRecord] = useState<ExerciseWeekRecords | null>(null)

  const pages = [
    {
      id: 'muscle-distribution' as const,
      image: '/muscles/all.webp',
      title: t('muscleDistribution'),
      hint: t('muscleDistributionHint'),
    },
    {
      id: 'equipment-distribution' as const,
      image: '/equipments/all.jpg',
      title: t('equipmentDistribution'),
      hint: t('equipmentDistributionHint'),
    },
  ]

  useEffect(() => {
    if (!forUserId) return
    let cancelled = false
    setMode(null)
    readWeekMode(forUserId).then((saved) => {
      if (!cancelled) setMode(saved)
    })
    return () => {
      cancelled = true
    }
  }, [forUserId])

  useEffect(() => {
    if (!forUserId || !mode) return
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const next = await statsService.getWeek(forUserId, mode as WeekMode)
        if (!cancelled) setSummary(next)
      } catch {
        if (!cancelled) showErrorMsg(t('loadFailed'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [forUserId, mode])

  async function onMode(next: string) {
    const weekMode = next as WeekMode
    setMode(weekMode)
    await writeWeekMode(forUserId, weekMode)
  }

  const percent = useMemo(() => {
    return summary && summary.target > 0
      ? (summary.done / summary.target) * 100
      : 0
  }, [summary])

  const records = useMemo(
    () => (summary ? groupWeekRecords(summary.records) : []),
    [summary]
  )

  const recordExercise: Exercise | null = record
    ? {
        exerciseId: record.exerciseId,
        name: record.name,
        image: record.image || '',
        muscleGroups: [],
        equipments: [],
      }
    : null

  return (
    <div className='statistics-container'>
      <div className='week-bar'>
        {loading && (
          <div className='week-strip'>
            {getArrayOfNumbers(0, 6).map((index) => (
              <CustomSkeleton
                key={index}
                height='64px'
                width='calc(100%  / 7)'
                variant='rounded'
                isDarkMode={prefs.isDarkMode}
              />
            ))}
          </div>
        )}
        {!loading && summary && (
          <WeekStrip
            days={summary.days}
            lang={prefs.lang}
            isDarkMode={prefs.isDarkMode}
          />
        )}
        <Typography
          variant='h5'
          className='bold-header week-routines-header'
        >
          {t('doneRoutines')}
        </Typography>
        {mode && (
          <CustomSelect
            label={t('period')}
            values={['thisWeek', 'last7']}
            value={mode}
            onChange={onMode}
            valueLabels={{
              thisWeek: t('thisWeek'),
              last7: t('last7'),
            }}
            width={132}
            className={prefs.favoriteColor}
          />
        )}
      </div>

      <div className='week-ring'>
        {percent === 100 && (
          <ActivityMedal
            icon={<FitnessCenterRoundedIcon />}
            yellow={prefs.favoriteColor === 'yellow'}
            className='workout-medal'
          />
        )}
        <CircularProgress
          value={percent}
          text={`${summary?.done}`}
          afterText={`${summary?.target}`}
          isLoading={loading}
        />
      </div>

      <CustomList
        className={`statistics-pages ${prefs.isDarkMode ? 'dark-mode' : ''}`}
        variant='card'
        isLoading={loading}
        skeletonCount={2}
        items={pages}
        getKey={(item) => item.id}
        renderLeft={(item) => (
          <img
            className='page-row-image'
            src={item.image}
            alt=''
          />
        )}
        renderPrimaryText={(item) => item.title}
        renderSecondaryText={(item) => item.hint}
        renderRight={() => (
          <div className='chevron-container'>
            <Chevron
              className='page-chevron'
              fontSize='small'
            />
          </div>
        )}
        onItemClick={(item) =>
          setDistributionOpen(
            item.id === 'equipment-distribution' ? 'equipment' : 'muscle'
          )
        }
      />
      {records.length > 0 && (
        <div className='week-records-container'>
          <Typography
            variant='h6'
            className='bold-header'
          >
            {t('weekRecords')}
          </Typography>

          <div className='week-records'>
            <CustomList
              items={records}
              className={`${prefs.isDarkMode ? 'dark-mode' : ''}`}
              getKey={(item) => item.exerciseId}
              renderLeft={(item) => (
                <CachedImage
                  url={item.image || exerciseImage.ERROR_IMAGE}
                  fallback={exerciseImage.ERROR_IMAGE}
                  alt={item.name}
                  className='record-image'
                />
              )}
              renderPrimaryText={(item) => capitalizeFirstLetter(item.name)}
              renderSecondaryText={(item) => (
                <span className='record-secondary'>
                  {item.weight != null && (
                    <span className='record-metric'>
                      <PrBadge type='weight' />
                      {tDistribution(volumeKey, {
                        value: formatAmount(
                          displayWeight(item.weight, weightUnit)
                        ),
                      })}
                    </span>
                  )}
                  {item.volume != null && (
                    <span className='record-metric'>
                      <PrBadge type='volume' />
                      {tDistribution(volumeKey, {
                        value: formatAmount(
                          displayWeight(item.volume, weightUnit)
                        ),
                      })}
                    </span>
                  )}
                </span>
              )}
              renderRight={() => (
                <Chevron
                  className='page-chevron'
                  fontSize='small'
                />
              )}
              onItemClick={(item) => setRecord(item)}
            />
          </div>
        </div>
      )}

      <SlideDialog
        open={distributionOpen === 'muscle'}
        onClose={() => setDistributionOpen(null)}
        title={t('muscleDistribution')}
        type='full'
        component={<MuscleDistribution forUserId={forUserId} />}
      />
      <SlideDialog
        open={distributionOpen === 'equipment'}
        onClose={() => setDistributionOpen(null)}
        title={t('equipmentDistribution')}
        type='full'
        component={<EquipmentDistribution forUserId={forUserId} />}
      />
      <SlideDialog
        open={Boolean(record)}
        onClose={() => setRecord(null)}
        title={record?.name || ''}
        type='full'
        component={
          <ExerciseDetails
            exercise={recordExercise}
            forUserId={forUserId}
          />
        }
      />
    </div>
  )
}
