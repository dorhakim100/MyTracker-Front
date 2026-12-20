import type { Gender } from '../bmr/bmr.service'
import type { UserDetails } from '../../types/user/User'

export const avatarIcons = [
  'male',
  'female',
  'run',
  'lift',
  'yoga',
  'bike',
  'hike',
  'swim',
  'jump',
  'salad',
  'apple',
  'water',
  'smoothie',
] as const

export type AvatarIcon = (typeof avatarIcons)[number]

export const LEGACY_DEFAULT_IMG_URL =
  'https://cdn.pixabay.com/photo/2020/07/01/12/58/icon-5359553_1280.png'

export function isAvatarIcon(value: unknown): value is AvatarIcon {
  return avatarIcons.includes(value as AvatarIcon)
}

export function isCustomImgUrl(imgUrl?: string) {
  if (!imgUrl) return false
  if (imgUrl === LEGACY_DEFAULT_IMG_URL) return false
  return true
}

export function avatarIconSrc(icon: AvatarIcon) {
  return `/avatars/${icon}.jpg`
}

export function genderAvatarSrc(gender?: Gender) {
  return gender === 'female'
    ? '/avatars/female-default.jpg'
    : '/avatars/male-default.jpg'
}

export function avatarSrc(
  details?: Partial<Pick<UserDetails, 'imgUrl' | 'avatarIcon' | 'gender'>> | null
) {
  if (isCustomImgUrl(details?.imgUrl)) return details?.imgUrl as string
  if (isAvatarIcon(details?.avatarIcon)) return avatarIconSrc(details.avatarIcon)
  return genderAvatarSrc(details?.gender)
}
