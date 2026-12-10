import webpush from 'web-push'
import { createClient } from '@/lib/supabase/server'

let configured = false

function configure() {
  if (configured) return
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  const subject = process.env.VAPID_SUBJECT

  if (!publicKey || !privateKey || !subject) {
    throw new Error('VAPID keys not configured')
  }

  webpush.setVapidDetails(subject, publicKey, privateKey)
  configured = true
}

export async function sendPushToUser(
  userId: string,
  payload: { title: string; body: string; link?: string }
): Promise<void> {
  configure()

  const supabase = await createClient()
  const { data: subscriptions } = await supabase
    .from('push_subscriptions')
    .select('*')
    .eq('user_id', userId)

  if (!subscriptions || subscriptions.length === 0) return

  for (const sub of subscriptions) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        JSON.stringify(payload)
      )
    } catch (error) {
      // If subscription is expired (410), delete it
      if (error instanceof Error && error.message.includes('410')) {
        await supabase
          .from('push_subscriptions')
          .delete()
          .eq('id', sub.id)
      }
      console.error('Push send failed:', error)
    }
  }
}