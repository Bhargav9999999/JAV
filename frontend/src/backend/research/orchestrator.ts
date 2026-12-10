import { geminiProvider } from '@/backend/ai/gemini'
import { jarvisConfig } from '@/backend/agents/jarvis/config'
import { veronaConfig } from '@/backend/agents/verona/config'
import { multiQuerySearch } from './search'
import { extractClaims } from './claimExtractor'
import { checkSource } from './sourceValidator'
import {
  updateProjectStatus,
  saveResearchReport,
  saveVerificationResult,
} from '@/backend/database/queries/research'
import { saveAgentMessage } from '@/backend/database/queries/agentMessages'
import type { ChatMessage } from '@/types/agent'

const JARVIS_RESEARCH_PROMPT = `You are conducting research on the following topic. Search results have been provided below. Your task:

1. Analyse the search results critically.
2. Produce a structured research report with:
   - A clear title
   - Executive summary (2-3 sentences)
   - Detailed findings organised by theme
   - Supporting evidence with specific source URLs
   - Contradictory evidence or disagreements between sources
   - Uncertainties (what remains unclear or unverified)
   - A conclusion

3. CRITICALLY: At the end of your response, output a JSON block wrapped in \`\`\`json ... \`\`\` containing an array of claims. Each claim must have:
   - "claim": a specific factual assertion you are making
   - "source_url": the exact URL from the search results that supports this claim (or null if you cannot attribute it)
   - "source_title": the title of that source

Format:
\`\`\`json
{
  "claims": [
    {"claim": "...", "source_url": "...", "source_title": "..."}
  ]
}
\`\`\`

Rules:
- Never invent a source URL. If you cannot attribute a claim to a specific search result, set source_url to null.
- If the search results do not support a claim, do not make the claim.
- Be explicit about what is uncertain.`

const VERONA_VERIFICATION_PROMPT = `You are VERONA, an independent verification examiner. You have been given a set of claims produced by JARVIS, along with the results of your own independent source checks.

For EACH claim, you must determine:
- status: "supported", "unsupported", "incorrect", "needs_investigation", or "unverifiable"
- confidence: a number between 0 and 1
- explanation: a clear explanation of your reasoning

You have access to:
1. The claim text
2. The source URL JARVIS cited (if any)
3. The result of your own fetch of that source: was it accessible? did it contain the key terms from the claim? what was missing?

You must NOT simply trust JARVIS. Base your conclusion on what your source check actually found. If the source was inaccessible, status is "unverifiable". If the source was accessible but the key terms are missing, status is "unsupported" or "incorrect" depending on whether the source contradicts the claim.

Output a JSON block wrapped in \`\`\`json ... \`\`\` containing an array:
\`\`\`json
{
  "verifications": [
    {
      "claim": "...",
      "status": "...",
      "confidence": 0.85,
      "explanation": "...",
      "supporting_sources": [{"url": "..."}],
      "contradictory_sources": [{"url": "..."}]
    }
  ]
}
\`\`\`

If your source check found the claim's key terms in the source, that is evidence of support. If the source was inaccessible or the terms were absent, say so explicitly. Never claim you verified something you could not access.`

interface ProcessOptions {
  projectId: string
  userId: string
  title: string
  objective: string
  maxRounds: number
}

