import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AvatarPicker } from '../../AvatarPicker/AvatarPicker'
import { EditIcon } from '../../EditIcon/EditIcon'
import { SlideDialog } from '../../SlideDialog/SlideDialog'
import {
  avatarSrc,
  type AvatarIcon,
} from '../../../services/user/avatar.service'
import type { Gender } from '../../../services/bmr/bmr.service'
import { userAvatarFieldNs } from './locals'
import './locals'

type UserAvatarFieldProps = {
  imgUrl?: string
  avatarIcon?: AvatarIcon
  gender?: Gender
  onChange: (next: { imgUrl: string; avatarIcon?: AvatarIcon }) => void
}

export function UserAvatarField({
  imgUrl,
  avatarIcon,
  gender,
  onChange,
}: UserAvatarFieldProps) {
  const { t } = useTranslation(userAvatarFieldNs)
  const [open, setOpen] = useState(false)
  const previewSrc = avatarSrc({ imgUrl, avatarIcon, gender })

  return (
    <div className="user-avatar-field-container" onClick={() => setOpen(true)}>
      <img
        className="user-avatar-field-preview"
        src={previewSrc}
        alt={t('photo')}
      />
      <EditIcon ariaLabel={t('photo')} onClick={() => setOpen(true)} />
      <SlideDialog
        open={open}
        onClose={() => setOpen(false)}
        title={t('photo')}
        type="full"
        component={
          <AvatarPicker
            imgUrl={imgUrl}
            avatarIcon={avatarIcon}
            gender={gender}
            onChange={onChange}
          />
        }
      />
    </div>
  )
}
