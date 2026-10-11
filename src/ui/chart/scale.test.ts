import { describe, expect, it } from 'vitest'
import { linear, niceTicks } from './scale'

describe('niceTicks', () => {
  it('covers the range with round steps', () => {
    expect(niceTicks(80.3, 83.9)).toEqual([80, 81, 82, 83, 84])
    expect(niceTicks(0, 100)).toEqual([0, 25, 50, 75, 100])
    expect(niceTicks(81.2, 81.9)).toEqual([81.2, 81.4, 81.6, 81.8, 82])
  })

  it('widens a single value into a visible range', () => {
    const ticks = niceTicks(80, 80)
    expect(ticks[0]).toBeLessThan(80)
    expect(ticks.at(-1)).toBeGreaterThan(80)
  })
})

describe('linear', () => {
  it('maps and handles a zero-width domain', () => {
    expect(linear(0, 10, 0, 100)(5)).toBe(50)
    expect(linear(5, 5, 0, 100)(5)).toBe(0)
  })
})
