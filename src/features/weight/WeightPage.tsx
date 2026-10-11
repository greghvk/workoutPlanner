import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { fromDayNumber, toLocalDate } from '../../domain/dates'
import type { LocalDate, WeightEntry } from '../../domain/model'
import { deleteWeight, listWeights, logWeight } from '../../data/repos/weights'
import { Button, ConfirmButton } from '../../ui/components/Button'
import { ErrorText, Stepper, TextField } from '../../ui/components/Field'
import { EmptyState, List, SectionTitle } from '../../ui/components/List'
import { PageHeader } from '../../ui/components/PageHeader'
import { Segmented } from '../../ui/components/Segmented'
import { Stack } from '../../ui/components/Stack'
import { LineChart } from '../../ui/chart/LineChart'
import { formatDay, formatKg, parseNumber } from '../../ui/format'
import { useAction } from '../../ui/hooks/useAction'
import { useStoredState } from '../../ui/hooks/useStoredState'
import styles from './WeightPage.module.css'
import { chartPoints, MODES, RANGES, type Mode, type Range } from './weightView'

const LIST_LIMIT = 14

const MODE_OPTIONS = [
  { value: 'daily', label: 'Daily' },
  { value: 'average', label: '7-day avg' },
] as const
const RANGE_OPTIONS = [
  { value: '1m', label: '1M' },
  { value: '3m', label: '3M' },
  { value: '1y', label: '1Y' },
  { value: 'all', label: 'All' },
] as const

function signed(kg: number): string {
  const rounded = Math.round(kg * 10) / 10
  if (rounded === 0) return '±0'
  return `${rounded > 0 ? '+' : '−'}${formatKg(Math.abs(rounded))}`
}

export function WeightPage() {
  const entries = useLiveQuery(() => listWeights(), [])
  const [mode, setMode] = useStoredState<Mode>('weight.mode', 'daily', MODES)
  const [range, setRange] = useStoredState<Range>('weight.range', '3m', RANGES)
  const [editing, setEditing] = useState<{ date: LocalDate; nonce: number }>()
  const [showAll, setShowAll] = useState(false)
  if (!entries) return null

  const today = toLocalDate()
  const points = chartPoints(entries, mode, range, today)
  const newestFirst = [...entries].reverse()
  const latest = entries.at(-1)
  const change = points.length > 1 ? points.at(-1)!.y - points[0].y : undefined

  return (
    <>
      <PageHeader title="Weight" />
      <Stack gap="var(--space-8)">
        <WeightForm
          key={editing ? `${editing.date}:${editing.nonce}` : 'today'}
          entries={entries}
          initialDate={editing?.date ?? today}
          today={today}
        />

        {entries.length === 0 ? (
          <EmptyState>
            <p>Log your first weigh-in above. The chart appears from the second day on.</p>
          </EmptyState>
        ) : (
          <section aria-label="Weight chart">
            <Stack gap="var(--space-4)">
              <div className={styles.summary}>
                {latest && (
                  <div className={styles.stat}>
                    <span className={styles.statValue}>{formatKg(latest.weightKg)} kg</span>
                    <span className={styles.statLabel}>Latest · {formatDay(latest.date)}</span>
                  </div>
                )}
                {change !== undefined && (
                  <div className={styles.stat}>
                    <span
                      className={`${styles.statValue} ${change < 0 ? styles.down : change > 0 ? styles.up : ''}`}
                    >
                      {signed(change)} kg
                    </span>
                    <span className={styles.statLabel}>
                      {mode === 'average' ? 'Average change' : 'Change'} in range
                    </span>
                  </div>
                )}
              </div>
              <Segmented
                label="Chart mode"
                options={MODE_OPTIONS}
                value={mode}
                onChange={setMode}
              />
              {points.length > 0 ? (
                <LineChart
                  key={`${mode}:${range}`}
                  points={points}
                  label={`Body weight, ${mode === 'average' ? '7-day average' : 'daily'}`}
                  formatX={(x) => formatDay(fromDayNumber(x), today)}
                  formatY={(y) => `${formatKg(Math.round(y * 10) / 10)} kg`}
                  formatTick={(y) => formatKg(y)}
                />
              ) : (
                <EmptyState>
                  <p>No weigh-ins in this range.</p>
                </EmptyState>
              )}
              <Segmented
                label="Time range"
                options={RANGE_OPTIONS}
                value={range}
                onChange={setRange}
              />
            </Stack>
          </section>
        )}

        {entries.length > 0 && (
          <section>
            <SectionTitle>All weigh-ins</SectionTitle>
            <List label="Weigh-ins">
              {newestFirst.slice(0, showAll ? undefined : LIST_LIMIT).map((entry, i) => {
                const before = newestFirst[i + 1]
                return (
                  <li key={entry.date}>
                    <button
                      type="button"
                      className={styles.entry}
                      onClick={() => {
                        setEditing({ date: entry.date, nonce: Date.now() })
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                    >
                      <span className={styles.entryDate}>{formatDay(entry.date, today)}</span>
                      <span className={styles.entryKg}>{formatKg(entry.weightKg)} kg</span>
                      <span className={styles.entryDelta}>
                        {before ? signed(entry.weightKg - before.weightKg) : ''}
                      </span>
                    </button>
                  </li>
                )
              })}
            </List>
            {!showAll && newestFirst.length > LIST_LIMIT && (
              <Button variant="ghost" block onClick={() => setShowAll(true)}>
                Show all {newestFirst.length}
              </Button>
            )}
          </section>
        )}
      </Stack>
    </>
  )
}

function WeightForm({
  entries,
  initialDate,
  today,
}: {
  entries: WeightEntry[]
  initialDate: LocalDate
  today: LocalDate
}) {
  const byDate = new Map(entries.map((e) => [e.date, e]))
  const startValue = byDate.get(initialDate) ?? entries.at(-1)
  const [date, setDate] = useState(initialDate)
  const [weight, setWeight] = useState(startValue ? formatKg(startValue.weightKg) : '')
  const [saved, setSaved] = useState(false)
  const { run, error, pending } = useAction()
  const existing = byDate.get(date)

  async function save(event: FormEvent) {
    event.preventDefault()
    const kg = parseNumber(weight)
    if (kg === undefined) return
    if (await run(() => logWeight(date, kg))) setSaved(true)
  }

  return (
    <form className={styles.form} onSubmit={save} aria-label="Log weight">
      <TextField
        label="Date"
        type="date"
        value={date}
        max={today}
        required
        onChange={(e) => {
          setDate(e.target.value)
          setSaved(false)
          const entry = byDate.get(e.target.value)
          if (entry) setWeight(formatKg(entry.weightKg))
        }}
      />
      <Stepper
        label="Weight (kg)"
        value={weight}
        step={0.1}
        decimal
        onChange={(value) => {
          setWeight(value)
          setSaved(false)
        }}
      />
      <div className={styles.formWide}>
        <ErrorText>{error}</ErrorText>
      </div>
      <Button
        type="submit"
        variant="primary"
        size="large"
        className={styles.formWide}
        disabled={pending || weight.trim() === ''}
      >
        {saved ? 'Saved ✓' : existing ? 'Update' : 'Save'}
      </Button>
      {existing && (
        <div className={styles.formWide}>
          <ConfirmButton
            block
            size="small"
            onConfirm={() => run(() => deleteWeight(date))}
            confirmLabel="Tap again to delete"
          >
            Delete {formatDay(date, today)} entry
          </ConfirmButton>
        </div>
      )}
    </form>
  )
}
