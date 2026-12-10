import { createClient } from '@supabase/supabase-js'
import { processResearchJob } from '@/backend/research/orchestrator'
import { NextResponse } from 'next/server'

export const maxDuration = 60
export const dynamic = 'force-dynamic'

/**
 * Vercel Cron endpoint. Picks up pending research jobs and processes them.
 * Protected by CRON_SECRET header check.
 */
export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Use service role to bypass RLS for job pickup
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data: pendingJobs, error } = await supabase
    .from('research_projects')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(2) // Process at most 2 jobs per cron invocation

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  if (!pendingJobs || pendingJobs.length === 0) {
    return NextResponse.json({ processed: 0 })
  }

  const results = []

  for (const job of pendingJobs) {
    // Mark as claimed immediately to prevent duplicate processing
    const { error: claimError } = await supabase
      .from('research_projects')
      .update({ status: 'jarvis_researching', started_at: new Date().toISOString() })
      .eq('id', job.id)
      .eq('status', 'pending') // optimistic lock

    if (claimError) {
      results.push({ id: job.id, status: 'claim_failed' })
      continue
    }

    try {
      await processResearchJob({
        projectId: job.id,
        userId: job.user_id,
        title: job.title,
        objective: job.objective ?? job.title,
        maxRounds: job.max_discussion_rounds ?? 2,
      })
      results.push({ id: job.id, status: 'processed' })
    } catch (err) {
      results.push({
        id: job.id,
        status: 'error',
        error: err instanceof Error ? err.message : 'Unknown',
      })
    }
  }

  return NextResponse.json({ processed: results.length, results })
}