export const fillColors = {
  success: {
    light: 'var(--success-color)',
    dark: 'var(--success-color)',
    // dark: 'var(--success-color-dark-mode)',
  },
  danger: {
    light: 'var(--error-color)',
    dark: 'var(--error-color-dark-mode)',
  },
  white: { light: '#fff' },
  primary: { light: 'var(--primary-color)' },
  blue: { light: 'var(--picker-color-blue)' },
  yellow: { light: 'var(--picker-color-yellow)' },
  red: { light: 'var(--picker-color-red)' },
  orange: { light: 'var(--picker-color-orange)' },
  green: { light: 'var(--picker-color-green)' },
  deepPurple: { light: 'var(--picker-color-deep-purple)' },
  purple: { light: 'var(--picker-color-purple)' },
  pink: { light: 'var(--picker-color-pink)' },
  protein: {
    light: 'var(--macro-protein)',
    dark: 'var(--macro-protein-dark)',
  },
  carbs: {
    light: 'var(--macro-carbs)',
    dark: 'var(--macro-carbs-dark)',
  },
  fats: {
    light: 'var(--macro-fats)',
    dark: 'var(--macro-fats-dark)',
  },
  sugars: {
    light: 'var(--macro-sugars)',
    dark: 'var(--macro-sugars-dark)',
  },
  fibers: {
    light: 'var(--macro-fibers)',
    dark: 'var(--macro-fibers-dark)',
  },
} as const

type NamedFillColor = keyof typeof fillColors

export type FillProgressColor = NamedFillColor | (string & {})

export function resolveFillColor(color: string) {
  if (
    color.startsWith('#') ||
    color.startsWith('var(') ||
    color.startsWith('rgb')
  ) {
    return { light: color, dark: color }
  }

  const named = (
    fillColors as Record<string, { light: string; dark?: string }>
  )[color]
  if (!named) {
    return {
      light: fillColors.success.light,
      dark: fillColors.success.dark,
    }
  }

  return { light: named.light, dark: named.dark ?? named.light }
}

export function usesNeutralTrack(color: string) {
  if (color === 'success' || color === 'danger') return true
  if (
    color.startsWith('#') ||
    color.startsWith('var(') ||
    color.startsWith('rgb')
  ) {
    return false
  }
  return !(color in fillColors)
}
