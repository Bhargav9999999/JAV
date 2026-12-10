import { createClient } from '@/lib/supabase/server'

/**
 * Generate a Markdown representation of a research project for export.
 * PDF/DOCX generation happens client-side via jsPDF/docx libraries
 * to avoid serverless size limits.
 */
export async function buildResearchExportMarkdown(
  projectId: string,
  userId: string
): Promise<{ markdown: string; title: string } | null> {
  const supabase = await createClient()

  const [projectRes, reportsRes, verificationsRes] = await Promise.all([
    supabase.from('research_projects').select('*').eq('id', projectId).eq('user_id', userId).single(),
    supabase.from('research_reports').select('*').eq('research_project_id', projectId).eq('user_id', userId).order('version', { ascending: true }),
    supabase.from('verification_results').select('*').eq('research_project_id', projectId).eq('user_id', userId),
  ])

  const project = projectRes.data
  if (!project) return null

  const jarvisFinal = (reportsRes.data ?? []).filter((r) => r.agent_id === 'jarvis').sort((a, b) => b.version - a.version)[0]

  let md = `# ${project.title}\n\n`
  if (project.objective) md += `**Objective:** ${project.objective}\n\n`

  if (jarvisFinal) {
    if (jarvisFinal.executive_summary) md += `## Executive Summary\n\n${jarvisFinal.executive_summary}\n\n`
    if (jarvisFinal.detailed_findings) md += `## Detailed Findings\n\n${jarvisFinal.detailed_findings}\n\n`
    if (jarvisFinal.contradictory_evidence) md += `## Contradictory Evidence\n\n${jarvisFinal.contradictory_evidence}\n\n`
    if (jarvisFinal.uncertainties) md += `## Uncertainties\n\n${jarvisFinal.uncertainties}\n\n`
    if (jarvisFinal.conclusion) md += `## Conclusion\n\n${jarvisFinal.conclusion}\n\n`
  }

  const verifications = verificationsRes.data ?? []
  if (verifications.length > 0) {
    md += `## VERONA's Verification\n\n`
    for (const v of verifications) {
      md += `### ${v.claim}\n\n`
      md += `**Status:** ${v.status}${v.confidence !== null ? ` (confidence: ${Math.round(v.confidence * 100)}%)` : ''}\n\n`
      if (v.explanation) md += `${v.explanation}\n\n`
      if (v.claim_source_url) md += `**Source:** ${v.claim_source_url}\n\n`
    }
  }

  return { markdown: md, title: project.title }
}