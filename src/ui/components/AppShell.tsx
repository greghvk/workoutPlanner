import { Outlet } from 'react-router'
import styles from './AppShell.module.css'

export function AppShell() {
  return (
    <main className={styles.shell}>
      <Outlet />
    </main>
  )
}
