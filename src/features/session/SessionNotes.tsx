import { useEffect, useState } from 'react'
import { setSessionNotes } from '../../data/repos/sessions'
import type { Session } from '../../domain/model'
import { TextArea } from '../../ui/components/Field'

/** Free-text notes, saved automatically a moment after you stop typing. */
export function SessionNotes({ session }: { session: Session }) {
  const [text, setText] = useState(session.notes ?? '')

  useEffect(() => {
    if (text.trim() === (session.notes ?? '')) return
    const timer = setTimeout(() => void setSessionNotes(session.id, text), 600)
    return () => clearTimeout(timer)
  }, [text, session.id, session.notes])

  return (
    <TextArea
      label="Notes"
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        if (text.trim() !== (session.notes ?? '')) void setSessionNotes(session.id, text)
      }}
      placeholder="How did it feel? Anything to remember next time?"
    />
  )
}
