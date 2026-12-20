import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import { RootState } from '../../store/store'
import { User } from '../../types/user/User'

import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'

import { CustomInput } from '../../CustomMui/CustomInput/CustomInput'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import { showErrorMsg, showSuccessMsg } from '../../services/event-bus.service'
import { CustomDatePicker } from '../../CustomMui/CustomDatePicker/CustomDatePicker'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import {
  cmToFeetInches,
  feetInchesToCm,
  feetPickerValues,
  formatHeight,
  pickerNumbers,
} from '../../services/units/units.service'
import { CustomToggle } from '../../CustomMui/CustomToggle/CustomToggle'
import { PickerSelect } from '../Pickers/PickerSelect'
import { ClockPicker } from '../Pickers/ClockPicker'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { genderOptions } from '../helpers/GenderOptions'
import { ActivityLevel, Gender } from '../../services/bmr/bmr.service'
import { UserAvatarField } from './UserAvatarField/UserAvatarField'
import { ActivityPicker } from '../ActivityPicker/ActivityPicker'
import {
  isAvatarIcon,
  isCustomImgUrl,
  type AvatarIcon,
} from '../../services/user/avatar.service'
import { setIsLoading } from '../../store/actions/system.actions'
import { CustomAlertDialog } from '../../CustomMui/CustomAlertDialog/CustomAlertDialog'
import { deleteAccount } from '../../store/actions/user.actions'
import { logout } from '../../store/actions/user.actions'
import { DeleteAccountCard } from '../DeleteAccountCard/DeleteAccountCard'

interface EditUserProps {
  selectedUser?: User | null
  onSave: (user: User) => Promise<void>
}

const DEFAULT_BIRTHDATE = 946684800000
const DEFAULT_HEIGHT = 170
const HEIGHT_MIN = 100
const HEIGHT_MAX = 250
const DEFAULT_GENDER = 'male'
const DEFAULT_ACTIVITY_LEVEL = 'sedentary'

