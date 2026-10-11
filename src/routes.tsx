import type { RouteObject } from 'react-router'
import { HomePage } from './features/home/HomePage'
import { ActiveSessionPage } from './features/session/ActiveSessionPage'
import { StartSessionPage } from './features/session/StartSessionPage'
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
      { path: '/history', element: <PlaceholderPage title="History" /> },
      {
        path: '/history/sessions/:id',
        element: <PlaceholderPage title="Session" backTo="/history" />,
      },
      {
        path: '/history/exercises/:id',
        element: <PlaceholderPage title="Exercise progress" backTo="/history" />,
      },
      { path: '/library/exercises', element: <ExerciseListPage /> },
      { path: '/library/exercises/:id', element: <ExerciseEditPage /> },
      { path: '/library/workouts', element: <WorkoutListPage /> },
      { path: '/library/workouts/:id', element: <WorkoutEditPage /> },
      { path: '/settings', element: <PlaceholderPage title="Settings" /> },
      { path: '*', element: <PlaceholderPage title="Page not found" /> },
    ],
  },
]
