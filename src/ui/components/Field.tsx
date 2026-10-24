import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { formatKg, parseNumber } from '../format'
import { stepValue } from '../stepValue'
import styles from './Field.module.css'

type FieldProps = { label: string; hint?: ReactNode }

function Field({ label, hint, id, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      {children}
      {hint && <span className={styles.hint}>{hint}</span>}
    </div>
  )
}

export function TextField({
  label,
  hint,
  ...rest
}: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <Field label={label} hint={hint} id={id}>
      <input id={id} className={styles.control} {...rest} />
    </Field>
  )
}

export function TextArea({
  label,
  hint,
  ...rest
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <Field label={label} hint={hint} id={id}>
      <textarea id={id} className={styles.control} {...rest} />
    </Field>
  )
}

export function SelectField({
  label,
  hint,
  children,
  ...rest
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return (
    <Field label={label} hint={hint} id={id}>
      <select id={id} className={styles.control} {...rest}>
        {children}
      </select>
    </Field>
  )
}

/**
 * A number input flanked by − and + buttons, for thumbs in a gym. The buttons snap to the next
 * multiple of `step`, so a typed 35.5 with step 1 goes to 36 or 35.
 * `value` is the raw text so partially typed numbers ("82,") survive re-renders.
 */
export function Stepper({
  label,
  hint,
  value,
  onChange,
  step,
  min = 0,
  decimal = false,
}: FieldProps & {
  value: string
  onChange: (value: string) => void
  step: number
  min?: number
  decimal?: boolean
}) {
  const id = useId()
  const nudge = (direction: 1 | -1) => {
    const current = parseNumber(value)
    const base = current === undefined || Number.isNaN(current) ? 0 : current
    const next = stepValue(base, step, direction, min)
    onChange(decimal ? formatKg(next) : String(Math.round(next)))
  }
  return (
    <Field label={label} hint={hint} id={id}>
      <div className={styles.stepper}>
        <button
          type="button"
          aria-label={`Decrease ${label.toLowerCase()}`}
          onClick={() => nudge(-1)}
        >
          −
        </button>
        <input
          id={id}
          inputMode={decimal ? 'decimal' : 'numeric'}
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => e.target.select()}
        />
        <button
          type="button"
          aria-label={`Increase ${label.toLowerCase()}`}
          onClick={() => nudge(1)}
        >
          +
        </button>
      </div>
    </Field>
  )
}

export function ErrorText({ children }: { children?: ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className={styles.error}>
      {children}
    </p>
  )
}
