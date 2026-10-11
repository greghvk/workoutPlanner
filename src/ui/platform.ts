/** Browser and device capabilities the app adapts to. */

/** Running as an installed app (from the home screen) rather than in a browser tab. */
export function isStandalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function isIOS(): boolean {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

/** Asks the browser not to evict our data under storage pressure. Returns whether it's granted. */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (await navigator.storage?.persisted?.()) return true
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}

export async function storageStatus(): Promise<{ persisted: boolean; usedBytes?: number }> {
  try {
    const [persisted, estimate] = await Promise.all([
      navigator.storage?.persisted?.() ?? Promise.resolve(false),
      navigator.storage?.estimate?.(),
    ])
    return { persisted, usedBytes: estimate?.usage }
  } catch {
    return { persisted: false }
  }
}

// Chrome on Android offers its own install prompt; we keep the event to show it on demand.
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> }
let installPrompt: InstallPromptEvent | undefined
const listeners = new Set<() => void>()

export function listenForInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    installPrompt = event as InstallPromptEvent
    listeners.forEach((l) => l())
  })
  window.addEventListener('appinstalled', () => {
    installPrompt = undefined
    listeners.forEach((l) => l())
  })
}

export function subscribeInstallPrompt(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function canPromptInstall(): boolean {
  return installPrompt !== undefined
}

export async function promptInstall(): Promise<void> {
  const prompt = installPrompt
  installPrompt = undefined
  listeners.forEach((l) => l())
  await prompt?.prompt()
}

/**
 * Hands a file to the user: the share sheet on phones (where "Save to Files" lives), a download
 * elsewhere.
 */
export async function saveFile(file: File): Promise<void> {
  const coarse = window.matchMedia?.('(pointer: coarse)').matches
  if (coarse && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name })
      return
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') throw e
      // Sharing failed for another reason: fall back to a download.
    }
  }
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
