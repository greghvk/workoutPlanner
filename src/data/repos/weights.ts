import { isLocalDate, toLocalDate } from '../../domain/dates'
import type { LocalDate, WeightEntry } from '../../domain/model'
import { db } from '../db'
import { ValidationError } from '../errors'
import { kilograms } from '../validate'

/** Records the weight for a day, replacing any earlier entry for that day. */
export async function logWeight(date: LocalDate, weightKg: number): Promise<WeightEntry> {
  if (!isLocalDate(date)) throw new ValidationError('Pick a valid date')
  if (date > toLocalDate()) throw new ValidationError('You can’t log weight for a future date')
  const entry: WeightEntry = {
    date,
    weightKg: kilograms(weightKg, 'Weight', 20, 400),
    updatedAt: Date.now(),
  }
  await db.weights.put(entry)
  return entry
}

export async function getWeight(date: LocalDate): Promise<WeightEntry | undefined> {
  return db.weights.get(date)
}

export async function deleteWeight(date: LocalDate): Promise<void> {
  await db.weights.delete(date)
}

/** Entries oldest first, optionally limited to `from`..`to` inclusive. */
export async function listWeights({ from, to }: { from?: LocalDate; to?: LocalDate } = {}): Promise<
  WeightEntry[]
> {
  return db.weights
    .where('date')
    .between(from ?? '0000-00-00', to ?? '9999-99-99', true, true)
    .toArray()
}
