type RadioPickerOption = {
  value: string
  label: string
  hint?: string
}

type RadioPickerProps = {
  value?: string
  options: RadioPickerOption[]
  onChange: (value: string) => void
  ariaLabel?: string
}

export function RadioPicker({
  value,
  options,
  onChange,
  ariaLabel,
}: RadioPickerProps) {
  return (
    <div
      className='radio-picker'
      role='radiogroup'
      aria-label={ariaLabel}
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type='button'
            role='radio'
            aria-checked={selected}
            className={`radio-picker-option ${selected ? 'selected' : ''}`}
            onClick={() => onChange(option.value)}
          >
            <span className='radio-picker-mark' />
            <span className='radio-picker-label'>{option.label}</span>
            {option.hint && (
              <span className='radio-picker-hint'>{option.hint}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
