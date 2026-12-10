import { createClient } from '@/lib/supabase/server'
import { AUTOMATION_TOOLS } from './tools'
import { logAutomationAction } from './audit'

/**
 * Execute an approved automation job.
 * Verifies: job exists, belongs to user, status is 'approved', tool is whitelisted.
 */
export async function executeApprovedJob(
  jobId: string,
  userId: string
): Promise<{ success: boolean; error?: string; result?: unknown }> {
  const supabase = await createClient()

  const { data: job, error: fetchError } = await supabase
    .from('automation_jobs')
    .select('*')
    .eq('id', jobId)
    .eq('user_id', userId)
    .single()

  if (fetchError || !job) {
    return { success: false, error: 'Job not found' }
  }

  if (job.status !== 'approved') {
    return {
      success: false,
      error: `Job status is "${job.status}", expected "approved"`,
    }
  }

  const tool = AUTOMATION_TOOLS[job.tool_name]
  if (!tool) {
    await supabase
      .from('automation_jobs')
      .update({
        status: 'failed',
        error_message: `Unknown tool: ${job.tool_name}`,
      })
      .eq('id', jobId)
    return { success: false, error: 'Tool not whitelisted' }
  }

  // Mark as executing
  await supabase
    .from('automation_jobs')
    .update({ status: 'executing', executed_at: new Date().toISOString() })
    .eq('id', jobId)

  await logAutomationAction(userId, jobId, 'execution_started', {
    tool: job.tool_name,
  })

  try {
    const result = await tool.execute(
      userId,
      job.parameters as Record<string, unknown>
    )

    if (result.success) {
      await supabase
        .from('automation_jobs')
        .update({ status: 'completed', result: result.result ?? null })
        .eq('id', jobId)
      await logAutomationAction(userId, jobId, 'execution_completed', {
        result: result.result,
      })
      return { success: true, result: result.result }
    } else {
      await supabase
        .from('automation_jobs')
        .update({ status: 'failed', error_message: result.error })
        .eq('id', jobId)
      await logAutomationAction(userId, jobId, 'execution_failed', {
        error: result.error,
      })
      return { success: false, error: result.error }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    await supabase
      .from('automation_jobs')
      .update({ status: 'failed', error_message: message })
      .eq('id', jobId)
    await logAutomationAction(userId, jobId, 'execution_error', {
      error: message,
    })
    return { success: false, error: message }
  }
}