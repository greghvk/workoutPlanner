import type { RouteObject } from 'react-router'
import { HomePage } from './features/home/HomePage'
import { AppShell } from './ui/components/AppShell'
import { PlaceholderPage } from './ui/components/PlaceholderPage'

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/session/start', element: <PlaceholderPage title="Start workout" /> },
      { path: '/session/active', element: <PlaceholderPage title="Workout" /> },
      { path: '/weight', element: <PlaceholderPage title="Weight" /> },
      { path: '/history', element: <PlaceholderPage title="History" /> },
      {
        path: '/history/sessions/:id',
        element: <PlaceholderPage title="Session" backTo="/history" />,
      },
      {
        path: '/history/exercises/:id',
        element: <PlaceholderPage title="Exercise progress" backTo="/history" />,
      },
      { path: '/library/exercises', element: <PlaceholderPage title="Exercises" /> },
      {
        path: '/library/exercises/:id',
        element: <PlaceholderPage title="Edit exercise" backTo="/library/exercises" />,
      },
      { path: '/library/workouts', element: <PlaceholderPage title="Workouts" /> },
      {
        path: '/library/workouts/:id',
        element: <PlaceholderPage title="Edit workout" backTo="/library/workouts" />,
      },
      { path: '/settings', element: <PlaceholderPage title="Settings" /> },
      { path: '*', element: <PlaceholderPage title="Page not found" /> },
    ],
  },
]
