import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Divider from '@mui/material/Divider'
import { CustomIOSSwitch } from '../../CustomMui/CustomIOSSwitch/CustomIOSSwitch'
import { CustomSelect } from '../../CustomMui/CustomSelect/CustomSelect'
import { CustomToggle } from '../../CustomMui/CustomToggle/CustomToggle'
import { InfoHint } from '../InfoHint/InfoHint'
import { useSlideDialogTitle } from '../SlideDialog/slide-dialog-title'
import { settingsNs } from './locals'
import './locals'
import { ColorOption } from './ColorOption/ColorOption'
import { HealthSetting } from './HealthSetting/HealthSetting'
import { RootState } from '../../store/store'
import { setPrefs } from '../../store/actions/system.actions'
import {
  addMissingExtraTargets,
  updateUserSettings,
} from '../../store/actions/user.actions'
import { showErrorMsg } from '../../services/event-bus.service'
import {
  APP_FONTS,
  type AppFont,
  type ColorMode,
} from '../../types/system/Prefs'
import type { User } from '../../types/user/User'
import {
  toDistanceUnit,
  toFoodUnit,
  toHeightUnit,
  toWeightUnit,
  type DistanceUnit,
  type FoodUnit,
  type HeightUnit,
  type WeightUnit,
} from '../../services/units/units.service'
import FontDownloadIcon from '@mui/icons-material/FontDownload'
import FormatColorFillIcon from '@mui/icons-material/FormatColorFill'
import LanguageIcon from '@mui/icons-material/Language'
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart'
import Brightness4Icon from '@mui/icons-material/Brightness4'
import { ScrollHint } from '../ScrollHint/ScrollHint'

const FONT_LABELS: Record<AppFont, string> = {
  'font-rubik': 'Rubik',
  'font-heebo': 'Heebo',
  'font-assistant': 'Assistant',
}

const COLOR_KEYS = [
  'primary',
  'blue',
  'yellow',
  'red',
  'orange',
  'green',
  'deepPurple',
  'purple',
  'pink',
] as const

export type SettingsDraft = {
  isFixedMenu: boolean
  isRpeRir: boolean
  isWorkoutsPublic: boolean
  isTrackFiber: boolean
  isTrackSugar: boolean
  weightUnit: WeightUnit
  heightUnit: HeightUnit
  foodUnit: FoodUnit
  distanceUnit: DistanceUnit
}

type SettingsFlag =
  | 'isFixedMenu'
  | 'isRpeRir'
  | 'isWorkoutsPublic'
  | 'isTrackFiber'
  | 'isTrackSugar'
type SettingsUnitKey = 'weightUnit' | 'heightUnit' | 'foodUnit' | 'distanceUnit'

export type SettingsSection = 'all' | 'system' | 'preferences'

interface SettingsProps {
  person?: User
  draft?: SettingsDraft
  onDraftChange?: (next: SettingsDraft) => void
  dense?: boolean
  section?: SettingsSection
}

