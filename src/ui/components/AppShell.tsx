import { useRef } from 'react'
import { Outlet } from 'react-router'
import { useSwipeBack } from '../hooks/useSwipeBack'
import styles from './AppShell.module.css'

export function AppShell() {
  const page = useRef<HTMLElement>(null)
  useSwipeBack(page)
  return (
    <main ref={page} className={styles.shell}>
      <Outlet />
    </main>
  )
}
