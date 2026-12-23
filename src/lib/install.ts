import { useSyncExternalStore } from 'react'

interface InstallEvent extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>
}

// Chrome offers the install once, early, so it is caught here before the screen is drawn.
let offer: InstallEvent | null = null
const listeners = new Set<() => void>()

function setOffer(next: InstallEvent | null) {
  offer = next
  listeners.forEach((l) => l())
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  setOffer(e as InstallEvent)
})
window.addEventListener('appinstalled', () => setOffer(null))

export function useInstallOffer() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => offer
  )
}

export async function install() {
  const current = offer
  setOffer(null)
  await current?.prompt()
}
