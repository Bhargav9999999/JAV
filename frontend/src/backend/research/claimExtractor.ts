import type { ResearchClaim } from '@/types/research'

/**
 * Parse JARVIS's structured research output into individual claims.
 * JARVIS is instructed to output a JSON block with claims. This parser
 * extracts it. If parsing fails, returns empty array — VERONA then has
 * nothing to verify, and the orchestrator marks the job as failed with
 * a clear error rather than letting VERONA hallucinate verification.
 */
export function extractClaims(jarvisOutput: string): ResearchClaim[] {
  // JARVIS is prompted to include a ```json block with claims
  const jsonBlockRegex = /```json\s*([\s\S]*?)\s*```/
  const match = jarvisOutput.match(jsonBlockRegex)

  if (!match) {
    return []
  }

  try {
    const parsed = JSON.parse(match[1])

    if (!Array.isArray(parsed.claims)) {
      return []
    }

    return parsed.claims
      .filter(
        (c: unknown): c is ResearchClaim =>
          typeof c === 'object' &&
          c !== null &&
          typeof (c as ResearchClaim).claim === 'string' &&
          (c as ResearchClaim).claim.trim().length > 0
      )
      .map((c: ResearchClaim) => ({
        claim: c.claim.trim(),
        source_url: c.source_url ?? null,
        source_title: c.source_title ?? null,
      }))
  } catch {
    return []
  }
}