import { useEffect, useState } from 'react'

/**
 * Whether the element given to the returned ref is on screen. Assumes it is until told otherwise,
 * and where IntersectionObserver is missing.
 */
export function useInView<T extends Element>(): [(element: T | null) => void, boolean] {
  const [element, setElement] = useState<T | null>(null)
  const [inView, setInView] = useState(true)
  useEffect(() => {
    if (!element || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])
  return [setElement, inView]
}
