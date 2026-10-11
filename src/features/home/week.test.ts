import { describe, expect, it } from 'vitest'
import { weekOf } from '../../domain/dates'
import type { Session, SetEntry } from '../../domain/model'
import { weekRows } from './week'

const session = (id: string, date: string, workoutName?: string, ended = true): Session => ({
  id,
  date,
  workoutName,
  exerciseIds: [],
  startedAt: 0,
  endedAt: ended ? 1 : undefined,
  updatedAt: 0,
})
const set = (sessionId: string, exerciseId: string): SetEntry => ({
  id: `${sessionId}-${Math.random()}`,
  sessionId,
  exerciseId,
  order: 1,
  reps: 5,
  weightKg: 50,
  createdAt: 0,
  updatedAt: 0,
})

describe('weekRows', () => {
  const days = weekOf('2026-10-08') // Mon 5 – Sun 11 Oct
  const names = new Map([
    ['bench', 'Bench'],
    ['dips', 'Dips'],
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
})
