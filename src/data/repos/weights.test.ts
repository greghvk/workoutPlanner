import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetDatabase } from '../testing'
import { deleteWeight, getWeight, listWeights, logWeight } from './weights'

beforeEach(async () => {
  await resetDatabase()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 9, 11, 9))
})
afterEach(() => {
  vi.useRealTimers()
})

describe('weights', () => {
  it('keeps one entry per day, replacing on re-log', async () => {
    await logWeight('2026-10-11', 82.4)
    await logWeight('2026-10-11', 82.1)
    expect(await listWeights()).toHaveLength(1)
    expect((await getWeight('2026-10-11'))?.weightKg).toBe(82.1)
  })

  it('rejects bad dates, future dates and implausible weights', async () => {
    await expect(logWeight('2026-02-30', 80)).rejects.toThrow('valid date')
    await expect(logWeight('2026-10-12', 80)).rejects.toThrow('future')
    await expect(logWeight('2026-10-11', 5)).rejects.toThrow('between 20 and 400')
  })

  it('lists oldest first, optionally within a range, and deletes', async () => {
    for (const [d, kg] of [
      ['2026-10-09', 83],
      ['2026-09-30', 84],
      ['2026-10-11', 82],
    ] as const) {
      await logWeight(d, kg)
    }
    expect((await listWeights()).map((w) => w.date)).toEqual([
      '2026-09-30',
      '2026-10-09',
      '2026-10-11',
    ])
    expect((await listWeights({ from: '2026-10-01' })).map((w) => w.weightKg)).toEqual([83, 82])
    expect((await listWeights({ to: '2026-10-09' })).map((w) => w.weightKg)).toEqual([84, 83])
    await deleteWeight('2026-10-09')
    expect(await listWeights()).toHaveLength(2)
  })
})
