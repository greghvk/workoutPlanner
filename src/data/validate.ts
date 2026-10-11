import { ValidationError } from './errors'

export function cleanName(name: string, what: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ')
  if (trimmed === '') throw new ValidationError(`${what} needs a name`)
  if (trimmed.length > 60) throw new ValidationError(`${what} name is too long (60 characters max)`)
  return trimmed
}

export function cleanNotes(notes: string | undefined): string | undefined {
  const trimmed = notes?.trim()
  return trimmed ? trimmed : undefined
}

export function wholeNumber(value: number, label: string, min: number, max: number): number {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new ValidationError(`${label} must be a whole number from ${min} to ${max}`)
  }
  return value
}

/** Kilograms, rounded to 2 decimals (handles 1.25 kg plates). */
export function kilograms(value: number, label: string, min: number, max: number): number {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new ValidationError(`${label} must be between ${min} and ${max} kg`)
  }
  return Math.round(value * 100) / 100
}
