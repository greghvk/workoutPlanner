import { beforeEach, describe, expect, it } from 'vitest'
import {
  createBackup,
  lastExportAt,
  parseBackup,
  recordExport,
  restoreBackup,
  summarize,
} from './backup'
import { db } from './db'
import { createExercise } from './repos/exercises'
import { addExerciseToSession, finishSession, startSession } from './repos/sessions'
import { addSet } from './repos/sets'
import { listWeights, logWeight } from './repos/weights'
import { createWorkout } from './repos/workouts'
import { resetDatabase } from './testing'

beforeEach(resetDatabase)

async function seed() {
  const bench = await createExercise({ name: 'Bench', type: 'weight_reps' })
  await createWorkout({ name: 'Push', items: [{ exerciseId: bench.id, sets: 3, repMin: 8 }] })
  const s = await startSession()
  await addExerciseToSession(s.id, bench.id)
  await addSet(s.id, bench.id, { weightKg: 80, reps: 5, note: 'paused' })
  await finishSession(s.id)
  await logWeight('2026-01-02', 82.5)
}

describe('backup', () => {
  it('round-trips everything through JSON', async () => {
    await seed()
    const before = await createBackup()
    const text = JSON.stringify(before)

    await resetDatabase()
    await createExercise({ name: 'Something else', type: 'time' })
    const parsed = parseBackup(text)
    expect(summarize(parsed)).toMatchObject({
      exercises: 1,
      workouts: 1,
      sessions: 1,
      sets: 1,
      weights: 1,
    })
    await restoreBackup(parsed)

    const after = await createBackup()
    expect({ ...after, exportedAt: 0 }).toEqual({ ...before, exportedAt: 0 })
    expect((await listWeights())[0].weightKg).toBe(82.5)
    expect((await db.sets.toArray())[0].note).toBe('paused')
  })

  it('rejects files that are not valid backups, with a reason', async () => {
    const good = JSON.parse(JSON.stringify(await (async () => (await seed(), createBackup()))()))
    const tamper = (change: (b: typeof good) => void) => {
      const copy = structuredClone(good)
      change(copy)
      return () => parseBackup(JSON.stringify(copy))
    }
    expect(() => parseBackup('not json')).toThrow('isn’t valid JSON')
    expect(() => parseBackup('{"hello": 1}')).toThrow('isn’t a backup from this app')
    expect(tamper((b) => (b.version = 99))).toThrow('newer version')
    expect(tamper((b) => delete b.weights)).toThrow('missing its weigh-ins')
    expect(tamper((b) => (b.sets[0].reps = 'five'))).toThrow('damaged set (number 1)')
    expect(tamper((b) => (b.sets[0].note = 42))).toThrow('damaged set (number 1)')
    // Backups made before set notes existed still import.
    expect(() => tamper((b) => delete b.sets[0].note)()).not.toThrow()
    expect(tamper((b) => (b.weights[0].date = '2026-02-30'))).toThrow('damaged weigh-in')
    expect(tamper((b) => (b.sets[0].exerciseId = 'gone'))).toThrow('missing exercises or workouts')
  })

  it('leaves existing data untouched when a restore fails part-way', async () => {
    await seed()
    const backup = await createBackup()
    backup.sets.push({ ...backup.sets[0] }) // duplicate primary key makes bulkAdd fail
    await expect(restoreBackup(backup)).rejects.toThrow()
    expect(await db.sets.count()).toBe(1)
    expect(await db.exercises.count()).toBe(1)
  })

  it('remembers when the last export happened', async () => {
    expect(await lastExportAt()).toBeUndefined()
    await recordExport(1234)
    expect(await lastExportAt()).toBe(1234)
  })
})
