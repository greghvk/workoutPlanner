import { useCallback, useState } from 'react'
import { NotFoundError, ValidationError } from '../../data/errors'

/**
 * Runs a data operation and keeps a user-facing error message for anything that fails.
 * Validation messages are shown as-is; anything unexpected gets a generic message.
 */
export function useAction() {
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)

  const run = useCallback(async <T>(action: () => Promise<T>): Promise<T | undefined> => {
    setPending(true)
    setError(undefined)
    try {
      return await action()
    } catch (e) {
      if (e instanceof ValidationError || e instanceof NotFoundError) setError(e.message)
      else {
        console.error(e)
        setError('Something went wrong saving that. Try again.')
      }
      return undefined
    } finally {
      setPending(false)
    }
  }, [])

  return { run, error, setError, pending }
}
