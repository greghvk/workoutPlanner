import { useEffect, type RefObject } from 'react'
import { isStandalone } from '../platform'

/** How close to the left edge a back swipe has to start. Other swipes should start further in. */
export const EDGE_SWIPE_PX = 24

const SLIDE_MS = 180

/**
 * Swipe right from the left edge to go back, like a native app. It does what the page's ← Back
 * link does (any link marked `data-back-link`), and the page follows the finger meanwhile.
 * Only in the installed app: Safari and Chrome tabs have their own back swipe.
 */
export function useSwipeBack(pageRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!isStandalone()) return
    const backLink = () => document.querySelector<HTMLAnchorElement>('a[data-back-link]')
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let start: { x: number; y: number; at: number } | undefined
    let dragging = false

    function move(x: number, animate: boolean, then?: () => void) {
      const page = pageRef.current
      if (!page) return
      page.style.transition = animate && !reducedMotion ? `transform ${SLIDE_MS}ms ease-out` : ''
      page.style.transform = x > 0 ? `translateX(${x}px)` : ''
      page.style.boxShadow = x > 0 ? '-0.5rem 0 1.5rem rgb(0 0 0 / 0.6)' : ''
      if (then) setTimeout(then, animate && !reducedMotion ? SLIDE_MS : 0)
    }

    function onStart(event: TouchEvent) {
      const touch = event.touches[0]
      dragging = false
      start =
        event.touches.length === 1 && touch.clientX <= EDGE_SWIPE_PX && backLink()
          ? { x: touch.clientX, y: touch.clientY, at: event.timeStamp }
          : undefined
    }

    function onMove(event: TouchEvent) {
      if (!start) return
      const touch = event.touches[0]
      const dx = touch.clientX - start.x
      const dy = touch.clientY - start.y
      if (!dragging) {
        // Mostly vertical: it's a scroll, leave it alone.
        if (Math.abs(dy) > 10 && Math.abs(dy) > dx) start = undefined
        if (!start || dx < 10) return
        dragging = true
      }
      event.preventDefault()
      move(Math.max(0, dx), false)
    }

    function onEnd(event: TouchEvent) {
      if (!start || !dragging) {
        start = undefined
        return
      }
      const dx = event.changedTouches[0].clientX - start.x
      const speed = dx / Math.max(1, event.timeStamp - start.at)
      start = undefined
      dragging = false
      if (dx > window.innerWidth / 3 || (dx > 40 && speed > 0.5)) {
        move(window.innerWidth, true, () => {
          backLink()?.click()
          move(0, false)
        })
      } else move(0, true)
    }

    function onCancel() {
      if (dragging) move(0, true)
      start = undefined
      dragging = false
    }

    document.addEventListener('touchstart', onStart, { passive: true })
    document.addEventListener('touchmove', onMove, { passive: false })
    document.addEventListener('touchend', onEnd)
    document.addEventListener('touchcancel', onCancel)
    return () => {
      document.removeEventListener('touchstart', onStart)
      document.removeEventListener('touchmove', onMove)
      document.removeEventListener('touchend', onEnd)
      document.removeEventListener('touchcancel', onCancel)
    }
  }, [pageRef])
}
