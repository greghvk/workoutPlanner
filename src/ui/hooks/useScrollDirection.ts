import { useEffect, useState } from 'react'

export type ScrollDirection = 'up' | 'down'

/**
 * Which way the page was last scrolled, ignoring movements under `threshold` px. Undefined until
 * the first scroll. The position is clamped to the page, so iOS rubber-banding at either end
 * doesn't count as a change of direction.
 */
export function useScrollDirection(threshold = 8): ScrollDirection | undefined {
  const [direction, setDirection] = useState<ScrollDirection>()
  useEffect(() => {
    const position = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      return Math.min(Math.max(window.scrollY, 0), Math.max(max, 0))
    }
    let last = position()
    function onScroll() {
      const y = position()
      if (Math.abs(y - last) < threshold) return
      setDirection(y > last ? 'down' : 'up')
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [threshold])
  return direction
}
