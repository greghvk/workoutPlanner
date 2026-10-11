import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { routes } from './routes'
import { listenForInstallPrompt, requestPersistentStorage } from './ui/platform'
import './ui/styles/global.css'

listenForInstallPrompt()
void requestPersistentStorage()

const router = createBrowserRouter(routes)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
