interface Props {
  title?: string
  options: string[]
  label(option: string): string
  chosen: string[]
  onChange(chosen: string[]): void
  /** Only one can be chosen, and one always is. */
  single?: boolean
}

export function Chips({ title, options, label, chosen, onChange, single }: Props) {
  const press = (option: string) =>
    onChange(single ? [option] : chosen.includes(option) ? chosen.filter((c) => c !== option) : [...chosen, option])
  return (
    <fieldset className="chips">
      {title && <legend>{title}</legend>}
      {options.map((option) => (
        <button key={option} type="button" aria-pressed={chosen.includes(option)} onClick={() => press(option)}>
          {label(option)}
        </button>
      ))}
    </fieldset>
  )
}