export function Settings({
  person,
  draft,
  onDraftChange,
  dense,
  section = 'all',
}: SettingsProps) {
  const { t, i18n } = useTranslation(settingsNs)
  const { t: tCommon } = useTranslation()
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const [loadingFlag, setLoadingFlag] = useState<SettingsFlag | null>(null)

  const MODE_OPTIONS = [
    { value: 'light', label: t('light') },
    { value: 'dark', label: t('dark') },
    { value: 'system', label: t('system') },
  ]
  useSlideDialogTitle(t('title'))

  function onChangeMode(next: string) {
    if (next !== 'light' && next !== 'dark' && next !== 'system') return
    const colorMode = next as ColorMode
    const isDarkMode =
      colorMode === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
        : colorMode === 'dark'
    setPrefs({ ...prefs, colorMode, isDarkMode })
  }

  function onChangeLanguage(next: string) {
    const lang = next === 'he' ? 'he' : 'en'
    setPrefs({ ...prefs, lang })
    i18n.changeLanguage(lang)
  }

  function onChangeFont(next: string) {
    setPrefs({ ...prefs, font: next as AppFont })
  }

  function onChangeColor(next: string) {
    setPrefs({ ...prefs, favoriteColor: next })
  }

  async function onToggleFlag(key: SettingsFlag, current: boolean) {
    if (draft && onDraftChange) {
      onDraftChange({ ...draft, [key]: !current })
      return
    }
    if (!person?._id) return
    setLoadingFlag(key)
    try {
      await updateUserSettings(person._id, { [key]: !current })
      if (!current) await addMissingExtraTargets(person._id)
    } catch {
      showErrorMsg(tCommon('messages.error.updateUser'))
    } finally {
      setLoadingFlag(null)
    }
  }

  const fixedMenuOn = draft ? draft.isFixedMenu : !!person?.isFixedMenu
  const rpeOn = draft ? draft.isRpeRir : person?.isRpeRir !== false
  const publicOn = draft
    ? draft.isWorkoutsPublic
    : person?.isWorkoutsPublic !== false
  const fiberOn = draft ? draft.isTrackFiber : !!person?.isTrackFiber
  const sugarOn = draft ? draft.isTrackSugar : !!person?.isTrackSugar
  const weightUnit = draft
    ? toWeightUnit(draft.weightUnit)
    : toWeightUnit(person?.weightUnit)
  const heightUnit = draft
    ? toHeightUnit(draft.heightUnit)
    : toHeightUnit(person?.heightUnit)
  const foodUnit = draft
    ? toFoodUnit(draft.foodUnit)
    : toFoodUnit(person?.foodUnit)
  const distanceUnit = draft
    ? toDistanceUnit(draft.distanceUnit)
    : toDistanceUnit(person?.distanceUnit)

  async function onChangeUnit(key: SettingsUnitKey, next: string) {
    if (draft && onDraftChange) {
      onDraftChange({ ...draft, [key]: next })
      return
    }
    if (!person?._id) return
    try {
      await updateUserSettings(person._id, { [key]: next })
    } catch {
      showErrorMsg(tCommon('messages.error.updateUser'))
    }
  }

  const mode = prefs.colorMode || (prefs.isDarkMode ? 'dark' : 'light')
  const showSystem = section === 'all' || section === 'system'
  const showPreferences = section === 'all' || section === 'preferences'
  const dividerClass = `divider ${prefs.isDarkMode ? 'dark-mode' : 'light-mode'}`

  return (
    <div className={`settings-container ${dense ? 'dense' : ''}`}>
      <ScrollHint position='top' justify='start' variant='strong' />
      <ScrollHint position='bottom' justify='end' variant='strong' />
      {showPreferences && (
        <>
          <div className='health-settings-container'>
            <MonitorHeartIcon className='settings-row-icon' />
            <HealthSetting />
          </div>
          {showSystem && <Divider className={dividerClass} />}
        </>
      )}
      {showSystem && (
        <>
          <div className='settings-row settings-row-stack'>
            <div className='title-container dark-mode'>
              <Brightness4Icon className='settings-row-icon' />
              <span className='settings-row-label'>{t('mode')}</span>
            </div>
            <CustomToggle
              value={mode}
              variant='segment'
              ariaLabel={t('mode')}
              className='settings-mode-toggle'
              onChange={onChangeMode}
              options={MODE_OPTIONS}
            />
          </div>
          <Divider className={dividerClass} />
          <div className='settings-row'>
            <div className='title-container'>
              <LanguageIcon className='settings-row-icon' />
              <span className='settings-row-label'>{t('language')}</span>
            </div>
            <CustomSelect
              label={t('language')}
              values={['en', 'he']}
              className={prefs.favoriteColor}
              value={prefs.lang}
              valueLabels={{ en: t('english'), he: t('hebrew') }}
              onChange={onChangeLanguage}
            />
          </div>
          <Divider className={dividerClass} />
          <div className='settings-row'>
            <div className='title-container'>
              <FontDownloadIcon className='settings-row-icon' />
              <span className='settings-row-label'>{t('font')}</span>
            </div>
            <CustomSelect
              label={t('font')}
              values={[...APP_FONTS]}
              className={prefs.favoriteColor}
              value={prefs.font || 'font-rubik'}
              valueLabels={FONT_LABELS}
              onChange={onChangeFont}
            />
          </div>
          <Divider className={dividerClass} />
          <div className='settings-row'>
            <div className='title-container'>
              <FormatColorFillIcon className='settings-row-icon' />
              <span className='settings-row-label'>{t('favoriteColor')}</span>
            </div>
            <CustomSelect
              label={t('favoriteColor')}
              className={prefs.favoriteColor}
              values={[...COLOR_KEYS]}
              value={prefs.favoriteColor || 'primary'}
              onChange={onChangeColor}
              renderOption={(color) => <ColorOption color={color} />}
            />
          </div>
          {showPreferences && <Divider className={dividerClass} />}
        </>
      )}
      {showPreferences && (
        <>
          {!showSystem && <Divider className={dividerClass} />}
          <div className='metrics-settings-container'>
            <div className='settings-row settings-row-stack'>
              <span className='settings-row-label'>
                <InfoHint
                  title={t('weightUnitInfoTitle')}
                  description={t('weightUnitInfo')}
                  className={prefs.favoriteColor}
                />
                {t('weightUnit')}
              </span>
              <CustomToggle
                value={weightUnit}
                variant='segment'
                tone='natural'
                ariaLabel={t('weightUnit')}
                className='settings-mode-toggle'
                onChange={(next) => onChangeUnit('weightUnit', next)}
                options={[
                  { value: 'kg', label: tCommon('weight.kg') },
                  { value: 'lbs', label: tCommon('weight.lbs') },
                ]}
              />
            </div>
            {/* <Divider className={dividerClass} /> */}
            <div className='settings-row settings-row-stack'>
              <span className='settings-row-label'>
                <InfoHint
                  title={t('heightUnitInfoTitle')}
                  description={t('heightUnitInfo')}
                  className={prefs.favoriteColor}
                />
                {t('heightUnit')}
              </span>
              <CustomToggle
                value={heightUnit}
                variant='segment'
                tone='natural'
                ariaLabel={t('heightUnit')}
                className='settings-mode-toggle'
                onChange={(next) => onChangeUnit('heightUnit', next)}
                options={[
                  { value: 'cm', label: tCommon('user.cm') },
                  { value: 'ft', label: tCommon('user.ft') },
                ]}
              />
            </div>
            {/* <Divider className={dividerClass} /> */}
            <div className='settings-row settings-row-stack'>
              <span className='settings-row-label'>
                <InfoHint
                  title={t('foodUnitInfoTitle')}
                  description={t('foodUnitInfo')}
                  className={prefs.favoriteColor}
                />
                {t('foodUnit')}
              </span>
              <CustomToggle
                value={foodUnit}
                variant='segment'
                tone='natural'
                ariaLabel={t('foodUnit')}
                className='settings-mode-toggle'
                onChange={(next) => onChangeUnit('foodUnit', next)}
                options={[
                  { value: 'g', label: tCommon('macros.gram') },
                  { value: 'oz', label: tCommon('macros.oz') },
                ]}
              />
            </div>
            {/* <Divider className={dividerClass} /> */}
            <div className='settings-row settings-row-stack'>
              <span className='settings-row-label'>
                <InfoHint
                  title={t('distanceUnitInfoTitle')}
                  description={t('distanceUnitInfo')}
                  className={prefs.favoriteColor}
                />
                {t('distanceUnit')}
              </span>
              <CustomToggle
                value={distanceUnit}
                variant='segment'
                tone='natural'
                ariaLabel={t('distanceUnit')}
                className='settings-mode-toggle'
                onChange={(next) => onChangeUnit('distanceUnit', next)}
                options={[
                  { value: 'km', label: tCommon('distance.km') },
                  { value: 'mi', label: tCommon('distance.mi') },
                ]}
              />
            </div>
          </div>
          <Divider className={dividerClass} />
          <div className='settings-row'>
            <span className='settings-row-label'>
              <InfoHint
                title={t('fixedMenuInfoTitle')}
                description={t('fixedMenuInfo')}
                className={prefs.favoriteColor}
              />
              {t('fixedMenu')}
            </span>
            <CustomIOSSwitch
              color={prefs.favoriteColor}
              checked={fixedMenuOn}
              isLoading={loadingFlag === 'isFixedMenu'}
              onClick={() => onToggleFlag('isFixedMenu', fixedMenuOn)}
            />
          </div>
          <Divider className={dividerClass} />
          <div className='settings-row'>
            <span className='settings-row-label'>
              <InfoHint
                title={t('trackFiberInfoTitle')}
                description={t('trackFiberInfo')}
                className={prefs.favoriteColor}
              />
              {t('trackFiber')}
            </span>
            <CustomIOSSwitch
              color={prefs.favoriteColor}
              checked={fiberOn}
              isLoading={loadingFlag === 'isTrackFiber'}
              onClick={() => onToggleFlag('isTrackFiber', fiberOn)}
            />
          </div>
          <Divider className={dividerClass} />
          <div className='settings-row'>
            <span className='settings-row-label'>
              <InfoHint
                title={t('trackSugarInfoTitle')}
                description={t('trackSugarInfo')}
                className={prefs.favoriteColor}
              />
              {t('trackSugar')}
            </span>
            <CustomIOSSwitch
              color={prefs.favoriteColor}
              checked={sugarOn}
              isLoading={loadingFlag === 'isTrackSugar'}
              onClick={() => onToggleFlag('isTrackSugar', sugarOn)}
            />
          </div>
          <Divider className={dividerClass} />
          <div className='settings-row'>
            <span className='settings-row-label'>
              <InfoHint
                title={t('rpeInfoTitle')}
                description={t('rpeInfo')}
                className={prefs.favoriteColor}
              />
              {t('rpe')}
            </span>
            <CustomIOSSwitch
              color={prefs.favoriteColor}
              checked={rpeOn}
              isLoading={loadingFlag === 'isRpeRir'}
              onClick={() => onToggleFlag('isRpeRir', rpeOn)}
            />
          </div>
          <Divider className={dividerClass} />
          <div className='settings-row'>
            <span className='settings-row-label'>
              <InfoHint
                title={t('publicWorkoutsInfoTitle')}
                description={t('publicWorkoutsInfo')}
                className={prefs.favoriteColor}
              />
              {t('publicWorkouts')}
            </span>
            <CustomIOSSwitch
              color={prefs.favoriteColor}
              checked={publicOn}
              isLoading={loadingFlag === 'isWorkoutsPublic'}
              onClick={() => onToggleFlag('isWorkoutsPublic', publicOn)}
            />
          </div>
        </>
      )}
    </div>
  )
}
