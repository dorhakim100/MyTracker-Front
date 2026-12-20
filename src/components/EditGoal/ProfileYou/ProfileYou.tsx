import { useTranslation } from 'react-i18next'
import { CustomInput } from '../../../CustomMui/CustomInput/CustomInput'
import { AvatarPicker } from '../../AvatarPicker/AvatarPicker'
import type { Gender } from '../../../services/bmr/bmr.service'
import type { AvatarIcon } from '../../../services/user/avatar.service'
import { profileYouNs } from './locals'
import './locals'

export type ProfileDraft = {
  fullname?: string
  imgUrl?: string
  avatarIcon?: AvatarIcon
}

type ProfileYouProps = {
  profile: ProfileDraft
  gender?: Gender
  onChange: (profile: Partial<ProfileDraft>) => void
}

export function ProfileYou({ profile, gender, onChange }: ProfileYouProps) {
  const { t } = useTranslation(profileYouNs)

  return (
    <div className='profile-you-container'>
      <CustomInput
        value={profile.fullname || ''}
        onChange={(fullname) => onChange({ fullname })}
        placeholder={t('namePlaceholder')}
        isRemoveIcon={!!profile.fullname}
      />
      <AvatarPicker
        imgUrl={profile.imgUrl}
        avatarIcon={profile.avatarIcon}
        gender={gender}
        onChange={({ imgUrl, avatarIcon }) => onChange({ imgUrl, avatarIcon })}
      />
    </div>
  )
}
