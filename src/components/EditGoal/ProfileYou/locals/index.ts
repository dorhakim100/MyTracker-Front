import { registerLocals } from '../../../../services/i18n/register-locals'
import eng from './eng.json'
import heb from './heb.json'

export const profileYouNs = 'ProfileYou'

registerLocals(profileYouNs, { eng, heb })
