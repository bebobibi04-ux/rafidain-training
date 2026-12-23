/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: { url: string; revision: string | null }[] }

// The whole app is saved on the device, so it opens without a network.
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
const appPage = createHandlerBoundToURL('index.html')
self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') event.respondWith(appPage({ event, request: event.request, url: new URL(event.request.url) }))
})

// A new version waits until the user presses Update, so a session is never interrupted.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting()
})

self.addEventListener('push', (event) => {
  const { title, body } = event.data?.json() ?? {}
  event.waitUntil(
    self.registration.showNotification(title ?? 'Rafidain Training', {
      body,
      icon: 'icon-192.png',
      badge: 'badge-96.png'
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((open) => {
      const client = open[0]
      return client ? client.focus() : self.clients.openWindow(self.registration.scope)
    })
  )
})
