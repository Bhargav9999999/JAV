import { createClient } from '@/lib/supabase/server'

export async function logAutomationAction(
  userId: string,
  jobId: string,
  action: string,
  details: Record<string, unknown> = {}
): Promise<void> {
  const supabase = await createClient()
  await supabase.from('automation_logs').insert({
    user_id: userId,
    automation_job_id: jobId,
    action,
    details,
  })
}