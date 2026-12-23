import config from '../config.json'
import { supabase } from './supabase'
import { deviceName } from './device'

export const pushSupported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const pushConfigured = Boolean(config.vapidPublicKey)

export async function enableNotifications(): Promise<'ok' | 'denied'> {
  if ((await Notification.requestPermission()) !== 'granted') return 'denied'
  const registration = await navigator.serviceWorker.ready
  const key = fromBase64Url(config.vapidPublicKey)
  let subscription = await registration.pushManager.getSubscription()
  if (subscription && !sameBytes(subscription.options.applicationServerKey, key)) {
    await subscription.unsubscribe()
    subscription = null
  }
  subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
  const { error } = await supabase!
    .from('push_subscriptions')
    .upsert({ endpoint: subscription.endpoint, subscription: subscription.toJSON(), device: deviceName() })
  if (error) throw error
  return 'ok'
}

/** Made in the browser so that the secret half never passes through the chat or the code. */
export async function createNotificationKeys() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const raw = await crypto.subtle.exportKey('raw', pair.publicKey)
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey)
  return { publicKey: toBase64Url(new Uint8Array(raw)), privateKey: jwk.d! }
}

function toBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
}

function sameBytes(a: ArrayBuffer | null, b: Uint8Array): boolean {
  if (!a || a.byteLength !== b.length) return false
  return new Uint8Array(a).every((byte, i) => byte === b[i])
}
