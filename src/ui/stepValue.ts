/**
 * The next multiple of `step` above (`direction` 1) or below (-1) `value`, never under `min`.
 * Snapping to the grid keeps the buttons predictable: with step 1, 35.5 goes to 36 or 35,
 * and 36 goes to 37 or 35.
 */
export function stepValue(value: number, step: number, direction: 1 | -1, min = 0): number {
  // The epsilon absorbs float error, so 82.4 / 0.1 counts as exactly 824.
  const steps = value / step
  const next = direction === 1 ? Math.floor(steps + 1e-9) + 1 : Math.ceil(steps - 1e-9) - 1
  return Math.max(min, Math.round(next * step * 100) / 100)
}
