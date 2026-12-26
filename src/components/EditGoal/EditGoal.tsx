import { useMemo, useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { Goal } from '../../types/goal/Goal'
import CustomStepper from '../../CustomMui/CustomStepper/CustomStepper'
import { CustomInput } from '../../CustomMui/CustomInput/CustomInput'
import Lottie from 'lottie-react'
import goalAnimation from '../../../public/goal-animation.json'
import { capitalizeFirstLetter } from '../../services/util.service'
import { goalService } from '../../services/goal/goal.service'

import BalanceIcon from '@mui/icons-material/Balance'
import {
  GoalTrendDownIcon,
  GoalTrendUpIcon,
} from '../../CustomMui/CustomIcon/goal-trend-icons'

import { RootState } from '../../store/store'
import { bmrService } from '../../services/bmr/bmr.service'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'

import lossAnimation from '../../../public/loss-weight.json'
import maintainAnimation from '../../../public/maintain-weight.json'
import gainAnimation from '../../../public/gain-weight.json'
import { SlideAnimation } from '../SlideAnimation/SlideAnimation'

import { SlideDialog } from '../SlideDialog/SlideDialog'

import { MacrosDonut } from '../MacrosDonut/MacrosDonut'
import { Macros } from '../Macros/Macros'
import {
  calculateCarbCalories,
  calculateFatCalories,
  calculateProteinCalories,
  caloriesForTarget,
  suggestMacros,
} from '../../services/macros/macros.service'
import {
  getExtraMacroEntries,
  getTrackedMacros,
  suggestExtraMacros,
} from '../../services/macros/extra-macros.service'
import { ExtraMacros } from '../ExtraMacros/ExtraMacros'

import { Checkbox, Typography } from '@mui/material'

import dateAnimation from '../../../public/date-animation.json'
import stepsAnimation from '../../../public/steps-walk.json'
import { CustomDatePicker } from '../../CustomMui/CustomDatePicker/CustomDatePicker'
import { getDateFromISO } from '../../services/util.service'
import { israelLocaleStringObject } from '../../assets/config/times'

import { WeightEdit } from '../WeightCard/WeightEdit'
import { InfoHint } from '../InfoHint/InfoHint'

import { Macros as MacrosType } from '../../types/macros/Macros'
import { Settings, type SettingsDraft } from '../Settings/Settings'
import { AboutYou, isAboutYouValid } from './AboutYou/AboutYou'
import { ProfileYou, type ProfileDraft } from './ProfileYou/ProfileYou'
import {
  GoalMacrosEdit,
  type GoalMacrosField,
} from './GoalMacrosEdit/GoalMacrosEdit'
import { StepsGoalCard } from '../StepsGoalCard/StepsGoalCard'
import type { OnboardingBody } from '../../services/onboarding/onboarding-draft.service'
import { editGoalNs } from './locals'
import './locals'
import { EditIcon } from '../EditIcon/EditIcon'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
interface EditGoalProps {
  selectedGoal?: Goal | null
  saveGoal: (goal: Goal) => void
  isSaving?: boolean
  firstTime?: boolean
  showSteps?: boolean
  body?: OnboardingBody
  onBodyChange?: (body: Partial<OnboardingBody>) => void
  profile?: ProfileDraft
  onProfileChange?: (profile: Partial<ProfileDraft>) => void
  draftPrefs?: SettingsDraft
  onDraftPrefsChange?: (prefs: SettingsDraft) => void
  stepsGoal?: number
  onStepsGoalChange?: (value: number) => void
  initialStage?: string
  onProgress?: (progress: {
    stage: string
    goal: Partial<Goal>
    macrosTouched: boolean
  }) => void
}

const DEFAULT_CALORIES = 2400

const editStages = ['title', 'target', 'macros', 'dates']

export function EditGoal({
  selectedGoal,
  saveGoal,
  isSaving = false,
  firstTime = false,
  showSteps = false,
  body,
  onBodyChange,
  profile,
  onProfileChange,
  draftPrefs,
  onDraftPrefsChange,
  stepsGoal,
  onStepsGoalChange,
  initialStage,
  onProgress,
}: EditGoalProps) {
  const { t } = useTranslation()
  const { t: tGoal } = useTranslation(editGoalNs)

  const stages = firstTime
    ? [
        'profile',
        'preferences',
        'body',
        'target',
        'macros',
        ...(showSteps ? ['steps'] : []),
      ]
    : editStages

  const stagesTitles = firstTime
    ? [
        tGoal('profile'),
        tGoal('preferences'),
        tGoal('aboutYou'),
        tGoal('weightGoal'),
        tGoal('caloriesGoal'),
        ...(showSteps ? [tGoal('stepsGoal')] : []),
      ]
    : [
        t('goal.title'),
        tGoal('weightGoal'),
        tGoal('caloriesGoal'),
        t('goal.dates'),
      ]
  const stepperLabels = firstTime
    ? [
        tGoal('profile'),
        tGoal('preferences'),
        tGoal('stepperBody'),
        t('goal.weight'),
        tGoal('stepperMacros'),
        ...(showSteps ? [t('steps.steps')] : []),
      ]
    : [
        t('goal.title'),
        t('goal.weight'),
        tGoal('stepperMacros'),
        t('goal.dates'),
      ]
  const user = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.user,
  )
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs,
  )
  const { weightUnit } = useUnitPrefs()

  const [editGoal, setEditGoal] = useState<Goal | Partial<Goal>>(
    selectedGoal ||
      ({
        ...goalService.getEmptyGoal(),
        dailyCalories: bmrService.getBmrByUser(user) || DEFAULT_CALORIES,
        targetWeight: user?.lastWeight?.kg || 80,
      } as Goal),
  )

  const [activeStage, setActiveStage] = useState<string>(
    initialStage || stages[0],
  )
  const [macrosTouched, setMacrosTouched] = useState(false)
  const [macroUnit] = useState<'grams' | 'percent'>('grams')
  const [direction, setDirection] = useState(1)
  const [selectedTarget, setSelectedTarget] = useState<
    'lose' | 'maintain' | 'gain'
  >(editGoal.target || 'maintain')

  const [editGoalOpen, setEditGoalOpen] = useState(false)
  const [editModalType, setEditModalType] =
    useState<GoalMacrosField>('calories')

  const prevTarget = useRef<string>(selectedTarget)

  const goalRef = useRef<Goal | Partial<Goal>>(editGoal)

  const currentWeight = firstTime ? body?.weightKg : user?.lastWeight?.kg

  const maintainUserBmr = useMemo(() => {
    if (firstTime && body && isAboutYouValid(body)) {
      const age =
        new Date().getFullYear() - new Date(body.birthdate || 0).getFullYear()
      const bmr = bmrService.calculate({
        ageYears: age,
        gender: body.gender || 'male',
        heightCm: body.height || 0,
        weightKg: body.weightKg || 0,
      })
      return (
        bmrService.calculateTDEE(bmr, body.activity || 'sedentary') ||
        DEFAULT_CALORIES
      )
    }
    return Math.round(bmrService.getBmrByUser(user)) || DEFAULT_CALORIES
  }, [user, firstTime, body])

  // The onboarding draft has the switches before they are saved on the user.
  const trackedMacros = getTrackedMacros(firstTime ? draftPrefs : user)
  const goalWithExtras = {
    ...editGoal,
    macros: {
      ...suggestExtraMacros(
        trackedMacros,
        caloriesForTarget(maintainUserBmr, selectedTarget),
      ),
      ...editGoal.macros,
    },
  } as Goal

  const targetAnimation = useMemo(() => {
    switch (selectedTarget) {
      case 'lose':
        return lossAnimation
      case 'gain':
        return gainAnimation
      default:
        return maintainAnimation
    }
  }, [selectedTarget])

  const targetAnimationDirection = useMemo(() => {
    let direction = 0
    switch (selectedTarget) {
      case 'lose':
        direction = -1
        break
      case 'gain':
        direction = 1
        break
      case 'maintain':
        direction = prevTarget.current === 'lose' ? 1 : -1
        break
      default:
        direction = 1
    }
    prevTarget.current = selectedTarget
    return direction
  }, [selectedTarget])

  const targets = [
    {
      label: t('goal.lose'),
      icon: <GoalTrendDownIcon />,
      key: 'lose',
      onClick: () => _onTargetClick('lose'),
    },
    {
      label: t('goal.maintain'),
      icon: <BalanceIcon />,
      key: 'maintain',
      onClick: () => _onTargetClick('maintain'),
    },
    {
      label: t('goal.gain'),
      icon: <GoalTrendUpIcon />,
      key: 'gain',
      onClick: () => _onTargetClick('gain'),
    },
  ]

  useEffect(() => {
    if (!editGoal.macros) return
    const totalCalories = getTotalCalories(editGoal.macros)
    setEditGoal({
      ...editGoal,
      dailyCalories: totalCalories,
    })
  }, [editGoal.macros])

  useEffect(() => {
    if (macrosTouched) return
    const template =
      editGoal.macros?.protein === 180 && editGoal.macros?.fat === 53
    if (!firstTime && !template) return
    const macros = suggestMacros(
      caloriesForTarget(maintainUserBmr, selectedTarget),
      currentWeight || 0,
      selectedTarget,
    )
    setEditGoal((prev) => {
      if (
        prev.target === selectedTarget &&
        prev.macros?.protein === macros.protein &&
        prev.macros?.carbs === macros.carbs &&
        prev.macros?.fat === macros.fat
      ) {
        return prev
      }
      return {
        ...prev,
        target: selectedTarget,
        dailyCalories: getTotalCalories(macros),
        macros,
      }
    })
  }, [firstTime, macrosTouched, maintainUserBmr, selectedTarget, currentWeight])

  function _onTargetClick(target: 'lose' | 'maintain' | 'gain') {
    setSelectedTarget(target)
    const targetWeight =
      target === 'maintain' && currentWeight
        ? currentWeight
        : editGoal.targetWeight

    const macros = suggestMacros(
      caloriesForTarget(maintainUserBmr, target),
      currentWeight || 0,
      target,
    )
    setEditGoal((prev) => ({
      ...prev,
      target,
      targetWeight,
      dailyCalories: getTotalCalories(macros),
      macros,
    }))
  }

  function getTotalCalories(macros: Partial<MacrosType>) {
    const proteinCalories = calculateProteinCalories(macros?.protein || 0)
    const carbsCalories = calculateCarbCalories(macros.carbs || 0)
    const fatCalories = calculateFatCalories(macros.fat || 0)
    return proteinCalories + carbsCalories + fatCalories
  }

  const onStageChange = (targetStage: string, diff: number) => {
    if (!stages.includes(targetStage)) return
    setActiveStage(targetStage)
    setDirection(diff)
  }

  useEffect(() => {
    if (!stages.includes(activeStage)) setActiveStage('macros')
  }, [showSteps])

  useEffect(() => {
    if (!firstTime || !onProgress) return
    onProgress({ stage: activeStage, goal: editGoal, macrosTouched })
  }, [firstTime, activeStage, macrosTouched, onProgress])

  useEffect(() => {
    if (selectedTarget !== 'maintain' || !currentWeight) return
    setEditGoal((prev) =>
      prev.targetWeight === currentWeight
        ? prev
        : { ...prev, targetWeight: currentWeight },
    )
  }, [selectedTarget, currentWeight])

  const renderStage = () => {
    switch (activeStage) {
      case 'title':
        return _renderTitleStage()
      case 'profile':
        return _renderProfileStage()
      case 'preferences':
        return _renderPreferencesStage()
      case 'body':
        return _renderBodyStage()
      case 'target':
        return _renderTargetStage()
      case 'macros':
        return _renderMacrosStage()
      case 'steps':
        return _renderStepsStage()
      case 'dates':
        return _renderDatesStage()
    }
  }

  function _renderProfileStage() {
    return (
      <ProfileYou
        profile={profile || {}}
        gender={body?.gender || user?.details?.gender}
        onChange={(next) => onProfileChange?.(next)}
      />
    )
  }

  function _renderPreferencesStage() {
    return (
      <Settings
        person={user || undefined}
        dense
        draft={
          draftPrefs || {
            isFixedMenu: false,
            isRpeRir: false,
            isWorkoutsPublic: true,
            isTrackFiber: false,
            isTrackSugar: false,
            weightUnit: 'kg',
            heightUnit: 'cm',
            foodUnit: 'g',
            distanceUnit: 'km',
          }
        }
        onDraftChange={onDraftPrefsChange}
      />
    )
  }

  function _renderBodyStage() {
    return (
      <AboutYou body={body || {}} onChange={(next) => onBodyChange?.(next)} />
    )
  }

  function _renderStepsStage() {
    return (
      <div className='stage-container steps-stage'>
        <StepsGoalCard
          value={stepsGoal}
          onChange={(value) => onStepsGoalChange?.(value)}
        />
        <div className='animation-container'>
          <Lottie animationData={stepsAnimation} loop={true} />
        </div>
      </div>
    )
  }

  function openMacrosEdit(field: GoalMacrosField) {
    goalRef.current = goalWithExtras
    setEditModalType(field)
    setEditGoalOpen(true)
  }

  function onCaloriesOpenClick() {
    openMacrosEdit('calories')
  }

  function closePickerModal() {
    setEditGoalOpen(false)
  }

  function savePickerModal() {
    setMacrosTouched(true)
    setEditGoal({ ...goalRef.current })
    closePickerModal()
  }

  const onCloseEditGoal = () => {
    setEditGoalOpen(false)
  }

  function onMacrosOpenClick(ev?: React.MouseEvent<HTMLDivElement>) {
    ev?.preventDefault()
    ev?.stopPropagation()
    openMacrosEdit(macroUnit === 'percent' ? 'distribution' : 'macros')
  }

  function onExtraMacrosOpenClick(ev: React.MouseEvent<HTMLDivElement>) {
    ev.stopPropagation()
    openMacrosEdit('extraMacros')
  }

  const getStageTitle = (stage: string) => {
    switch (stage) {
      case 'title':
        return t('goal.goalTitle')
      case 'profile':
        return tGoal('profile')
      case 'preferences':
        return tGoal('preferences')
      case 'body':
        return tGoal('aboutYou')
      case 'steps':
        return tGoal('stepsGoal')
      case 'target':
        return tGoal('weightGoal')
      case 'macros':
        return tGoal('caloriesGoal')
      case 'dates':
        return t('goal.goalDates')
      default:
        return capitalizeFirstLetter(stage)
    }
  }

  const getIsNextDisabled = (stage: string) => {
    // if (stage === 'title') return !editGoal.title
    if (
      stage === 'title' ||
      stage === 'profile' ||
      stage === 'preferences' ||
      stage === 'steps'
    )
      return false
    if (stage === 'body') return !body || !isAboutYouValid(body)
    if (stage === 'macros') return !editGoal.macros
    return false
  }
  // Stages rendering
  function _renderTitleStage() {
    return (
      <div className='stage-container'>
        <CustomInput
          value={editGoal.title || ''}
          onChange={(value) => setEditGoal({ ...editGoal, title: value })}
          placeholder={t('goal.enterGoalTitle')}
          className={`${prefs.favoriteColor}`}
          isRemoveIcon={!!editGoal.title}
        />
        <div className='animation-container'>
          <Lottie animationData={goalAnimation} loop={false} />
        </div>
      </div>
    )
  }

  function targetInfo(key: string) {
    if (key === 'lose')
      return { title: tGoal('loseInfoTitle'), description: tGoal('loseInfo') }
    if (key === 'gain')
      return { title: tGoal('gainInfoTitle'), description: tGoal('gainInfo') }
    return {
      title: tGoal('maintainInfoTitle'),
      description: tGoal('maintainInfo'),
    }
  }

  function onResetMacros() {
    const macros = suggestMacros(
      caloriesForTarget(maintainUserBmr, selectedTarget),
      currentWeight || 0,
      selectedTarget,
    )
    setMacrosTouched(false)
    setEditGoal((prev) => ({
      ...prev,
      dailyCalories: getTotalCalories(macros),
      macros,
    }))
  }

  function _renderTargetStage() {
    return (
      <div className='stage-container target-stage'>
        <div className='targets-container'>
          {targets.map((target) => (
            <div className='target-choice' key={target.key}>
              <CustomButton
                text={target.label}
                onClick={target.onClick}
                icon={target.icon}
                className={`target-button ${
                  editGoal.target === target.key ? 'selected' : ''
                }`}
                disabled={editGoal.target === target.key}
              />
            </div>
          ))}
        </div>
        <div className='animation-container'>
          <SlideAnimation
            className='target-animation'
            motionKey={selectedTarget}
            direction={targetAnimationDirection}
            duration={0.25}
          >
            <InfoHint
              title={targetInfo(selectedTarget).title}
              description={targetInfo(selectedTarget).description}
            />
            <Lottie animationData={targetAnimation} loop={true} />
          </SlideAnimation>
        </div>

        <div className='weight-edit-container' style={{ direction: 'ltr' }}>
          <Typography variant='body2' sx={{ textAlign: 'center' }}>
            {weightUnit === 'lbs'
              ? tGoal('targetWeightLbs')
              : tGoal('targetWeight')}
          </Typography>
          <WeightEdit
            value={editGoal.targetWeight || 0}
            onChange={(value) =>
              setEditGoal({ ...editGoal, targetWeight: value })
            }
            isHideSaveButton={true}
          />
        </div>
      </div>
    )
  }

  function _renderMacrosStage() {
    return (
      <>
        <div className='stage-container macros-stage-container'>
          <div
            onClick={() => onCaloriesOpenClick()}
            className='macros-donut-container'
          >
            <div className='donut-container'>
              <MacrosDonut
                protein={editGoal.macros?.protein || 0}
                carbs={editGoal.macros?.carbs || 0}
                fats={editGoal.macros?.fat || 0}
              />
            </div>
            <Macros
              protein={editGoal.macros?.protein || 0}
              carbs={editGoal.macros?.carbs || 0}
              fats={editGoal.macros?.fat || 0}
              onRowClick={onMacrosOpenClick}
            />
            <ExtraMacros
              mode='grams'
              entries={getExtraMacroEntries(trackedMacros, [goalWithExtras])}
              onClick={onExtraMacrosOpenClick}
            />
          </div>

          <div className='macros-edit-tools'>
            {/* <CustomToggle
              value={macroUnit}
              variant='segment'
              tone='natural'
              ariaLabel={tGoal('grams')}
              options={[
                {
                  value: 'grams',
                  label: foodUnit === 'oz' ? t('macros.oz') : tGoal('grams'),
                },
                { value: 'percent', label: tGoal('percent') },
              ]}
              onChange={(value) =>
                setMacroUnit(value === 'percent' ? 'percent' : 'grams')
              }
            /> */}
            {/* <Typography variant='caption' className='macros-unit-caption'>
              {foodUnit === 'oz'
                ? tGoal('macrosUnitCaptionOz')
                : tGoal('macrosUnitCaption')}
            </Typography> */}
            <Typography variant='body2' className='suggested-basis'>
              {tGoal(
                trackedMacros.length ? 'suggestedBasisExtras' : 'suggestedBasis',
              )}
            </Typography>
            <div className='suggested-reset-row'>
              {macrosTouched && (
                <CustomButton
                  text={tGoal('reset')}
                  variant='subtle'
                  onClick={onResetMacros}
                  fullWidth={true}
                />
              )}
            </div>
          </div>
        </div>
        <SlideDialog
          open={editGoalOpen}
          onClose={onCloseEditGoal}
          type='half'
          component={
            <GoalMacrosEdit
              key={editGoalOpen ? 'open' : 'closed'}
              goal={goalWithExtras}
              goalRef={goalRef}
              trackedMacros={trackedMacros}
              field={editModalType}
              onFieldChange={setEditModalType}
              onCancel={closePickerModal}
              onSave={savePickerModal}
            />
          }
          title={t('goal.editGoal')}
        />
      </>
    )
  }

  function _renderDatesStage() {
    const newDateStart = new Date(editGoal.startDate as number)
    const newDateEnd = new Date(editGoal.endDate as number)
    const dateLocale = prefs.lang === 'he' ? 'he-IL' : 'en'

    const startDateToShow = newDateStart.toLocaleString(
      dateLocale,
      israelLocaleStringObject,
    )
    let endDateToShow
    const startDate = getDateFromISO(newDateStart.toISOString())

    let endDate

    if (editGoal.endDate !== undefined) {
      endDateToShow = newDateEnd.toLocaleString(
        dateLocale,
        israelLocaleStringObject,
      )
      endDate = getDateFromISO(newDateEnd.toISOString())
    }

    return (
      <div className='stage-container'>
        <div className='edit-header-container'>
          <div className='date-picker-container'>
            <label htmlFor='start-date' className='start-date-label'>
              {t('goal.startDate')}
            </label>

            <Typography variant='h6'>{startDateToShow}</Typography>
            <CustomDatePicker
              value={startDate}
              onChange={(date) =>
                setEditGoal({
                  ...editGoal,
                  startDate: new Date(date).getTime(),
                })
              }
              className={`${prefs.favoriteColor}`}
            />
          </div>
          <div
            className={`date-picker-container ${
              editGoal.endDate !== undefined ? '' : 'disabled'
            } ${prefs.isDarkMode ? 'dark-mode' : ''}`}
          >
            <Checkbox
              className={`${prefs.favoriteColor}`}
              checked={editGoal.endDate !== undefined}
              onChange={(event) =>
                setEditGoal({
                  ...editGoal,
                  endDate: event.target.checked
                    ? goalService.getDefault30DaysGoal()
                    : undefined,
                })
              }
              id='end-date'
            />
            <label htmlFor='end-date' className='end-date-label'>
              {t('goal.endDate')}
            </label>
            {/* <Typography variant='h6'  >
              End Date:
            </Typography> */}

            <Typography variant='h6'>{endDateToShow ?? ''}</Typography>
            {editGoal.endDate !== undefined && (
              <CustomDatePicker
                value={endDate}
                onChange={(date) =>
                  setEditGoal({
                    ...editGoal,
                    endDate: new Date(date).getTime(),
                  })
                }
                className={`${prefs.favoriteColor}`}
              />
            )}
          </div>
        </div>
        <div className='animation-container date'>
          <Lottie animationData={dateAnimation} loop={true} />
        </div>
      </div>
    )
  }
  return (
    <div className='page-container edit-goal-container fill'>
      <CustomStepper
        stages={stages}
        activeStage={activeStage}
        onStageChange={onStageChange}
        renderStage={renderStage}
        title={getStageTitle}
        direction={direction}
        getIsNextDisabled={getIsNextDisabled}
        onFinish={() => saveGoal(goalWithExtras)}
        isFinishing={isSaving}
        stagesTitles={stagesTitles}
        stepperLabels={stepperLabels}
        progress={firstTime ? 'compact' : 'steps'}
        titleEnd={
          activeStage === 'macros' ? (
            <EditIcon onClick={() => openMacrosEdit(editModalType)} />
          ) : undefined
        }
      />
    </div>
  )
}