export function EditUser({ selectedUser, onSave }: EditUserProps) {
  const { t } = useTranslation()
  const { heightUnit } = useUnitPrefs()
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs
  )
  const user = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.user
  )
  const isDashboard = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isDashboard
  )

  // Local form model keeping only editable fields; merged on save
  const [fullname, setFullname] = useState<string>(
    selectedUser?.details?.fullname || user?.details?.fullname || ''
  )
  const [birthdate, setBirthdate] = useState<number>(
    selectedUser?.details?.birthdate ||
      user?.details?.birthdate ||
      DEFAULT_BIRTHDATE
  )

  const [height, setHeight] = useState<number>(
    selectedUser?.details?.height || user?.details?.height || DEFAULT_HEIGHT
  )
  const [gender, setGender] = useState<string>(
    selectedUser?.details?.gender || user?.details?.gender || DEFAULT_GENDER
  )
  const [imgUrl, setImgUrl] = useState<string>(() => {
    const current = selectedUser?.details?.imgUrl || user?.details?.imgUrl || ''
    return isCustomImgUrl(current) ? current : ''
  })
  const [avatarIcon, setAvatarIcon] = useState<AvatarIcon | undefined>(() => {
    const current =
      selectedUser?.details?.avatarIcon || user?.details?.avatarIcon
    return isAvatarIcon(current) ? current : undefined
  })
  const [activity, setActivity] = useState(
    selectedUser?.details?.activity ||
      user?.details?.activity ||
      DEFAULT_ACTIVITY_LEVEL
  )
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false)
  const [heightPickerOpen, setHeightPickerOpen] = useState(false)
  const heights = useMemo(() => pickerNumbers(HEIGHT_MIN, HEIGHT_MAX), [])

  const inputs = [
    {
      label: t('user.image'),
      type: 'image',
      key: 'imgUrl',
      className: 'field',
      value: imgUrl,
      onChange: setImgUrl,
    },
    {
      label: t('user.fullname'),
      value: fullname,
      onChange: setFullname,

      type: 'text',
      key: 'fullname',
      className: 'field',
    },
    {
      label: t('user.birthdate'),
      type: 'date',
      key: 'birthdate',
      className: 'field',
      value: birthdate,
      onChange: setIsoDate,
    },
    {
      label: t('user.height'),
      type: 'select',
      key: 'height',
      className: 'field height-field',
      value: height,
      onChange: (value: string) => setHeight(+value),
    },
    {
      label: t('user.gender'),
      type: 'toggle',
      key: 'gender',
      options: genderOptions,
      className: 'gender-field',
      value: gender,
      onChange: (value: string) => setGender(value),
    },
    {
      label: t('user.activity'),
      type: 'activity',
      key: 'activity',
      className: 'full-width',
      value: activity,
      onChange: (val: string) => setActivity(val as ActivityLevel),
    },
  ]

  const isoDate = useMemo(() => {
    return new Date(birthdate).toLocaleDateString('he')
  }, [birthdate])

  async function handleSave() {
    if (!selectedUser && !user)
      return showErrorMsg(t('messages.error.updateUser'))

    const base: User = selectedUser || (user as User)

    const merged: User = {
      ...base,
      details: {
        ...base.details,
        fullname,
        birthdate,
        height,
        gender: gender as Gender,
        imgUrl,
        avatarIcon: avatarIcon || '',
        activity,
      },
    }

    try {
      await onSave(merged)
    } catch {
      showErrorMsg(t('messages.error.updateUser'))
    }
  }

  function setIsoDate(isoDate: string) {
    setBirthdate(new Date(isoDate).getTime())
  }

  const setDeleteModalClose = () => {
    setIsDeleteModalOpen(false)
  }

  const openDeleteModal = () => {
    setIsDeleteModalOpen(true)
  }

  const onDeleteAccount = async () => {
    if (!user) return
    try {
      setIsLoading(true)
      await deleteAccount(user)
      setIsDeleteModalOpen(false)

      await logout()
      showSuccessMsg(t('messages.success.deleteAccount'))
    } catch {
      showErrorMsg(t('messages.error.deleteAccount'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <div className={`edit-user-container ${isDashboard ? 'dashboard' : ''}`}>
        <div className='form-grid'>
          {inputs.map((input) => {
            if (input.type === 'image')
              return (
                <div
                  key={`${input.key}-edit-user`}
                  className='avatar-field-container'
                >
                  <UserAvatarField
                    imgUrl={imgUrl}
                    avatarIcon={avatarIcon}
                    gender={gender as Gender}
                    onChange={(next) => {
                      setImgUrl(next.imgUrl)
                      setAvatarIcon(next.avatarIcon)
                    }}
                  />
                  <Divider
                    className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`}
                  />
                </div>
              )
            if (input.type === 'text')
              return (
                <CustomInput
                  key={`${input.key}-edit-user`}
                  value={input.value + ''}
                  onChange={input.onChange as (value: string) => void}
                  placeholder={input.label}
                  className={`${input.className} ${prefs.favoriteColor}`}
                />
              )
            if (input.type === 'select')
              return (
                <PickerSelect
                  key={`${input.key}-edit-user`}
                  className={`${input.className} ${prefs.favoriteColor}`}
                  openClock={() => setHeightPickerOpen(true)}
                  option={{ label: input.label, key: 'height' }}
                  value={
                    heightUnit === 'ft'
                      ? formatHeight(height, heightUnit)
                      : height
                  }
                  afterString={heightUnit === 'ft' ? undefined : t('user.cm')}
                  minWidth={140}
                />
              )
            if (input.type === 'date')
              return (
                <div
                  className='date-container'
                  key={`${input.key}-edit-user`}
                >
                  <Typography variant='body1'>
                    {input.label}: {isoDate}
                  </Typography>

                  <CustomDatePicker
                    value={isoDate}
                    onChange={setIsoDate}
                    className={`field ${prefs.favoriteColor}`}
                  />
                </div>
              )
            if (input.type === 'activity')
              return (
                <ActivityPicker
                  key={`${input.key}-edit-user`}
                  value={activity as ActivityLevel}
                  onChange={setActivity}
                />
              )
            if (input.type === 'toggle' && input.options)
              return (
                <div
                  key={`${input.key}-edit-user`}
                  className={`${input.className}-container`}
                >
                  <CustomToggle
                    options={input.options}
                    value={input.value as string}
                    onChange={input.onChange}
                  />
                </div>
              )
          })}
        </div>

        <div className='buttons-container'>
          <div className='save-button-container'>
            <CustomButton
              text={t('common.save')}
              onClick={handleSave}
              fullWidth
            />
          </div>
          <Divider
            className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`}
          />

          <CustomButton
            fullWidth
            onClick={openDeleteModal}
            className={`delete-account-button ${prefs.favoriteColor}`}
            text={t('user.deleteAccount')}
          />
        </div>
      </div>
      <SlideDialog
        open={heightPickerOpen}
        onClose={() => setHeightPickerOpen(false)}
        title={`${t('user.height')} (${
          heightUnit === 'ft' ? t('user.ft') : t('user.cm')
        })`}
        component={
          heightUnit === 'ft' ? (
            <ClockPicker
              columns={[
                {
                  name: 'feet',
                  values: feetPickerValues(HEIGHT_MIN, HEIGHT_MAX),
                  format: (value) => `${value}'`,
                },
                {
                  name: 'inches',
                  values: pickerNumbers(0, 11),
                  format: (value) => `${value}"`,
                },
              ]}
              columnValues={cmToFeetInches(height)}
              onSaveValues={(values) =>
                setHeight(feetInchesToCm(values.feet, values.inches))
              }
              onClose={() => setHeightPickerOpen(false)}
              isButtonsVisible={false}
            />
          ) : (
            <ClockPicker
              value={height}
              onChange={(_, next) => setHeight(Math.round(next))}
              onClose={() => setHeightPickerOpen(false)}
              isAfterValue={false}
              isButtonsVisible={false}
              valuesToDisplay={heights}
              minValue={HEIGHT_MIN}
              maxValue={HEIGHT_MAX}
            />
          )
        }
      />
      <CustomAlertDialog
        open={isDeleteModalOpen}
        onClose={setDeleteModalClose}
        title={t('user.deleteAccount')}
      >
        <DeleteAccountCard
          onDeleteAccount={onDeleteAccount}
          setDeleteModalClose={setDeleteModalClose}
        />
      </CustomAlertDialog>
    </>
  )
}
