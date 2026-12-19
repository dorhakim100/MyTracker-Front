import { registerLocals } from '../../../services/i18n/register-locals'
import eng from './eng.json'
import heb from './heb.json'

export const publicWorkoutProfileNs = 'PublicWorkoutProfile'

registerLocals(publicWorkoutProfileNs, { eng, heb })
