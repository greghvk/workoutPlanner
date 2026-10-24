import { beforeEach, describe, expect, it } from 'vitest'
import { createBackup, parseBackup, restoreBackup, summarize } from './backup'
import { listExercises } from './repos/exercises'
import { listPersonalRecords } from './repos/records'
import { finishSession, getActiveSession, listSessions } from './repos/sessions'
import { addSet, exerciseHistory, lastSetLoggedAt, updateSet } from './repos/sets'
import { listWeights } from './repos/weights'
import { listWorkouts } from './repos/workouts'
import { resetDatabase } from './testing'

/**
 * Backups exported by earlier versions of the app, generated with that version's own code and
 * never edited by hand. Add one whenever the backup contents change, so every older file someone
 * may still have keeps loading.
 */
const FIXTURES: Record<string, string> = import.meta.glob('./fixtures/backup-*.json', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const readFixture = (name: string) => FIXTURES[`./fixtures/${name}`]

beforeEach(resetDatabase)

describe.each(Object.keys(FIXTURES).map((path) => path.slice('./fixtures/'.length)))(
  'a backup from an earlier version (%s)',
  (name) => {
    it('passes validation', () => {
      expect(readFixture(name)).toContain('workout-planner-backup')
      expect(() => parseBackup(readFixture(name))).not.toThrow()
    })

    it('restores exactly, with nothing lost or added', async () => {
      const text = readFixture(name)
      await restoreBackup(parseBackup(text))
      const after = await createBackup()
      expect({ ...after, exportedAt: 0, version: 0 }).toEqual({
        ...JSON.parse(text),
        exportedAt: 0,
        version: 0,
      })
    })
  },
)

// What the oldest fixture holds, checked through the same repos the pages use.
describe('using data restored from before set notes existed', () => {
  beforeEach(async () => {
    await restoreBackup(parseBackup(readFixture('backup-v1-before-set-notes.json')))
  })

  it('has everything that was exported', async () => {
    expect(summarize(await createBackup())).toMatchObject({
      exercises: 4,
      workouts: 1,
      sessions: 3,
      sets: 8,
      weights: 3,
    })
    expect((await listExercises()).map((e) => e.name).sort()).toEqual([
      'Bench Press',
      'Plank',
      'Pull-ups',
    ])
    expect((await listExercises({ includeArchived: true })).map((e) => e.name)).toContain('Dips')
    expect((await listWorkouts())[0].items).toHaveLength(3)
    expect((await listSessions()).map((s) => s.workoutName ?? 'Workout')).toEqual([
      'Workout',
      'Push Day',
    ])
    expect((await listWeights()).map((w) => w.weightKg)).toEqual([82.4, 81.95, 81.6])
  })

  it('shows history and records for sets that have no note', async () => {
    const bench = (await listExercises()).find((e) => e.name === 'Bench Press')!
    const history = await exerciseHistory(bench.id)
    expect(history.flatMap((h) => h.sets.map((s) => [s.weightKg, s.reps, s.note]))).toEqual([
      [60, 10, undefined],
      [62.5, 8, undefined],
      [65, 8, undefined],
    ])
    // The in-progress 65 kg × 8 beats the first session's best.
    expect((await listPersonalRecords()).map((r) => r.set.weightKg)).toContain(65)
  })

  it('resumes the workout that was in progress, with the new features working', async () => {
    const active = (await getActiveSession())!
    expect(active.workoutName).toBe('Push Day')
    expect(await lastSetLoggedAt(active.id)).toBeDefined()

    const bench = (await listExercises()).find((e) => e.name === 'Bench Press')!
    const [old] = (await exerciseHistory(bench.id)).at(-1)!.sets
    expect((await updateSet(old.id, { weightKg: 65, reps: 8, note: 'Paused' })).note).toBe('Paused')
    const set = await addSet(active.id, bench.id, { weightKg: 65, reps: 7, note: 'Grindy' })
    expect(await lastSetLoggedAt(active.id)).toBe(set.createdAt)
    expect(await finishSession(active.id)).toBe('finished')

    // And a backup made now, with notes in it, loads back too.
    const again = parseBackup(JSON.stringify(await createBackup()))
    await resetDatabase()
    await restoreBackup(again)
    const notes = (await exerciseHistory(bench.id)).at(-1)!.sets.map((s) => s.note)
    expect(notes).toEqual(['Paused', 'Grindy'])
  })
})
