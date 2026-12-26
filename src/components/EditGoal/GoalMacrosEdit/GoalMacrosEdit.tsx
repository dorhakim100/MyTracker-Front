import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react'
import { useTranslation } from 'react-i18next'
import { CustomTabPanel } from '../../../CustomMui/CustomTabs/CustomTabs'
import { CaloriesEdit } from '../../CaloriesProgress/CaloriesEdit'
import { EditMacros } from '../../MacrosProgress/EditMacros'
import { EditExtraMacros } from '../../ExtraMacrosProgress/EditExtraMacros'
import { MacrosDistributionEdit } from '../../MacrosDistribution/MacrosDistributionEdit'
import { useSlideDialogTabs } from '../../SlideDialog/slide-dialog-tabs'
import {
  getExtraMacrosTitle,
  type ExtraMacro,
} from '../../../services/macros/extra-macros.service'
import type { Goal } from '../../../types/goal/Goal'

export type GoalMacrosField =
  | 'calories'
  | 'macros'
  | 'extraMacros'
  | 'distribution'

type GoalMacrosEditProps = {
  goal: Goal | Partial<Goal>
  goalRef: RefObject<Goal | Partial<Goal>>
  trackedMacros: ExtraMacro[]
  field: GoalMacrosField
  onFieldChange: (field: GoalMacrosField) => void
  onCancel: () => void
  onSave: () => void
}

export function GoalMacrosEdit({
  goal,
  goalRef,
  trackedMacros,
  field: fieldProp,
  onFieldChange,
  onCancel,
  onSave,
}: GoalMacrosEditProps) {
  const { t } = useTranslation()
  // The last open tab can be gone when the tracking was turned off since then.
  const [field, setField] = useState<GoalMacrosField>(
    fieldProp === 'extraMacros' && !trackedMacros.length ? 'macros' : fieldProp
  )
  const [shownGoal, setShownGoal] = useState(goal)
  const fieldRef = useRef(field)
  fieldRef.current = field

  const onTabChange = useCallback(
    (next: string) => {
      if (
        next !== 'calories' &&
        next !== 'macros' &&
        next !== 'extraMacros' &&
        next !== 'distribution'
      )
        return
      if (next === fieldRef.current) return
      const draft = goalRef.current
      if (draft?.macros) setShownGoal(draft as Goal)
      setField(next)
      onFieldChange(next)
    },
    [goalRef, onFieldChange]
  )

  const tabOptions = useMemo(
    () => [
      { value: 'calories' as const, label: t('macros.calories') },
      { value: 'macros' as const, label: t('macros.macros') },
      ...(trackedMacros.length
        ? [
            {
              value: 'extraMacros' as const,
              label: t(getExtraMacrosTitle(trackedMacros)),
            },
          ]
        : []),
      { value: 'distribution' as const, label: t('macros.distribution') },
    ],
    [t, trackedMacros]
  )

  const dialogTabs = useMemo(
    () => ({
      options: tabOptions,
      variant: 'fullWidth' as const,
      value: field,
      onChange: onTabChange,
    }),
    [field, onTabChange, tabOptions]
  )

  useSlideDialogTabs(dialogTabs)

  return (
    <div className='goal-macros-edit-container'>
      <CustomTabPanel
        value={field}
        options={tabOptions}
        className='slide-dialog-tab-panel'
      >
        {field === 'calories' && (
          <CaloriesEdit
            goalToEdit={shownGoal}
            goalRef={goalRef}
            onCancel={onCancel}
            onSave={onSave}
          />
        )}
        {field === 'macros' && (
          <EditMacros
            goalToEdit={shownGoal}
            goalRef={goalRef}
            onCancel={onCancel}
            onSave={onSave}
          />
        )}
        {field === 'extraMacros' && (
          <EditExtraMacros
            macros={trackedMacros}
            goalToEdit={shownGoal}
            goalRef={goalRef}
            onCancel={onCancel}
            onSave={onSave}
          />
        )}
        {field === 'distribution' && (
          <MacrosDistributionEdit
            goalToEdit={shownGoal}
            goalRef={goalRef}
            onCancel={onCancel}
            onSave={onSave}
          />
        )}
      </CustomTabPanel>
    </div>
  )
}
