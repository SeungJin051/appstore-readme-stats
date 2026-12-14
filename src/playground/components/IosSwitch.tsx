export interface IosSwitchProps {
  id?: string
  checked: boolean
  label: string
  onToggle: () => void
}

export function IosSwitch({ id, checked, label, onToggle }: IosSwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={e => {
        e.stopPropagation()
        onToggle()
      }}
      className="ios-switch"
    >
      <span className="ios-switch-thumb" />
    </button>
  )
}
