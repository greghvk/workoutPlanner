import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { routes } from './routes'

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
}

describe('routes', () => {
  it('renders the home page with its main actions', () => {
    renderAt('/')
    expect(screen.getByRole('link', { name: 'Start workout' })).toHaveAttribute(
      'href',
      '/session/start',
    )
    expect(screen.getByRole('link', { name: 'Log weight' })).toHaveAttribute('href', '/weight')
    expect(screen.getByRole('link', { name: 'History' })).toHaveAttribute('href', '/history')
  })

  it.each([
    ['/session/start', 'Start workout'],
    ['/weight', 'Weight'],
    ['/history/exercises/abc', 'Exercise progress'],
    ['/library/workouts/abc', 'Edit workout'],
    ['/settings', 'Settings'],
    ['/nope', 'Page not found'],
  ])('renders %s', (path, title) => {
    renderAt(path)
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument()
  })
})
