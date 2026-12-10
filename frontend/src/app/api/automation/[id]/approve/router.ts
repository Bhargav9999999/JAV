import { createClient } from '@/lib/supabase/server'
import { executeApprovedJob } from '@/backend/automation/executor'
import { logAutomationAction } from '@/backend/automation/audit'
import { NextResponse } from 'next/server'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: { action?: unknown } = {}
  try {
    body = await request.json()
  } catch {
    // Body is optional — default to approve
  }

  const action = body.action === 'reject' ? 'reject' : 'approve'

  if (action === 'reject') {
    const { error } = await supabase
      .from('automation_jobs')
      .update({ status: 'rejected' })
      .eq('id', id)
      .eq('user_id', user.id)
      .eq('status', 'awaiting_approval')
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    await logAutomationAction(user.id, id, 'rejected')
    return NextResponse.json({ status: 'rejected' })
  }

  // Approve
  const { error: approveError } = await supabase
    .from('automation_jobs')
    .update({ status: 'approved', approved_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id)
    .eq('status', 'awaiting_approval')

  if (approveError) {
    return NextResponse.json({ error: approveError.message }, { status: 500 })
  }

  await logAutomationAction(user.id, id, 'approved')

  const result = await executeApprovedJob(id, user.id)

  return NextResponse.json({
    status: result.success ? 'completed' : 'failed',
    error: result.error,
    result: result.result,
  })
}