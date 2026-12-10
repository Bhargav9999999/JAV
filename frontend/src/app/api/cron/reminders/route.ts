import { createClient as createServiceClient } from '@supabase/supabase-js'
import { sendPushToUser } from '@/backend/notifications/push'
import { NextResponse } from 'next/server'

export const maxDuration = 30
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const now = new Date().toISOString()

  const { data: dueReminders, error } = await supabase
    .from('reminders')
    .select('*, tasks(title)')
    .eq('sent', false)
    .lte('remind_at', now)
    .limit(20)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  if (!dueReminders || dueReminders.length === 0) {
    return NextResponse.json({ processed: 0 })
  }

  for (const reminder of dueReminders) {
    const taskTitle =
      (reminder.tasks as { title?: string } | null)?.title ?? 'Task'

    // Create in-app notification
    await supabase.from('notifications').insert({
      user_id: reminder.user_id,
      type: 'task_reminder',
      title: 'Task Reminder',
      body: taskTitle,
      link: '/tasks',
    })

    // Send push
    try {
      await sendPushToUser(reminder.user_id, {
        title: 'Task Reminder',
        body: taskTitle,
        link: '/tasks',
      })
    } catch (err) {
      console.error('Push failed for reminder', reminder.id, err)
    }

    await supabase
      .from('reminders')
      .update({ sent: true, sent_at: now })
      .eq('id', reminder.id)
  }

  return NextResponse.json({ processed: dueReminders.length })
}