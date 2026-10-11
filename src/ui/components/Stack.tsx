import type { CSSProperties, ReactNode } from 'react'

/** Vertical layout with consistent spacing between children. */
export function Stack({
  gap = 'var(--space-6)',
  children,
  as: Tag = 'div',
  style,
}: {
  gap?: string
  children: ReactNode
  as?: 'div' | 'section' | 'form'
  style?: CSSProperties
}) {
  return <Tag style={{ display: 'flex', flexDirection: 'column', gap, ...style }}>{children}</Tag>
}

export function Row({
  gap = 'var(--space-3)',
  children,
  style,
}: {
  gap?: string
  children: ReactNode
  style?: CSSProperties
}) {
  return (
    <div style={{ display: 'flex', gap, alignItems: 'flex-end', flexWrap: 'wrap', ...style }}>
      {children}
    </div>
  )
}
