import { useId, type ComponentType } from 'react'
import type { SvgIconProps } from '@mui/material/SvgIcon'
import SvgIcon from '@mui/material/SvgIcon'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import RestaurantMenuRoundedIcon from '@mui/icons-material/RestaurantMenuRounded'
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded'
import CalculateRoundedIcon from '@mui/icons-material/CalculateRounded'
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded'
import PersonAddRoundedIcon from '@mui/icons-material/PersonAddRounded'
import AutoStoriesRoundedIcon from '@mui/icons-material/AutoStoriesRounded'
import MonitorHeartRoundedIcon from '@mui/icons-material/MonitorHeartRounded'
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded'
import WbTwilightIcon from '@mui/icons-material/WbTwilight'
import LightModeIcon from '@mui/icons-material/LightMode'
import BedtimeIcon from '@mui/icons-material/Bedtime'
import IcecreamIcon from '@mui/icons-material/Icecream'
import { stepsMedalPath } from '../../assets/health/medal-paths'

export type GlyphSize = 'xs' | 's' | 'm' | 'l' | 'xl'

const glyphSizeRem: Record<GlyphSize, string> = {
  xs: '0.8rem',
  s: '1.1rem',
  m: '1.5rem',
  l: '1.75rem',
  xl: '2rem',
}

export type GlyphProps = SvgIconProps & { size?: GlyphSize }