export async function processResearchJob(
  options: ProcessOptions
): Promise<void> {
  const { projectId, userId, title, objective, maxRounds } = options

  try {
    // =====================================================================
    // STEP 1: JARVIS RESEARCH
    // =====================================================================
    await updateProjectStatus(projectId, userId, 'jarvis_researching')

    // Generate search queries from the topic
    const queries = [
      objective,
      `${objective} evidence`,
      `${objective} criticism`,
      `${objective} latest research`,
    ]

    const searchResults = await multiQuerySearch(queries, 4)

    // Build a single context block from all search results
    let searchContext = ''
    let sourceIndex = 0
    for (const [query, results] of searchResults) {
      searchContext += `\n### Query: ${query}\n`
      for (const r of results) {
        sourceIndex++
        searchContext += `\n[Source ${sourceIndex}] ${r.title}\nURL: ${r.url}\nSnippet: ${r.content}\n`
      }
    }

    if (sourceIndex === 0) {
      await updateProjectStatus(
        projectId,
        userId,
        'failed',
        'All search queries returned no results. Tavily may be rate-limited or the query may be too narrow.'
      )
      return
    }

    // Call JARVIS to synthesise
    const jarvisMessages: ChatMessage[] = [
      {
        id: '1',
        role: 'user',
        content: `Research topic: ${objective}\n\nSearch results:\n${searchContext}\n\nProduce your research report now, following the format instructions.`,
        createdAt: new Date().toISOString(),
      },
    ]

    let jarvisOutput = ''
    const jarvisStream = geminiProvider.streamChat({
      agent: jarvisConfig,
      messages: jarvisMessages,
      mode: 'research',
    })

    for await (const chunk of jarvisStream) {
      if (chunk.done) break
      jarvisOutput += chunk.text
    }

    if (!jarvisOutput.trim()) {
      await updateProjectStatus(
        projectId,
        userId,
        'failed',
        'JARVIS returned an empty research report.'
      )
      return
    }

    // Save JARVIS's report (version 1)
    const reportMatch = jarvisOutput.match(/^#?\s*(.+)$/m)
    const reportTitle = reportMatch ? reportMatch[1].trim() : title

    await saveResearchReport(projectId, userId, 'jarvis', 1, {
      title: reportTitle,
      executiveSummary: extractSection(jarvisOutput, 'Executive Summary') ?? '',
      detailedFindings:
        extractSection(jarvisOutput, 'Detailed Findings') ?? jarvisOutput,
      contradictoryEvidence:
        extractSection(jarvisOutput, 'Contradictory Evidence') ?? undefined,
      uncertainties: extractSection(jarvisOutput, 'Uncertainties') ?? undefined,
      conclusion: extractSection(jarvisOutput, 'Conclusion') ?? '',
      isFinal: false,
    })

    await saveAgentMessage(
      userId,
      projectId,
      'jarvis',
      'verona',
      'finding',
      jarvisOutput
    )

    // =====================================================================
    // STEP 2: VERONA INDEPENDENT VERIFICATION
    // =====================================================================
    await updateProjectStatus(projectId, userId, 'verona_verifying')

    const claims = extractClaims(jarvisOutput)

    if (claims.length === 0) {
      await updateProjectStatus(
        projectId,
        userId,
        'failed',
        'JARVIS produced a report but did not include a parseable claims block. VERONA cannot verify without claims.'
      )
      return
    }

    // VERONA independently checks each source
    const sourceChecks = await Promise.all(
      claims
        .filter((c) => c.source_url)
        .map((c) => checkSource(c.claim, c.source_url!))
    )

    // Build the verification context
    let verificationContext = `Claims to verify:\n\n`
    for (let i = 0; i < claims.length; i++) {
      const claim = claims[i]
      const check = sourceChecks.find((sc) => sc.claim === claim.claim)

      verificationContext += `Claim ${i + 1}: ${claim.claim}\n`
      if (claim.source_url) {
        verificationContext += `JARVIS cited: ${claim.source_url}\n`
        if (check) {
          verificationContext += `Your source check: accessible=${check.accessible}, `
          verificationContext += `terms_found=[${check.keyTermsFound.join(', ')}], `
          verificationContext += `terms_missing=[${check.keyTermsMissing.join(', ')}]\n`
          if (check.contentSnippet) {
            verificationContext += `Source content preview: ${check.contentSnippet.slice(0, 500)}...\n`
          }
        }
      } else {
        verificationContext += `JARVIS provided no source URL for this claim.\n`
      }
      verificationContext += `\n`
    }

    const veronaMessages: ChatMessage[] = [
      {
        id: '1',
        role: 'user',
        content: `${verificationContext}\n\nExamine each claim independently. Output your verification JSON now.`,
        createdAt: new Date().toISOString(),
      },
    ]

    let veronaOutput = ''
    const veronaStream = geminiProvider.streamChat({
      agent: veronaConfig,
      messages: veronaMessages,
      mode: 'research',
    })

    for await (const chunk of veronaStream) {
      if (chunk.done) break
      veronaOutput += chunk.text
    }

    // Parse VERONA's verifications
    const veronaJsonMatch = veronaOutput.match(/```json\s*([\s\S]*?)\s*```/)
    let verifications: Array<{
      claim: string
      status: string
      confidence: number
      explanation: string
      supporting_sources: Array<{ url: string }>
      contradictory_sources: Array<{ url: string }>
    }> = []

    if (veronaJsonMatch) {
      try {
        const parsed = JSON.parse(veronaJsonMatch[1])
        if (Array.isArray(parsed.verifications)) {
          verifications = parsed.verifications
        }
      } catch {
        // Parse failed
      }
    }

    if (verifications.length === 0) {
      await updateProjectStatus(
        projectId,
        userId,
        'failed',
        'VERONA did not return parseable verification results.'
      )
      return
    }

    for (const v of verifications) {
      await saveVerificationResult(projectId, userId, {
        claim: v.claim,
        claimSourceUrl:
          claims.find((c) => c.claim === v.claim)?.source_url ?? null,
        status: v.status,
        confidence: v.confidence,
        explanation: v.explanation,
        supportingSources: v.supporting_sources ?? [],
        contradictorySources: v.contradictory_sources ?? [],
      })
    }

    await saveAgentMessage(
      userId,
      projectId,
      'verona',
      'jarvis',
      'verification',
      veronaOutput
    )

    // =====================================================================
    // STEP 3: JARVIS REVISION (if VERONA found issues)
    // =====================================================================
    const hasIssues = verifications.some(
      (v) => v.status !== 'supported'
    )

    if (hasIssues && maxRounds > 1) {
      await updateProjectStatus(projectId, userId, 'jarvis_revision')

      const revisionMessages: ChatMessage[] = [
        {
          id: '1',
          role: 'user',
          content: `Your research report has been independently examined by VERONA. Here are her findings:\n\n${veronaOutput}\n\nYour original report:\n\n${jarvisOutput}\n\nProduce a FINAL revised report. Acknowledge valid corrections, provide additional evidence where you disagree, and be honest about what remains uncertain. Output only the final report text.`,
          createdAt: new Date().toISOString(),
        },
      ]

      let revisedOutput = ''
      const revisionStream = geminiProvider.streamChat({
        agent: jarvisConfig,
        messages: revisionMessages,
        mode: 'research',
      })

      for await (const chunk of revisionStream) {
        if (chunk.done) break
        revisedOutput += chunk.text
      }

      if (revisedOutput.trim()) {
        await saveResearchReport(projectId, userId, 'jarvis', 2, {
          title: reportTitle,
          executiveSummary:
            extractSection(revisedOutput, 'Executive Summary') ?? '',
          detailedFindings:
            extractSection(revisedOutput, 'Detailed Findings') ?? revisedOutput,
          contradictoryEvidence:
            extractSection(revisedOutput, 'Contradictory Evidence') ??
            undefined,
          uncertainties:
            extractSection(revisedOutput, 'Uncertainties') ?? undefined,
          conclusion: extractSection(revisedOutput, 'Conclusion') ?? '',
          isFinal: true,
        })

        await saveAgentMessage(
          userId,
          projectId,
          'jarvis',
          'verona',
          'final',
          revisedOutput
        )
      }
    } else {
      // No issues found, mark version 1 as final
      // (Or maxRounds was 1)
    }

    // =====================================================================
    // STEP 4: COMPLETE
    // =====================================================================
    await updateProjectStatus(projectId, userId, 'complete')
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown research error'
    await updateProjectStatus(projectId, userId, 'failed', message)
    console.error('Research job failed:', error)
  }
}

/**
 * Extract a section from a markdown report by heading name.
 * Case-insensitive, matches `## Executive Summary` or `**Executive Summary**`.
 */
function extractSection(
  text: string,
  sectionName: string
): string | null {
  const patterns = [
    new RegExp(
      `#{1,3}\\s*${sectionName}[\\s\\S]*?(?=#{1,3}\\s|$)`,
      'i'
    ),
    new RegExp(
      `\\*\\*${sectionName}\\*\\*[\\s\\S]*?(?=\\n\\*\\*|$)`,
      'i'
    ),
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) {
      return match[0].replace(/^#{1,3}\s*/, '').replace(/\*\*/g, '').trim()
    }
  }

  return null
}