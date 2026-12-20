import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CustomTabPanel } from '../../../CustomMui/CustomTabs/CustomTabs'
import {
  pickerButtonsValues,
  pickerMinMaxValues,
} from '../../../assets/config/exercise-editor-pickers'
import { DEFAULT_RESTING_TIME } from '../../../assets/config/times'
import { ClockPicker } from '../../Pickers/ClockPicker'
import type { ClockPickerValues } from '../../Pickers/ClockPicker'
import { RestingTimerEdit } from '../../RestingTimerEdit/RestingTimerEdit'
import { SlideDialog } from '../../SlideDialog/SlideDialog'
import { useSlideDialogTabs } from '../../SlideDialog/slide-dialog-tabs'
import { formatTime } from '../../../services/util.service'
import { restOf } from '../../../services/set/set-type'
import { Set } from '../../../types/exercise/Exercise'
import { SetType } from '../../../types/exercise/SetType'
import { SetTypeSheet } from '../SetTypeSheet/SetTypeSheet'
import { setTypeSheetNs } from '../SetTypeSheet/locals'
import { setEditNs } from './locals'
import { useUnitPrefs } from '../../../hooks/useUnitPrefs'
import {
  displayWeight,
  storeWeight,
  weightPickerRange,
} from '../../../services/units/units.service'

export type SetEditTab = 'type' | 'reps' | 'weight' | 'effort'
export type SetEditMetric = 'reps' | 'weight' | 'rpe' | 'rir'

interface SetEditProps {
  open: boolean
  initialTab: SetEditTab
  set: Set & { index: number }
  sets: Set[]
  showEffort: boolean
  exerciseRest: number
  onPreviewValue: (metric: SetEditMetric, value: number) => void
  onValueChange: (metric: SetEditMetric, value: number) => void
  onDismiss: () => void
  onCancel: () => void
  onSelectType: (type: SetType) => void
  onRestChange: (restingTime: number) => void
  onCommit: () => void
}

function isSetEditTab(value: string): value is SetEditTab {
  return (
    value === 'type' ||
    value === 'reps' ||
    value === 'weight' ||
    value === 'effort'
  )
}

function effortMetric(set: Set): 'rpe' | 'rir' {
  return set.rpe ? 'rpe' : 'rir'
}

function tabMetric(tab: SetEditTab, set: Set): SetEditMetric {
  if (tab === 'weight') return 'weight'
  if (tab === 'effort') return effortMetric(set)
  return 'reps'
}

function metricValue(set: Set, metric: SetEditMetric) {
  if (metric === 'rpe') return set.rpe?.actual || 0
  if (metric === 'rir') return set.rir?.actual ?? 2
  if (metric === 'weight') return set.weight?.actual || 0
  return set.reps?.actual || 0
}

function combinedPickerValue(values: ClockPickerValues) {
  return (values.numberOfServings || 0) + (values.afterValue || 0)
}

