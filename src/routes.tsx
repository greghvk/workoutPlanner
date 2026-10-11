import type { RouteObject } from 'react-router'
import { ExerciseHistoryPage } from './features/history/ExerciseHistoryPage'
import { HistoryPage } from './features/history/HistoryPage'
import { SessionDetailPage } from './features/history/SessionDetailPage'
import { HomePage } from './features/home/HomePage'
import { ActiveSessionPage } from './features/session/ActiveSessionPage'
import { StartSessionPage } from './features/session/StartSessionPage'
import { SettingsPage } from './features/settings/SettingsPage'
import { WeightPage } from './features/weight/WeightPage'
import { ExerciseEditPage } from './features/library/ExerciseEditPage'
import { ExerciseListPage } from './features/library/ExerciseListPage'
import { WorkoutEditPage } from './features/library/WorkoutEditPage'
import { WorkoutListPage } from './features/library/WorkoutListPage'
import { AppShell } from './ui/components/AppShell'
import { PlaceholderPage } from './ui/components/PlaceholderPage'

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/session/start', element: <StartSessionPage /> },
      { path: '/session/active', element: <ActiveSessionPage /> },
      { path: '/weight', element: <WeightPage /> },
      { path: '/history', element: <HistoryPage /> },
      { path: '/history/sessions/:id', element: <SessionDetailPage /> },
      { path: '/history/exercises/:id', element: <ExerciseHistoryPage /> },
      { path: '/library/exercises', element: <ExerciseListPage /> },
      { path: '/library/exercises/:id', element: <ExerciseEditPage /> },
      { path: '/library/workouts', element: <WorkoutListPage /> },
      { path: '/library/workouts/:id', element: <WorkoutEditPage /> },
      { path: '/settings', element: <SettingsPage /> },
      { path: '*', element: <PlaceholderPage title="Page not found" /> },
    ],
  },
]
