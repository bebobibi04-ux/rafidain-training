// Run by .github/workflows/daily.yml. Keeps the free database awake, and sends a test notification
// when the job is started by hand.
// The log of this job is PUBLIC. Never print addresses, keys, device details or error bodies here.
import { createECDH } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'
import { sendNotification, setVapidDetails } from 'web-push'

const config = JSON.parse(await readFile(new URL('../src/config.json', import.meta.url), 'utf8'))
const secretKey = process.env.SUPABASE_SECRET_KEY?.trim()
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY?.trim()
const sendTest = process.env.SEND_TEST === 'true'

if (!config.supabaseUrl || !secretKey) {
  console.log('Supabase is not set up yet (config.json or the secret SUPABASE_SECRET_KEY is missing).')
  process.exit(sendTest ? 1 : 0)
}

const supabase = createClient(config.supabaseUrl, secretKey, { auth: { persistSession: false } })

const ping = await supabase.from('heartbeat').upsert({ id: 1, at: new Date().toISOString() })
if (ping.error) fail('The database did not answer the ping', ping)
console.log('Ping: the database is awake.')

if (sendTest) await sendTestNotification()

async function sendTestNotification() {
  if (!vapidPrivateKey) fail('The secret VAPID_PRIVATE_KEY is missing')
  if (publicKeyOf(vapidPrivateKey) !== config.vapidPublicKey) {
    fail('VAPID_PRIVATE_KEY does not belong to vapidPublicKey in config.json. Make both keys again, together')
  }
  setVapidDetails('https://github.com/bebobibi04-ux/rafidain-training', config.vapidPublicKey, vapidPrivateKey)

  const devices = await supabase.from('push_subscriptions').select('endpoint, subscription')
  if (devices.error) fail('Could not read the devices', devices)
  if (!devices.data.length) fail('No device has turned on notifications yet')

  const message = JSON.stringify({ title: 'Rafidain Training', body: 'Test 4 works. This was sent while the app was closed.' })
  let sent = 0
  for (const { endpoint, subscription } of devices.data) {
    try {
      await sendNotification(subscription, message, { TTL: 3600, urgency: 'high' })
      sent++
    } catch (e) {
      console.log(`One device was not reached (status ${e.statusCode ?? 'unknown'}).`)
      // 404 and 410 mean that the device has turned notifications off for good.
      if (e.statusCode === 404 || e.statusCode === 410) {
        await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint)
      }
    }
  }
  console.log(`Sent to ${sent} of ${devices.data.length} devices.`)
  if (!sent) process.exit(1)
}

function publicKeyOf(privateKey) {
  const ecdh = createECDH('prime256v1')
  ecdh.setPrivateKey(Buffer.from(privateKey, 'base64url'))
  return ecdh.getPublicKey().toString('base64url')
}

function fail(what, result) {
  console.log(`${what}${result ? ` (status ${result.status}, code ${result.error.code ?? 'none'})` : ''}.`)
  process.exit(1)
}
