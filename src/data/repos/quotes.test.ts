import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db'
import { resetDatabase } from '../testing'
import { quoteOfTheDay } from './quotes'

beforeEach(resetDatabase)

const list = ['a', 'b', 'c'].map((text) => ({ text, author: 'X', twist: 'Y' }))

describe('quoteOfTheDay', () => {
  it('remembers the pick for the day and goes through every quote before repeating', async () => {
    const first = await quoteOfTheDay('2026-10-01', list)
    expect(await quoteOfTheDay('2026-10-01', list)).toEqual(first)
    const round = [
      first,
      await quoteOfTheDay('2026-10-02', list),
      await quoteOfTheDay('2026-10-03', list),
    ]
    expect(new Set(round.map((q) => q.text)).size).toBe(3)
  })

  it('starts over if the stored history is unreadable', async () => {
    await db.meta.put({ key: 'quoteHistory', value: 'garbage' })
    expect(list).toContainEqual(await quoteOfTheDay('2026-10-01', list))
  })
})