function GlyphIcon({ size, sx, ...props }: GlyphProps) {
  const rem = size ? glyphSizeRem[size] : undefined

  return (
    <SvgIcon
      viewBox='0 0 24 24'
      {...props}
      sx={[
        rem ? { fontSize: rem, width: rem, height: rem } : null,
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  )
}

export type CustomIconName =
  | 'breakfast'
  | 'lunch'
  | 'dinner'
  | 'snacks'
  | 'workout'
  | 'meals'
  | 'goals'
  | 'favorites'
  | 'bmr'
  | 'health'
  | 'preferences'
  | 'trainees'
  | 'instructions'
  | 'macros'
  | 'scale'
  | 'steps'
  | 'burnedCalories'
  | 'distance'
  | 'floors'
  | 'calories'
  | 'distribution'

function GoalsGlyph(props: GlyphProps) {
  return (
    <GlyphIcon {...props}>
      <circle
        cx='12'
        cy='12'
        r='8.75'
        fill='none'
        stroke='currentColor'
        strokeWidth='1.7'
      />
      <circle
        cx='12'
        cy='12'
        r='5.2'
        fill='none'
        stroke='currentColor'
        strokeWidth='1.7'
      />
      <circle cx='12' cy='12' r='1.85' fill='currentColor' />
    </GlyphIcon>
  )
}

export function CaloriesGlyph({ size, sx, ...props }: GlyphProps) {
  const rem = size ? glyphSizeRem[size] : undefined
  const gradientId = `calories-fire-${useId().replace(/:/g, '')}`

  return (
    <SvgIcon
      viewBox='-33 0 255 255'
      {...props}
      sx={[
        rem ? { fontSize: rem, width: rem, height: rem } : null,
        { fill: 'none' },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <defs>
        <linearGradient
          id={gradientId}
          gradientUnits='userSpaceOnUse'
          x1='94.141'
          y1='255'
          x2='94.141'
          y2='0.188'
        >
          <stop offset='0' stopColor='#ff4c0d' />
          <stop offset='1' stopColor='#fc9502' />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${gradientId})`}
        fillRule='evenodd'
        d='M187.899,164.809 C185.803,214.868 144.574,254.812 94.000,254.812 C42.085,254.812 -0.000,211.312 -0.000,160.812 C-0.000,154.062 -0.121,140.572 10.000,117.812 C16.057,104.191 19.856,95.634 22.000,87.812 C23.178,83.513 25.469,76.683 32.000,87.812 C35.851,94.374 36.000,103.812 36.000,103.812 C36.000,103.812 50.328,92.817 60.000,71.812 C74.179,41.019 62.866,22.612 59.000,9.812 C57.662,5.384 56.822,-2.574 66.000,0.812 C75.352,4.263 100.076,21.570 113.000,39.812 C131.445,65.847 138.000,90.812 138.000,90.812 C138.000,90.812 143.906,83.482 146.000,75.812 C148.365,67.151 148.400,58.573 155.999,67.813 C163.226,76.600 173.959,93.113 180.000,108.812 C190.969,137.321 187.899,164.809 187.899,164.809 Z'
      />
      <path
        fill='#fc9502'
        fillRule='evenodd'
        d='M94.000,254.812 C58.101,254.812 29.000,225.711 29.000,189.812 C29.000,168.151 37.729,155.000 55.896,137.166 C67.528,125.747 78.415,111.722 83.042,102.172 C83.953,100.292 86.026,90.495 94.019,101.966 C98.212,107.982 104.785,118.681 109.000,127.812 C116.266,143.555 118.000,158.812 118.000,158.812 C118.000,158.812 125.121,154.616 130.000,143.812 C131.573,140.330 134.753,127.148 143.643,140.328 C150.166,150.000 159.127,167.390 159.000,189.812 C159.000,225.711 129.898,254.812 94.000,254.812 Z'
      />
      <path
        fill='#fce202'
        fillRule='evenodd'
        d='M95.000,183.812 C104.250,183.812 104.250,200.941 116.000,223.812 C123.824,239.041 112.121,254.812 95.000,254.812 C77.879,254.812 69.000,240.933 69.000,223.812 C69.000,206.692 85.750,183.812 95.000,183.812 Z'
      />
    </SvgIcon>
  )
}

function MacrosGlyph(props: GlyphProps) {
  return (
    <GlyphIcon {...props}>
      <rect x='3.8' y='11' width='4.5' height='9.5' rx='1.15' opacity='0.4' />
      <rect x='9.75' y='5' width='4.5' height='15.5' rx='1.15' />
      <rect
        x='15.7'
        y='8.2'
        width='4.5'
        height='12.3'
        rx='1.15'
        opacity='0.68'
      />
    </GlyphIcon>
  )
}

export function FloorsGlyph({ size, sx, ...props }: GlyphProps) {
  const rem = size ? glyphSizeRem[size] : undefined

  return (
    <SvgIcon
      viewBox='0 0 64 64'
      {...props}
      sx={[
        rem ? { fontSize: rem, width: rem, height: rem } : null,
        { fill: 'none' },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <path fill='#14643C' d='M44 18h12v34H44Z' />
      <path fill='#187044' d='M32 28h12v24H32Z' />
      <path fill='#1B7A4C' d='M20 38h12v14H20Z' />
      <path fill='#1E8A56' d='M8 46h12v6H8Z' />
      <path fill='#2BB673' d='M8 40h12v6H8Z' />
      <path fill='#34C77E' d='M20 32h12v6H20Z' />
      <path fill='#3DD68A' d='M32 22h12v6H32Z' />
      <path fill='#62E0A0' d='M44 12h12v6H44Z' />
    </SvgIcon>
  )
}

function DistributionGlyph(props: GlyphProps) {
  return (
    <GlyphIcon {...props}>
      <path d='M12 6.75 L 12 2 A 10 10 0 0 1 19.88 18.157 L 16.137 15.232 A 5.25 5.25 0 0 0 12 6.75 Z' />
      <path
        d='M16.137 15.232 L 19.88 18.157 A 10 10 0 0 1 4.12 18.157 L 7.863 15.232 A 5.25 5.25 0 0 0 16.137 15.232 Z'
        opacity='0.62'
      />
      <path
        d='M7.863 15.232 L 4.12 18.157 A 10 10 0 0 1 12 2 L 12 6.75 A 5.25 5.25 0 0 0 7.863 15.232 Z'
        opacity='0.34'
      />
    </GlyphIcon>
  )
}

function ScaleGlyph(props: GlyphProps) {
  return (
    <GlyphIcon {...props}>
      <path
        fillRule='evenodd'
        d='M7 4.6h10A3.4 3.4 0 0 1 20.4 8v10A3.4 3.4 0 0 1 17 21.4H7A3.4 3.4 0 0 1 3.6 18V8A3.4 3.4 0 0 1 7 4.6Zm1.55 2.35h6.9c.64 0 1.15.51 1.15 1.15v2.75c0 .64-.51 1.15-1.15 1.15h-6.9c-.64 0-1.15-.51-1.15-1.15V8.1c0-.64.51-1.15 1.15-1.15Z'
      />
      <path d='M12 13.95c.34 0 .65.18.82.47l1.9 3.22a.8.8 0 1 1-1.38.81L12 16.15l-1.34 2.3a.8.8 0 1 1-1.38-.81l1.9-3.22a.95.95 0 0 1 .82-.47Z' />
    </GlyphIcon>
  )
}

export function StepsGlyph(props: GlyphProps) {
  return (
    <GlyphIcon {...props}>
      <g transform='translate(6.35 14.7) rotate(-22)'>
        <ellipse cx='0' cy='2.4' rx='2.2' ry='3.2' />
        <ellipse cx='0.35' cy='-2.1' rx='1.8' ry='2.4' />
      </g>
      <g transform='translate(15.7 8) rotate(16)'>
        <ellipse cx='0' cy='2.4' rx='2.2' ry='3.2' />
        <ellipse cx='0.35' cy='-2.1' rx='1.8' ry='2.4' />
      </g>
    </GlyphIcon>
  )
}

export function StepsBannerGlyph({ size, sx, ...props }: GlyphProps) {
  const rem = size ? glyphSizeRem[size] : undefined
  const splitId = `steps-shoe-${useId().replace(/:/g, '')}`

  return (
    <SvgIcon
      viewBox='0 0 64 64'
      {...props}
      sx={[
        rem ? { fontSize: rem, width: rem, height: rem } : null,
        { fill: 'none' },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <defs>
        <linearGradient
          id={splitId}
          x1='0'
          y1='0'
          x2='1'
          y2='0'
        >
          <stop
            offset='50%'
            stopColor='#3D8BFF'
          />
          <stop
            offset='50%'
            stopColor='#1F62D0'
          />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${splitId})`}
        fillRule='evenodd'
        d={stepsMedalPath}
      />
    </SvgIcon>
  )
}

export function DistanceGlyph({ size, sx, ...props }: GlyphProps) {
  const rem = size ? glyphSizeRem[size] : undefined
  const fillId = `distance-pin-${useId().replace(/:/g, '')}`
  const holeId = `distance-hole-${useId().replace(/:/g, '')}`

  return (
    <SvgIcon
      viewBox='0 0 800 800'
      {...props}
      sx={[
        rem ? { fontSize: rem, width: rem, height: rem } : null,
        { fill: 'none' },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <defs>
        <linearGradient id={fillId} x1='0' y1='0' x2='1' y2='0'>
          <stop offset='50%' stopColor='#FF3501' />
          <stop offset='50%' stopColor='#CD2A00' />
        </linearGradient>
        <linearGradient id={holeId} x1='0' y1='0' x2='1' y2='0'>
          <stop offset='50%' stopColor='#FFFFFF' />
          <stop offset='50%' stopColor='#D8D7DA' />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${fillId})`}
        d='M399.5 0A306.5 306.5 0 0 0 159.6 497.2L399.5 799 639.4 497.2A306.5 306.5 0 0 0 399.5 0Z'
      />
      <circle cx='399.5' cy='303' r='130.5' fill={`url(#${holeId})`} />
    </SvgIcon>
  )
}

export function BurnedCaloriesGlyph({ size, sx, ...props }: GlyphProps) {
  const rem = size ? glyphSizeRem[size] : undefined

  return (
    <LocalFireDepartmentRoundedIcon
      {...props}
      sx={[
        rem ? { fontSize: rem, width: rem, height: rem } : null,
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  )
}

export const customIconGlyphs: Record<
  CustomIconName,
  ComponentType<GlyphProps>
> = {
  breakfast: WbTwilightIcon,
  lunch: LightModeIcon,
  dinner: BedtimeIcon,
  snacks: IcecreamIcon,
  workout: FitnessCenterRoundedIcon,
  meals: RestaurantMenuRoundedIcon,
  goals: GoalsGlyph,
  favorites: FavoriteRoundedIcon,
  bmr: CalculateRoundedIcon,
  health: MonitorHeartRoundedIcon,
  preferences: SettingsRoundedIcon,
  trainees: PersonAddRoundedIcon,
  instructions: AutoStoriesRoundedIcon,
  macros: MacrosGlyph,
  scale: ScaleGlyph,
  steps: StepsGlyph,
  burnedCalories: BurnedCaloriesGlyph,
  distance: DistanceGlyph,
  floors: FloorsGlyph,
  calories: CaloriesGlyph,
  distribution: DistributionGlyph,
}
