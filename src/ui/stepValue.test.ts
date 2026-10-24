import { describe, expect, it } from 'vitest'
import { stepValue } from './stepValue'

describe('stepValue', () => {
  it('snaps to the next whole step in either direction', () => {
    expect(stepValue(35.5, 1, 1)).toBe(36)
    expect(stepValue(35.5, 1, -1)).toBe(35)
    expect(stepValue(61.25, 1, 1)).toBe(62)
    expect(stepValue(61.25, 1, -1)).toBe(61)
  })

  it('moves a full step from a value already on the grid', () => {
    expect(stepValue(36, 1, 1)).toBe(37)
    expect(stepValue(36, 1, -1)).toBe(35)
    expect(stepValue(60, 5, 1)).toBe(65)
    expect(stepValue(62, 5, 1)).toBe(65)
  })

  it('is not thrown off by floating-point error', () => {
    expect(stepValue(82.4, 0.1, -1)).toBe(82.3)
    expect(stepValue(82.3, 0.1, 1)).toBe(82.4)
    expect(stepValue(0.3, 0.1, 1)).toBe(0.4)
  })

  it('never goes below the minimum', () => {
    expect(stepValue(0, 1, -1)).toBe(0)
    expect(stepValue(0.5, 1, -1)).toBe(0)
    expect(stepValue(1, 1, -1, 1)).toBe(1)
  })
})
