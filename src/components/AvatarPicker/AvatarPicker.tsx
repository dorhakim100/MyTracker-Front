import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import CircularProgress from '@mui/material/CircularProgress'
import type { Gender } from '../../services/bmr/bmr.service'
import {
  avatarIconSrc,
  avatarIcons,
  avatarSrc,
  genderAvatarSrc,
  isAvatarIcon,
  isCustomImgUrl,
  type AvatarIcon,
} from '../../services/user/avatar.service'
import { uploadService } from '../../services/upload.service'
import { showErrorMsg } from '../../services/event-bus.service'
import { avatarPickerNs } from './locals'
import './locals'

type AvatarPickerProps = {
  imgUrl?: string
  avatarIcon?: string
  gender?: Gender
  onChange: (next: { imgUrl: string; avatarIcon?: AvatarIcon }) => void
}

export function AvatarPicker({
  imgUrl,
  avatarIcon,
  gender,
  onChange,
}: AvatarPickerProps) {
  const { t } = useTranslation(avatarPickerNs)
  const { t: tCommon } = useTranslation()
  const [isUploading, setIsUploading] = useState(false)
  const previewSrc = avatarSrc({ imgUrl, avatarIcon, gender })
  const selectedIcon = isAvatarIcon(avatarIcon) ? avatarIcon : undefined
  const hasCustomImg = isCustomImgUrl(imgUrl)
  const isNoneSelected = !hasCustomImg && !selectedIcon

  async function onPickImg(ev: React.ChangeEvent<HTMLInputElement>) {
    try {
      if (!ev.target.files || !ev.target.files.length) return
      setIsUploading(true)
      const res = await uploadService.uploadImg(ev)
      if (res?.secure_url) {
        onChange({ imgUrl: res.secure_url, avatarIcon: selectedIcon })
      }
    } catch {
      showErrorMsg(tCommon('messages.error.uploadImg'))
    } finally {
      setIsUploading(false)
    }
  }

  function onSelectNone() {
    onChange({ imgUrl: '', avatarIcon: undefined })
  }

  function onSelectIcon(icon: AvatarIcon) {
    onChange({ imgUrl: '', avatarIcon: icon })
  }

  return (
    <div className="avatar-picker-container">
      <img
        className="avatar-picker-preview"
        src={previewSrc}
        alt={t('photo')}
      />{' '}
      <label className={`avatar-picker-upload ${isUploading ? 'loading' : ''}`}>
        <input
          type="file"
          accept="image/*"
          disabled={isUploading}
          onChange={onPickImg}
        />
        {isUploading && (
          <CircularProgress
            size={16}
            color="inherit"
            aria-label={t('uploading')}
          />
        )}
        {isUploading ? t('uploading') : t('upload')}
      </label>
      <span>{t('suggestedAvatars')}</span>
      <div
        className="avatar-picker-grid"
        role="listbox"
        aria-label={t('photo')}
      >
        <button
          type="button"
          role="option"
          aria-selected={isNoneSelected}
          aria-label={t('none')}
          className={`avatar-picker-choice none ${isNoneSelected ? 'selected' : ''}`}
          onClick={onSelectNone}
        >
          <img src={genderAvatarSrc(gender)} alt="" />
        </button>
        {avatarIcons.map((icon) => {
          const selected = !hasCustomImg && selectedIcon === icon
          return (
            <button
              key={icon}
              type="button"
              role="option"
              aria-selected={selected}
              aria-label={t(icon)}
              className={`avatar-picker-choice ${selected ? 'selected' : ''}`}
              onClick={() => onSelectIcon(icon)}
            >
              <img src={avatarIconSrc(icon)} alt="" />
            </button>
          )
        })}
      </div>
    </div>
  )
}
