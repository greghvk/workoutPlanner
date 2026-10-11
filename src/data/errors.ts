/** Input the user can fix: the message is written to be shown to them as-is. */
export class ValidationError extends Error {
  name = 'ValidationError'
}

export class NotFoundError extends Error {
  name = 'NotFoundError'
}

export function requireFound<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new NotFoundError(`${what} not found`)
  return value
}
