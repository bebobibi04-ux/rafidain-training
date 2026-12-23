export function deviceName(): string {
  const ua = navigator.userAgent
  if (/Android/.test(ua)) return 'Phone'
  if (/Windows/.test(ua)) return 'Windows computer'
  return 'Other device'
}

export const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches
