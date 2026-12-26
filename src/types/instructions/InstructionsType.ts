export const INSTRUCTIONS_TYPES = ['regular', 'deload', 'peak'] as const

export type InstructionsType = (typeof INSTRUCTIONS_TYPES)[number]
