import { PageHeader } from './PageHeader'

type Props = {
  title: string
  backTo?: string
}

/** Stands in for screens that later milestones will build. */
export function PlaceholderPage({ title, backTo }: Props) {
  return (
    <>
      <PageHeader title={title} backTo={backTo} />
      <p style={{ color: 'var(--color-text-muted)' }}>
        Under construction. Come back after leg day.
      </p>
    </>
  )
}
