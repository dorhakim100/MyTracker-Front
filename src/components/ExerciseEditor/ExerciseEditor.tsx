import { useState, useEffect, useCallback, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import {
  Checkbox,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'

import { RootState, store } from '../../store/store'
import { useShowRpe } from '../../hooks/useShowRpe'
import { Set } from '../../types/exercise/Exercise'
import { ExerciseInstructions } from '../../types/exercise/ExerciseInstructions'
import { instructionsService } from '../../services/instructions/instructions.service'
import { showErrorMsg, showSuccessMsg } from '../../services/event-bus.service'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import { PickerSelect } from '../Pickers/PickerSelect'
import { ClockPicker } from '../Pickers/ClockPicker'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { DeleteAction } from '../DeleteAction/DeleteAction'
import { SwipeableWrapper } from '../SwipeableWrapper/SwipeableWrapper'
import { ExpectedActual } from '../../types/expectedActual/ExpectedActual'
import {
  pickerButtonsValues,
  pickerMinMaxValues,
} from '../../assets/config/exercise-editor-pickers'

import CheckIcon from '@mui/icons-material/Check'
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked'
import { CustomSwipeAction } from '../CustomSwipeAction/CustomSwipeAction'

import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline'
import { Instructions } from '../../types/instructions/Instructions'
import {
  setCurrUpdatedExerciseSettings,
  setSelectedSessionDay,
} from '../../store/actions/workout.action'
import { useWindowDimentions } from '../../hooks/useWindowDimentions'
import { useDebouncedCallback } from '../../hooks/useDebouncedCallback'
import DeleteIcon from '@mui/icons-material/Delete'
import { capacitorService } from '../../services/capacitor.service'
import { exerciseEditorNs } from './locals'
import { SetMark } from '../SetMark/SetMark'
import { SetTypeSheet } from './SetTypeSheet/SetTypeSheet'
import { setTypeSheetNs } from './SetTypeSheet/locals'
import {
  applyFailureEffort,
  restOf,
  setTypeOf,
  withStoredType,
} from '../../services/set/set-type'
import { SetType } from '../../types/exercise/SetType'
import { formatTime } from '../../services/util.service'
import { DEFAULT_RESTING_TIME, MINUTE_IN_MS } from '../../assets/config/times'
import { RestingTimerEdit } from '../RestingTimerEdit/RestingTimerEdit'

export interface ExerciseEditorProps {
  exercise: ExerciseInstructions
  exerciseSets?: Set[]
  previousInstructions?: Instructions | null
  isExpected?: boolean
  updateExercise: (
    exercise: ExerciseInstructions,
    setIndex: number,
    showDoneSpinner?: boolean
  ) => Promise<void> | void
  addSet?: (
    exercise: ExerciseInstructions,
    setIndex: number
  ) => Promise<void> | void
  removeSet?: (
    exercise: ExerciseInstructions,
    setIndex: number
  ) => Promise<void> | void
  markSetAsDone?: (
    exercise: ExerciseInstructions,
    setIndex: number
  ) => Promise<void> | void
  isOpen?: boolean
  isInstructionsLoadingProp?: boolean
  isFirstWeek?: boolean
  isLoading?: boolean
}

interface EditSet extends Set {
  index: number
}

type PickerType = 'reps' | 'weight' | 'rpe' | 'rir' | null

interface PickerOption {
  isOpen: boolean
  type: PickerType
}

function displayMetric(value?: number, suffix?: string) {
  if (value == null) return 'N/A'
  return suffix ? `${value} ${suffix}` : `${value}`
}

function displayEffort(set: Set | undefined, key: 'expected' | 'actual') {
  if (!set) return 'N/A'
  if (set.rpe) return displayMetric(set.rpe[key])
  if (set.rir) return displayMetric(set.rir[key])
  return 'N/A'
}

function isLaterSameType(set: Set, index: number, edited: EditSet) {
  return (
    index > edited.index &&
    setTypeOf(set, 'expected') === setTypeOf(edited, 'expected')
  )
}

function withEditedLoad(set: Set, edited: Set): Set {
  return {
    ...set,
    reps: edited.reps,
    weight: edited.weight,
    rpe: edited.rpe,
    rir: edited.rir,
  }
}

export function ExerciseEditor({
  exercise,
  exerciseSets,
  previousInstructions,
  isExpected,
  updateExercise,
  addSet,
  removeSet,
  markSetAsDone,
  isOpen = true,
  isInstructionsLoadingProp = false,
  isFirstWeek = false,
  isLoading = false,
}: ExerciseEditorProps) {
  const { t } = useTranslation()
  const { t: tEditor } = useTranslation(exerciseEditorNs)
  const showRpe = useShowRpe()
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs
  )
  const isRtl = prefs.lang === 'he'
  const [pickerOptions, setPickerOptions] = useState<PickerOption>({
    isOpen: false,
    type: null,
  })

  const [editSet, setEditSet] = useState<EditSet | null>(null)
  const [currentPickerValue, setCurrentPickerValue] = useState<number>(0)
  const [justDoneIndex, setJustDoneIndex] = useState<number | null>(null)
  const [typeSetIndex, setTypeSetIndex] = useState<number | null>(null)
  const [restSetIndex, setRestSetIndex] = useState<number | null>(null)
  const [savingTypeIndex, setSavingTypeIndex] = useState<number | null>(null)
  const { t: tType } = useTranslation(setTypeSheetNs)

  const sessionDay = useSelector(
    (stateSelector: RootState) => stateSelector.workoutModule.sessionDay
  )
  const currUpdatedExerciseSettings = useSelector(
    (stateSelector: RootState) =>
      stateSelector.workoutModule.currUpdatedExerciseSettings
  )
  const { width: windowWidth } = useWindowDimentions()
  const isDashboard = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isDashboard
  )

  const stableUpdateExercise = useCallback(
    (ex: ExerciseInstructions, idx: number) => updateExercise(ex, idx),
    [updateExercise]
  )

  const delay = isExpected ? 0 : 4000

  const isInstructionsLoading =
    isLoading ||
    (isExpected && !isFirstWeek
      ? isInstructionsLoadingProp && !previousInstructions
      : false)

  const [expanded, setExpanded] = useState(isOpen)
  const showBody = isOpen || expanded
  const wasOpen = useRef(isOpen)

  useEffect(() => {
    if (isOpen) {
      wasOpen.current = true
      const frame = requestAnimationFrame(() => setExpanded(true))
      return () => cancelAnimationFrame(frame)
    }

    if (!wasOpen.current) return

    wasOpen.current = false
    const timeout = window.setTimeout(() => setExpanded(false), 300)
    return () => window.clearTimeout(timeout)
  }, [isOpen])

  // isInstructionsLoading = true
  const { debouncedFn: debouncedUpdateExercise, cancel: cancelUpdate } =
    useDebouncedCallback(stableUpdateExercise, delay)
  const onAddSet = async () => {
    cancelUpdate()
    const existingSet =
      exercise.sets[exercise.sets.length - 1] ||
      instructionsService.getEmptySet()

    const newSet = {
      ...withStoredType(existingSet),
      type: { expected: 'normal' as const, actual: 'normal' as const },
      isDone: false,
      _id: undefined,
      setIndex: exercise.sets.length,
      restingTime: restOf(existingSet, exercise.restingTime),
      isDuringWorkout: isExpected ? undefined : true,
    }

    const newSets = [...exercise.sets, newSet]
    const updatedExercise = {
      ...exercise,
      sets: newSets,
      image: exercise.image,
    }

    try {
      if (isExpected) {
        await updateExercise(updatedExercise, newSets.length - 1)
      } else if (addSet) {
        await addSet(updatedExercise, newSets.length - 1)
      }
      showSuccessMsg(t('messages.success.addSet'))
    } catch {
      showErrorMsg(t('messages.error.addSet'))
    }
  }

  const onDeleteSet = async (indexToRemove: number) => {
    cancelUpdate()
    if (indexToRemove === 0 && exercise.sets.length === 1) {
      showErrorMsg(t('messages.error.deleteSet'))
      return
    }
    const newSets = exercise.sets.filter((_, index) => index !== indexToRemove)
    const updatedExercise = { ...exercise, sets: newSets }

    try {
      if (isExpected) {
        await updateExercise(updatedExercise, indexToRemove)
      } else if (removeSet) {
        await removeSet(updatedExercise, indexToRemove)
      }
      showSuccessMsg(t('messages.success.deleteSet'))
    } catch {
      showErrorMsg(t('messages.error.deleteSet'))
    }
  }

  const onChangeSetType = async (type: SetType) => {
    if (typeSetIndex == null) return
    const index = typeSetIndex
    cancelUpdate()
    const current = exercise.sets[index]
    const next =
      type === 'failure'
        ? applyFailureEffort(current, Boolean(isExpected))
        : {
            ...current,
            type: isExpected
              ? { expected: type, actual: type }
              : { expected: setTypeOf(current, 'expected'), actual: type },
          }
    const sets = exercise.sets.map((set, i) => (i === index ? next : set))
    const updated = { ...exercise, sets }
    setTypeSetIndex(null)
    if (isExpected) {
      await updateExercise(updated, index)
      return
    }
    setSavingTypeIndex(index)
    try {
      await updateExercise(updated, index, false)
    } catch {
      showErrorMsg(t('messages.error.updateSet'))
    } finally {
      setSavingTypeIndex(null)
    }
  }

  const onSetRest = async (minutes: number) => {
    if (restSetIndex == null) return
    const index = restSetIndex
    const restingTime = minutes * MINUTE_IN_MS
    const source = exercise.sets[index]
    const sets = exercise.sets.map((set, i) => {
      const follows =
        isExpected &&
        i > index &&
        setTypeOf(set, 'expected') === setTypeOf(source, 'expected')
      if (i !== index && !follows) return set
      return { ...withStoredType(set), restingTime }
    })
    setRestSetIndex(null)
    await updateExercise({ ...exercise, sets }, index)
  }

  const onClosePicker = () => {
    setPickerOptions({
      isOpen: false,
      type: null,
    })
  }

  const onPickerChange = (value: number) => {
    if (!editSet) return

    let newSet = { ...editSet }

    if (pickerOptions.type === 'rir') {
      value = Math.floor(value)
    }

    const type = pickerOptions.type as keyof Set
    if (isExpected) {
      newSet = {
        ...newSet,
        [type]: {
          expected: value,
          actual: value,
        },
      }
    } else {
      newSet = {
        ...newSet,
        [type]: {
          expected: (newSet[type] as ExpectedActual<number>)?.expected || value,
          actual: value,
        },
      }
    }
    setEditSet(newSet)
  }

  useEffect(() => {
    const newExercise = { ...exercise }
    if (!newExercise || !editSet) return
    newExercise.sets = newExercise.sets.map((set, index) => {
      if (editSet.index === index) return editSet
      if (isExpected && isLaterSameType(set, index, editSet)) {
        return withEditedLoad(set, editSet)
      }
      return set
    })

    if (!isExpected && sessionDay?.instructions) {
      setSelectedSessionDay({
        ...sessionDay,
        instructions: {
          ...sessionDay.instructions,
          exercises: sessionDay.instructions.exercises.map((ex) =>
            ex.exerciseId === exercise.exerciseId ? newExercise : ex
          ),
        },
      })
    }

    debouncedUpdateExercise(newExercise, editSet.index)
  }, [editSet])

  useEffect(() => {
    if (!exerciseSets?.length || !exercise.exerciseId) return

    const currentSession = store.getState().workoutModule.sessionDay
    if (!currentSession?.instructions) return

    const currentExercise = currentSession.instructions.exercises.find(
      (ex) => ex.exerciseId === exercise.exerciseId
    )
    if (!currentExercise) return

    let didChange = false
    const newSets = currentExercise.sets.map((setToUpdate, index) => {
      const match = exerciseSets.find(
        (set) =>
          set.exerciseId === exercise.exerciseId && set.setNumber === index + 1
      )
      if (!match || match.isDone == null) return setToUpdate

      const isDone = Boolean(match.isDone)
      if (Boolean(setToUpdate.isDone) === isDone) return setToUpdate

      didChange = true
      return { ...setToUpdate, isDone }
    })

    if (!didChange) return

    setSelectedSessionDay({
      ...currentSession,
      instructions: {
        ...currentSession.instructions,
        exercises: currentSession.instructions.exercises.map((ex) =>
          ex.exerciseId === exercise.exerciseId ? { ...ex, sets: newSets } : ex
        ),
      },
    })
  }, [exerciseSets, exercise.exerciseId])

  const getIsAfterValue = (type: PickerType): boolean => {
    return type === 'rpe' || type === 'weight'
  }

  const previousExercise = previousInstructions?.exercises.find(
    (item) => item.exerciseId === exercise.exerciseId
  )
  const showPreviousWeek = Boolean(previousInstructions) && !isFirstWeek

  const renderDoneControl = (set: Set, index: number) => (
    <Tooltip
      title={
        set.isDone ? t('exercise.markAsNotDone') : t('exercise.markAsDone')
      }
      disableHoverListener={!isDashboard}
      disableTouchListener={!isDashboard}
      disableFocusListener={!isDashboard}
    >
      <span
        style={{ display: 'inline-flex' }}
        className='checkbox-container'
      >
        {currUpdatedExerciseSettings.exerciseId === exercise.exerciseId &&
        currUpdatedExerciseSettings.setIndex === index ? (
          <CircularProgress
            size={21.61}
            className={prefs.favoriteColor}
            sx={{ marginTop: '20px' }}
          />
        ) : (
          <Checkbox
            disabled={isExpected}
            sx={{ marginTop: '5px' }}
            icon={
              <RadioButtonUncheckedIcon
                className='not-finished'
                sx={{ color: 'white' }}
              />
            }
            checkedIcon={
              <CheckIcon
                className={`finished${
                  justDoneIndex === index ? ' just-done' : ''
                }`}
                sx={{ color: 'white' }}
              />
            }
            checked={set.isDone ? true : false}
            onChange={() => onMarkAsDone(index)}
          />
        )}
      </span>
    </Tooltip>
  )

  const renderPreviousWeek = (set: Set, index: number) => {
    const previousSets = previousExercise?.sets || []
    const previousSet = previousSets[index]
    const previousExpected = previousSets.map((item) => ({
      ...item,
      type: setTypeOf(item, 'expected'),
    }))
    const previousActual = previousSets.map((item) => ({
      ...item,
      type: setTypeOf(item, 'actual'),
    }))
    const effortLabel =
      previousExercise?.sets[0]?.rpe || exercise.sets[0]?.rpe ? 'RPE' : 'RIR'
    const kg = t('weight.kg')
    const pickerWidth =
      windowWidth > 1050 ? Math.min(Math.round(windowWidth / 14), 120) : 64

    return (
      <div
        className={`set-editor-container previous-week-review ${
          isDashboard ? 'dashboard' : ''
        }`}
      >
        <div className='set-review-layout'>
          <div className='set-rail'>
            <div className='badges-container'>
              {renderDoneControl(set, index)}
            </div>
            <CustomButton
              className='delete-set-button red'
              text={t('exercise.deleteSet')}
              onClick={() => onDeleteSet(index)}
              icon={<DeleteIcon />}
              isIcon={true}
            />
          </div>
          <div className='previous-week-table-wrap'>
            <Typography
              variant='body2'
              className='previous-week-caption'
            >
              {tEditor('previousWeek')}
            </Typography>
            <Table
              size='small'
              className='previous-week-table'
            >
              <TableHead>
                <TableRow>
                  <TableCell />
                  <TableCell />
                  <TableCell align='center'>{t('exercise.reps')}</TableCell>
                  <TableCell align='center'>{t('exercise.weight')}</TableCell>
                  <TableCell align='center'>{effortLabel}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <TableRow className='static-row'>
                  <TableCell className='row-label'>
                    {tEditor('expected')}
                  </TableCell>
                  <TableCell className='set-mark-cell'>
                    {previousSet && (
                      <SetMark
                        sets={previousExpected}
                        index={index}
                        set={previousExpected[index]}
                        className={prefs.favoriteColor}
                      />
                    )}
                  </TableCell>
                  <TableCell align='center'>
                    {displayMetric(previousSet?.reps?.expected)}
                  </TableCell>
                  <TableCell align='center'>
                    {displayMetric(previousSet?.weight?.expected, kg)}
                  </TableCell>
                  <TableCell align='center'>
                    {displayEffort(previousSet, 'expected')}
                  </TableCell>
                </TableRow>
                <TableRow className='static-row'>
                  <TableCell className='row-label'>
                    {tEditor('actual')}
                  </TableCell>
                  <TableCell className='set-mark-cell'>
                    {previousSet && (
                      <SetMark
                        sets={previousActual}
                        index={index}
                        set={previousActual[index]}
                        className={prefs.favoriteColor}
                      />
                    )}
                  </TableCell>
                  <TableCell align='center'>
                    {displayMetric(previousSet?.reps?.actual)}
                  </TableCell>
                  <TableCell align='center'>
                    {displayMetric(previousSet?.weight?.actual, kg)}
                  </TableCell>
                  <TableCell align='center'>
                    {displayEffort(previousSet, 'actual')}
                  </TableCell>
                </TableRow>
                <TableRow className='next-week-caption'>
                  <TableCell
                    className='next-week-label'
                    colSpan={5}
                  >
                    <div className='next-week-caption-row'>
                      <span>{tEditor('nextWeek')}</span>
                      <span className='next-week-rest'>
                        {tType('rest', {
                          time: formatTime(
                            restOf(
                              set,
                              exercise.restingTime || DEFAULT_RESTING_TIME
                            )
                          ),
                        })}
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
                <TableRow className='next-week-row'>
                  <TableCell colSpan={5}>
                    <div className='next-week-fields'>
                      <SetMark
                        sets={exercise.sets}
                        index={index}
                        set={set}
                        className={`${prefs.favoriteColor} ${
                          isDashboard ? 'dashboard' : ''
                        }`}
                        showSpinner={savingTypeIndex === index}
                        onClick={() => setTypeSetIndex(index)}
                      />
                      <PickerSelect
                        className={`${prefs.favoriteColor}`}
                        openClock={() => {
                          setPickerOptions({
                            type: 'reps',
                            isOpen: true,
                          })
                          setEditSet({ ...set, index })
                          setCurrentPickerValue(set.reps.actual || 0)
                        }}
                        option={{
                          label: t('exercise.reps'),
                          key: 'reps',
                          type: 'number',
                        }}
                        value={set.reps.actual}
                        minWidth={pickerWidth}
                      />
                      <PickerSelect
                        className={`weight-picker ${prefs.favoriteColor} ${
                          isRtl ? 'rtl' : ''
                        }`}
                        openClock={() => {
                          setPickerOptions({
                            type: 'weight',
                            isOpen: true,
                          })
                          setEditSet({ ...set, index })
                          setCurrentPickerValue(set.weight.actual || 0)
                        }}
                        option={{
                          label: t('exercise.weight'),
                          key: 'weight',
                          type: 'number',
                        }}
                        value={set.weight.actual}
                        minWidth={pickerWidth + 12}
                        afterString={kg}
                      />
                      {showRpe && (
                        <PickerSelect
                          className={`${prefs.favoriteColor}`}
                          openClock={() => {
                            setPickerOptions({
                              type: set.rpe ? 'rpe' : 'rir',
                              isOpen: true,
                            })
                            setEditSet({ ...set, index })
                            setCurrentPickerValue(
                              set.rpe ? set.rpe.actual : set.rir?.actual ?? 2
                            )
                          }}
                          option={{
                            label: set.rpe ? 'RPE' : 'RIR',
                            key: set.rpe ? 'rpe' : 'rir',
                            type: 'number',
                          }}
                          value={
                            set.rpe ? set.rpe.actual : set.rir?.actual ?? 2
                          }
                          minWidth={pickerWidth}
                        />
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
        {isDashboard && isExpected && (
          <CustomButton
            className='delete-set-button red'
            text={t('exercise.deleteSet')}
            onClick={() => onDeleteSet(index)}
            icon={<DeleteIcon />}
          />
        )}
      </div>
    )
  }

  const onMarkAsDone = async (index: number) => {
    const stateToSet = !exercise.sets[index].isDone
    capacitorService.vibrate(stateToSet ? 'Medium' : 'Light')
    if (stateToSet) setJustDoneIndex(index)
    else setJustDoneIndex(null)
    cancelUpdate()
    const newSets = [...exercise.sets]

    const setToSave = {
      ...newSets[index],
      isDone: stateToSet,
    }

    let newSetsToSave = [...newSets]

    // if isDone true, set all previous sets to true
    if (stateToSet) {
      newSetsToSave = newSetsToSave.map((set, i) => {
        if (i === index) return setToSave
        // if (i < index) return { ...set, isDone: stateToSet }
        return set
      })

      // if isDone false, set all next sets to false
    } else {
      newSetsToSave = newSetsToSave.map((set, i) => {
        if (i === index) return setToSave
        // if (i > index) return { ...set, isDone: stateToSet }
        return set
      })
    }

    try {
      setCurrUpdatedExerciseSettings({
        exerciseId: exercise.exerciseId,
        setIndex: index,
      })
      const updatedExercise = { ...exercise, sets: newSetsToSave }
      if (isExpected) {
        await updateExercise(updatedExercise, index)
      } else if (markSetAsDone) {
        await markSetAsDone(updatedExercise, index)
      }
    } catch {
      showErrorMsg(t('messages.error.updateSet'))
    } finally {
      setCurrUpdatedExerciseSettings({
        exerciseId: '',
        setIndex: -1,
      })
    }
  }

  return (
    <>
      <div
        className={`exercise-editor-container ${
          expanded && isOpen ? 'open' : 'closed'
        }`}
      >
        {showBody && (
          <>
            {isDashboard && !showPreviousWeek && !isInstructionsLoading && (
              <div className='dashboard-exercise-editor-container-headers'>
                <Typography
                  variant='h6'
                  className='bold-header'
                >
                  {t('exercise.sets')}
                </Typography>
                <Typography
                  variant='h6'
                  className='bold-header'
                >
                  {t('exercise.reps')}
                </Typography>
                <Typography
                  variant='h6'
                  className='bold-header'
                >
                  {t('exercise.weight')}
                </Typography>
                {showRpe && (
                  <Typography
                    variant='h6'
                    className='bold-header'
                  >
                    {exercise.sets[0]?.rpe ? 'RPE' : 'RIR'}
                  </Typography>
                )}
              </div>
            )}
            {exercise.sets &&
            exercise.sets.length > 0 &&
            !isInstructionsLoading ? (
              <SwipeableWrapper
                disableSwipe={
                  isExpected ||
                  isDashboard ||
                  currUpdatedExerciseSettings.exerciseId
                }
                items={exercise.sets.map((set, index) => ({
                  id: `${exercise.exerciseId}-set-${index}`,
                  content: (
                    <div
                      className={`set-container ${
                        isDashboard ? 'dashboard' : ''
                      }`}
                    >
                      {showPreviousWeek ? (
                        renderPreviousWeek(set, index)
                      ) : (
                        <div
                          className={`set-editor-container ${
                            isDashboard ? 'dashboard' : ''
                          }`}
                        >
                          <SetMark
                            sets={exercise.sets}
                            index={index}
                            set={set}
                            className={`${prefs.favoriteColor} ${
                              isDashboard ? 'dashboard' : ''
                            }`}
                            showSpinner={savingTypeIndex === index}
                            onClick={() => setTypeSetIndex(index)}
                          />
                          <div className='reps-container'>
                            <PickerSelect
                              className={`${prefs.favoriteColor}`}
                              openClock={() => {
                                setPickerOptions({
                                  type: 'reps',
                                  isOpen: true,
                                })
                                setEditSet({ ...set, index })
                                setCurrentPickerValue(set.reps.actual || 0)
                              }}
                              option={{
                                label: t('exercise.reps'),
                                key: 'reps',
                                type: 'number',
                              }}
                              value={set.reps.actual}
                              minWidth={
                                windowWidth > 1050 ? windowWidth / 10 : 70
                              }
                            />
                          </div>
                          <div className='weight-container'>
                            <PickerSelect
                              className={`weight-picker ${
                                prefs.favoriteColor
                              } ${isRtl ? 'rtl' : ''}`}
                              openClock={() => {
                                setPickerOptions({
                                  type: 'weight',
                                  isOpen: true,
                                })
                                setEditSet({ ...set, index })
                                setCurrentPickerValue(set.weight.actual || 0)
                              }}
                              option={{
                                label: t('exercise.weight'),
                                key: 'weight',
                                type: 'number',
                              }}
                              value={set.weight.actual}
                              minWidth={
                                windowWidth > 1050 ? windowWidth / 10 : 90
                              }
                              afterString={t('weight.kg')}
                            />
                          </div>
                          {showRpe && (
                          <div className='rpe-rir-container'>
                            <PickerSelect
                              className={`${prefs.favoriteColor}`}
                              openClock={() => {
                                setPickerOptions({
                                  type: set.rpe ? 'rpe' : 'rir',
                                  isOpen: true,
                                })
                                setEditSet({ ...set, index })
                                setCurrentPickerValue(
                                  set.rpe
                                    ? set.rpe.actual
                                    : set.rir?.actual ?? 2
                                )
                              }}
                              option={{
                                label: set.rpe ? 'RPE' : 'RIR',
                                key: set.rpe ? 'rpe' : 'rir',
                                type: 'number',
                              }}
                              value={
                                set.rpe ? set.rpe.actual : set.rir?.actual ?? 2
                              }
                              minWidth={
                                windowWidth > 1050 ? windowWidth / 10 : 70
                              }
                            />
                          </div>
                          )}
                          <div className='badges-container'>
                            {!isExpected && renderDoneControl(set, index)}
                          </div>
                          {(isDashboard && isExpected) ||
                          (!showPreviousWeek && isExpected) ? (
                            <CustomButton
                              className='delete-set-button red'
                              text={t('exercise.deleteSet')}
                              onClick={() => onDeleteSet(index)}
                              icon={<DeleteIcon />}
                              isIcon={!isDashboard}
                            />
                          ) : undefined}
                        </div>
                      )}{' '}
                      {/* <Divider
                    className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`}
                  /> */}
                    </div>
                  ),
                  renderLeftSwipeActions:
                    isExpected || set.isDuringWorkout
                      ? () => (
                          <DeleteAction
                            item={set}
                            onDeleteItem={() => onDeleteSet(index)}
                            destructive={
                              index === 0 && exercise.sets.length === 1
                                ? false
                                : true
                            }
                          />
                        )
                      : undefined,
                  renderRightSwipeActions: !isExpected
                    ? () => (
                        <CustomSwipeAction
                          item={set}
                          onAction={() => onMarkAsDone(index)}
                          destructive={false}
                          icon={
                            set.isDone ? (
                              <RemoveCircleOutlineIcon />
                            ) : (
                              <CheckCircleOutlineIcon />
                            )
                          }
                          text={
                            set.isDone
                              ? t('exercise.notDone')
                              : t('exercise.done')
                          }
                          className={set.isDone ? 'red' : 'green'}
                        />
                      )
                    : undefined,
                }))}
                listKey={`${exercise.exerciseId}-list-${exercise.sets.length}`}
                threshold={0.15}
              />
            ) : (
              <CircularProgress
                size={25}
                className={`${prefs.favoriteColor} loading-spinner`}
                sx={{ marginTop: '20px' }}
              />
            )}

            {!isInstructionsLoading && (
              <div className='controls-container'>
                <CustomButton
                  icon={<AddIcon />}
                  text={t('exercise.addSet')}
                  onClick={onAddSet}
                  fullWidth
                />
              </div>
            )}
          </>
        )}
      </div>
      <SlideDialog
        title={
          pickerOptions.type
            ? tEditor('editType', {
                type: t(`exercise.${pickerOptions.type}`),
              })
            : t('common.edit')
        }
        open={pickerOptions.isOpen}
        onClose={() => {
          onClosePicker()
        }}
        component={
          <ClockPicker
            value={currentPickerValue}
            onChange={(_, value) => onPickerChange(value)}
            sentOnCancel={() => {}}
            isAfterValue={getIsAfterValue(pickerOptions.type)}
            buttonsValues={
              pickerButtonsValues[
                pickerOptions.type as keyof typeof pickerButtonsValues
              ]
            }
            minValue={
              pickerMinMaxValues[
                pickerOptions.type as keyof typeof pickerMinMaxValues
              ].min
            }
            maxValue={
              pickerMinMaxValues[
                pickerOptions.type as keyof typeof pickerMinMaxValues
              ].max
            }
            onClose={onClosePicker}
          />
        }
      />
      <SlideDialog
        title={tType('title')}
        type='half'
        open={typeSetIndex != null}
        onClose={() => {
          setTypeSetIndex(null)
          setRestSetIndex(null)
        }}
        component={
          <SetTypeSheet
            sets={exercise.sets}
            index={typeSetIndex ?? 0}
            onSelect={(type) => {
              onChangeSetType(type).catch(() =>
                showErrorMsg(t('messages.error.updateSet'))
              )
            }}
            restLabel={
              isExpected && typeSetIndex != null
                ? tType('rest', {
                    time: formatTime(
                      restOf(
                        exercise.sets[typeSetIndex] || {},
                        exercise.restingTime || DEFAULT_RESTING_TIME
                      ) || DEFAULT_RESTING_TIME
                    ),
                  })
                : undefined
            }
            onEditRest={
              isExpected && typeSetIndex != null
                ? () => setRestSetIndex(typeSetIndex)
                : undefined
            }
          />
        }
      />
      <SlideDialog
        title={t('exercise.editRestingTime')}
        type='half'
        open={restSetIndex != null}
        onClose={() => setRestSetIndex(null)}
        component={
          <RestingTimerEdit
            restingTime={
              restSetIndex == null
                ? DEFAULT_RESTING_TIME
                : restOf(
                    exercise.sets[restSetIndex] || {},
                    exercise.restingTime || DEFAULT_RESTING_TIME
                  ) || DEFAULT_RESTING_TIME
            }
            updateRestingTime={(ms) => {
              onSetRest(ms / MINUTE_IN_MS).catch(() =>
                showErrorMsg(t('messages.error.updateSet'))
              )
            }}
            onClose={() => setRestSetIndex(null)}
          />
        }
      />
    </>
  )
}