export function SetEdit({
  open,
  initialTab,
  set,
  sets,
  showEffort,
  exerciseRest,
  onPreviewValue,
  onValueChange,
  onDismiss,
  onCancel,
  onSelectType,
  onRestChange,
  onCommit,
}: SetEditProps) {
  const { t } = useTranslation()
  const { t: tEdit } = useTranslation(setEditNs)
  const { weightUnit } = useUnitPrefs()
  const { t: tType } = useTranslation(setTypeSheetNs)
  const [tab, setTab] = useState<SetEditTab>(initialTab)
  const [restOpen, setRestOpen] = useState(false)
  const tabRef = useRef(tab)
  const onCommitRef = useRef(onCommit)
  tabRef.current = tab
  onCommitRef.current = onCommit

  useEffect(() => {
    if (!open) {
      setRestOpen(false)
      return
    }
    setTab(initialTab)
  }, [open, initialTab])

  const onTabChange = useCallback((next: string) => {
    if (!isSetEditTab(next) || next === tabRef.current) return
    onCommitRef.current()
    setTab(next)
  }, [])

  const tabOptions = useMemo(() => {
    const options: { value: SetEditTab; label: string }[] = [
      { value: 'type', label: tEdit('typeAndRest') },
      { value: 'reps', label: t('exercise.reps') },
      { value: 'weight', label: t('exercise.weight') },
    ]
    if (showEffort) {
      options.push({
        value: 'effort',
        label: set.rpe ? t('exercise.rpe') : t('exercise.rir'),
      })
    }
    return options
  }, [set.rpe, showEffort, t, tEdit])

  const dialogTabs = useMemo(
    () => ({
      options: tabOptions,
      variant: 'fullWidth' as const,
      size: 'slim' as const,
      className: 'set-edit-tabs',
      value: tab,
      onChange: onTabChange,
    }),
    [onTabChange, tab, tabOptions]
  )

  useSlideDialogTabs(dialogTabs)

  const shownSets = sets.map((item, index) =>
    index === set.index ? set : item
  )
  const restingTime = restOf(set, exerciseRest) || DEFAULT_RESTING_TIME
  const metric = tabMetric(tab, set)

  return (
    <div className='set-edit-container'>
      <CustomTabPanel
        value={tab}
        options={tabOptions}
        className='slide-dialog-tab-panel'
      >
        {tab === 'type' && (
          <SetTypeSheet
            sets={shownSets}
            index={set.index}
            onSelect={onSelectType}
            restLabel={tType('rest', { time: formatTime(restingTime) })}
            onEditRest={() => setRestOpen(true)}
          />
        )}
        {tab !== 'type' && (
          <ValuePicker
            key={`${set.index}-${metric}`}
            metric={metric}
            value={
              metric === 'weight'
                ? displayWeight(metricValue(set, metric), weightUnit)
                : metricValue(set, metric)
            }
            weightUnit={weightUnit}
            onPreview={(value) =>
              onPreviewValue(
                metric,
                metric === 'weight' ? storeWeight(value, weightUnit) : value
              )
            }
            onChange={(value) =>
              onValueChange(
                metric,
                metric === 'weight' ? storeWeight(value, weightUnit) : value
              )
            }
            onDismiss={onDismiss}
            onCancel={onCancel}
          />
        )}
      </CustomTabPanel>
      <SlideDialog
        title={t('exercise.editRestingTime')}
        type='half'
        open={restOpen}
        onClose={() => setRestOpen(false)}
        component={
          <RestingTimerEdit
            restingTime={restingTime}
            updateRestingTime={onRestChange}
            onClose={() => setRestOpen(false)}
          />
        }
      />
    </div>
  )
}

function ValuePicker({
  metric,
  value,
  weightUnit,
  onPreview,
  onChange,
  onDismiss,
  onCancel,
}: {
  metric: SetEditMetric
  value: number
  weightUnit: 'kg' | 'lbs'
  onPreview: (value: number) => void
  onChange: (value: number) => void
  onDismiss: () => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const weightRange = weightPickerRange(
    pickerMinMaxValues.weight.min,
    pickerMinMaxValues.weight.max,
    weightUnit
  )
  const first = useRef(true)
  const skip = useRef(false)

  function onValuesChange(values: ClockPickerValues) {
    if (first.current) {
      first.current = false
      return
    }
    if (skip.current) {
      skip.current = false
      return
    }
    onPreview(combinedPickerValue(values))
  }

  return (
    <ClockPicker
      value={value}
      header={
        metric === 'weight'
          ? `${t('exercise.weight')} (${t(
              weightUnit === 'lbs' ? 'weight.lbs' : 'weight.kg'
            )})`
          : undefined
      }
      onChange={(_, next) => {
        onChange(next)
        onDismiss()
      }}
      sentOnCancel={() => {
        skip.current = true
        onCancel()
      }}
      onClose={() => {}}
      onValuesChange={onValuesChange}
      isAfterValue={metric === 'rpe' || metric === 'weight'}
      buttonsValues={pickerButtonsValues[metric]}
      minValue={
        metric === 'weight' ? weightRange.min : pickerMinMaxValues[metric].min
      }
      maxValue={
        metric === 'weight' ? weightRange.max : pickerMinMaxValues[metric].max
      }
    />
  )
}
