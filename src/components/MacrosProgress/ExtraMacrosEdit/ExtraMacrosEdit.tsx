import {
  EXTRA_MACROS,
  type ExtraAmounts,
} from '../../../services/macros/extra-macros.service'
import { ExtraMacroField } from './ExtraMacroField/ExtraMacroField'

interface ExtraMacrosEditProps {
  values: ExtraAmounts
  onChange: (values: ExtraAmounts) => void
}

export function ExtraMacrosEdit({ values, onChange }: ExtraMacrosEditProps) {
  return (
    <div className='extra-macros-edit-container'>
      {EXTRA_MACROS.map((macro) => (
        <ExtraMacroField
          key={macro}
          macro={macro}
          value={values[macro]}
          onChange={(value) => onChange({ ...values, [macro]: value })}
        />
      ))}
    </div>
  )
}
