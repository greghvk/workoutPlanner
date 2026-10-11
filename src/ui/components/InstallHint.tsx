import { useSyncExternalStore } from 'react'
import { canPromptInstall, isIOS, promptInstall, subscribeInstallPrompt } from '../platform'
import { Button } from './Button'

/** How to install the app on this device, or a button where the browser can do it directly. */
export function InstallHint() {
  const canPrompt = useSyncExternalStore(subscribeInstallPrompt, canPromptInstall)
  if (canPrompt) {
    return (
      <Button variant="primary" block onClick={() => void promptInstall()}>
        Install app
      </Button>
    )
  }
  if (isIOS()) {
    return (
      <p>
        In Safari, tap <strong>Share</strong> (the square with an arrow), then{' '}
        <strong>Add to Home Screen</strong>. Open it from there and it works offline, full screen,
        and your data is safe from Safari’s clean-ups.
      </p>
    )
  }
  return (
    <p>
      Open your browser’s menu and choose <strong>Install app</strong> or{' '}
      <strong>Add to Home screen</strong>. Then open it from your home screen.
    </p>
  )
}
