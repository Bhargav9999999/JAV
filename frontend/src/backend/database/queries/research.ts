import { createClient } from '@/lib/supabase/server'

export async function createResearchProject(
  userId: string,
  title: string,
  objective: string,
  maxRounds: number = 2
) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('research_projects')
    .insert({
      user_id: userId,
      title,
      objective,
      status: 'pending',
      max_discussion_rounds: maxRounds,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateProjectStatus(
  projectId: string,
  userId: string,
  status: string,
  errorMessage?: string
) {
  const supabase = await createClient()

  const updates: Record<string, unknown> = { status }
  if (errorMessage) updates.error_message = errorMessage
  if (status === 'complete' || status === 'failed') {
    updates.completed_at = new Date().toISOString()
  }
  if (status === 'jarvis_researching' || status === 'verona_verifying') {
    updates.started_at = new Date().toISOString()
  }

  const { error } = await supabase
    .from('research_projects')
    .update(updates)
    .eq('id', projectId)
    .eq('user_id', userId)

  if (error) throw error
}

export async function saveResearchReport(
  projectId: string,
  userId: string,
  agentId: 'jarvis' | 'verona',
  version: number,
  report: {
    title: string
    executiveSummary: string
    detailedFindings: string
    contradictoryEvidence?: string
    uncertainties?: string
    conclusion: string
    isFinal: boolean
  }
) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('research_reports')
    .insert({
      research_project_id: projectId,
      user_id: userId,
      agent_id: agentId,
      version,
      title: report.title,
      executive_summary: report.executiveSummary,
      detailed_findings: report.detailedFindings,
      contradictory_evidence: report.contradictoryEvidence ?? null,
      uncertainties: report.uncertainties ?? null,
      conclusion: report.conclusion,
      is_final: report.isFinal,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function saveVerificationResult(
  projectId: string,
  userId: string,
  result: {
    claim: string
    claimSourceUrl: string | null
    status: string
    confidence: number | null
    explanation: string
    supportingSources: Array<{ url: string; title?: string }>
    contradictorySources: Array<{ url: string; title?: string }>
  }
) {
  const supabase = await createClient()

  const { error } = await supabase.from('verification_results').insert({
    research_project_id: projectId,
    user_id: userId,
    claim: result.claim,
    claim_source_url: result.claimSourceUrl,
    status: result.status,
    confidence: result.confidence,
    explanation: result.explanation,
    supporting_sources: result.supportingSources,
    contradictory_sources: result.contradictorySources,
  })

  if (error) throw error
}

export async function getResearchJobState(
  projectId: string,
  userId: string
) {
  const supabase = await createClient()

  const [projectRes, reportsRes, verificationsRes, messagesRes] =
    await Promise.all([
      supabase
        .from('research_projects')
        .select('*')
        .eq('id', projectId)
        .eq('user_id', userId)
        .single(),
      supabase
        .from('research_reports')
        .select('*')
        .eq('research_project_id', projectId)
        .eq('user_id', userId)
        .order('version', { ascending: true }),
      supabase
        .from('verification_results')
        .select('*')
        .eq('research_project_id', projectId)
        .eq('user_id', userId),
      supabase
        .from('agent_messages')
        .select('*')
        .eq('research_project_id', projectId)
        .eq('user_id', userId)
        .order('created_at', { ascending: true }),
    ])

  return {
    project: projectRes.data,
    reports: reportsRes.data ?? [],
    verifications: verificationsRes.data ?? [],
    agentMessages: messagesRes.data ?? [],
  }
}