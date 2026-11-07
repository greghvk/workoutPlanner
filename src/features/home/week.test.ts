import { describe, expect, it } from 'vitest'
import { weekOf } from '../../domain/dates'
import type { Exercise, Session, SetEntry } from '../../domain/model'
import { weekAt, weekRows } from './week'

const session = (
  id: string,
  date: string,
  workoutName?: string,
  ended = true,
  exerciseIds: string[] = [],
): Session => ({
  id,
  date,
  workoutName,
  exerciseIds,
  startedAt: 0,
  endedAt: ended ? 1 : undefined,
  updatedAt: 0,
})
const set = (sessionId: string, exerciseId: string, order = 1, reps = 5): SetEntry => ({
  id: `${sessionId}-${Math.random()}`,
  sessionId,
  exerciseId,
  order,
  reps,
  weightKg: 50,
  createdAt: 0,
  updatedAt: 0,
})

describe('weekRows', () => {
  const days = weekOf('2026-10-08') // Mon 5 – Sun 11 Oct
  const exercise = (id: string, name: string): Exercise => ({
    id,
    name,
    type: 'weight_reps',
    archived: false,
    createdAt: 0,
    updatedAt: 0,
  })
  const names = new Map([
    ['bench', exercise('bench', 'Bench')],
    ['dips', exercise('dips', 'Dips')],
  ])

  it('labels trained, rest, today and upcoming days', () => {
    const rows = weekRows(
      days,
      '2026-10-08',
      [
        session('a', '2026-10-05', 'Push Day'),
        session('b', '2026-10-07'),
        session('c', '2026-10-07', 'Left.'),
        session('d', '2026-10-06', 'Empty one'),
        session('e', '2026-10-08', 'Active', false),
      ],
      [
        set('a', 'bench'),
        set('a', 'bench'),
        set('b', 'bench'),
        set('b', 'dips'),
        set('c', 'dips'),
        set('e', 'bench'),
      ],
      names,
    )
    expect(rows.map((r) => [r.status, r.label, r.setCount])).toEqual([
      ['done', 'Push Day', 2],
      ['rest', 'Rest.', 0], // a session with no sets doesn't count
      ['done', 'Bench & Dips + Left.', 3],
      ['today', 'Today.', 0], // the active session doesn't count until it's finished
      ['upcoming', '', 0],
      ['upcoming', '', 0],
      ['upcoming', '', 0],
    ])
  })

  it("groups a day's sets by workout and exercise, in the session's order", () => {
    const [monday] = weekRows(
      days,
      '2026-10-08',
      [session('a', '2026-10-05', 'Push Day', true, ['dips', 'bench'])],
      [set('a', 'bench', 2, 6), set('a', 'dips', 3, 8), set('a', 'bench', 1, 5)],
      names,
    )
    expect(
      monday.workouts.map((w) => [
        w.name,
        w.exercises.map((e) => [e.exercise.name, e.sets.map((s) => s.reps)]),
      ]),
    ).toEqual([
      [
        'Push Day',
        [
          ['Dips', [8]],
          ['Bench', [5, 6]],
        ],
      ],
    ])
  })
})

describe('weekAt', () => {
  it('steps back whole weeks from the current one', () => {
    expect(weekAt('2026-10-08', 0)[0]).toBe('2026-10-05')
    expect(weekAt('2026-10-08', -1)).toEqual(weekOf('2026-09-28'))
    expect(weekAt('2026-10-08', -5)[6]).toBe('2026-09-06')
  })
})
