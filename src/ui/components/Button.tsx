import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import styles from './Button.module.css'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'small' | 'normal' | 'large' | 'icon'

type StyleProps = { variant?: Variant; size?: Size; block?: boolean }

function classes({ variant = 'secondary', size = 'normal', block }: StyleProps, extra?: string) {
  return [
    styles.button,
    variant !== 'secondary' && styles[variant],
    size !== 'normal' && styles[size],
    block && styles.block,
    extra,
  ]
    .filter(Boolean)
    .join(' ')
}

export function Button({
  variant,
  size,
  block,
  className,
  type = 'button',
  ...rest
}: StyleProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={classes({ variant, size, block }, className)} {...rest} />
}

export function ButtonLink({ variant, size, block, className, ...rest }: StyleProps & LinkProps) {
  return <Link className={classes({ variant, size, block }, className)} {...rest} />
}

/**
 * A destructive button that asks for a second tap ("Tap again to delete") before acting.
 * Resets after a few seconds.
 */
export function ConfirmButton({
  onConfirm,
  confirmLabel,
  children,
  size,
  block,
  disabled,
}: {
  onConfirm: () => void
  confirmLabel: string
  children: ReactNode
  size?: Size
  block?: boolean
  disabled?: boolean
}) {
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(timer)
  }, [armed])

  return (
    <button
      type="button"
      disabled={disabled}
      className={classes({ variant: 'danger', size, block }, armed ? styles.confirming : undefined)}
      onClick={() => {
        if (armed) {
          setArmed(false)
          onConfirm()
        } else setArmed(true)
      }}
    >
      {armed ? confirmLabel : children}
    </button>
  )
}
