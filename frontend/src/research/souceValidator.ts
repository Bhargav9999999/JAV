/**
 * VERONA's independent source check.
 * For each claim with a source URL, fetch the source and check whether
 * the claim's key terms actually appear in the source content.
 * This is deliberately mechanical — it does not "interpret" the claim.
 * It reports what the source contains, and VERONA's LLM call then
 * reasons over these findings.
 */

export interface SourceCheckResult {
  claim: string
  sourceUrl: string
  accessible: boolean
  contentSnippet: string | null
  keyTermsFound: string[]
  keyTermsMissing: string[]
  error: string | null
}

/**
 * Extract meaningful terms from a claim for matching.
 * Filters out common stopwords and very short words.
 */
function extractKeyTerms(claim: string): string[] {
  const stopwords = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been',
    'has', 'have', 'had', 'do', 'does', 'did', 'will', 'would',
    'could', 'should', 'may', 'might', 'can', 'this', 'that',
    'these', 'those', 'with', 'from', 'into', 'for', 'and', 'or',
    'but', 'not', 'no', 'of', 'to', 'in', 'on', 'at', 'by',
  ])

  return claim
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !stopwords.has(w))
    .slice(0, 10) // cap term count to avoid over-matching
}

export async function checkSource(
  claim: string,
  sourceUrl: string
): Promise<SourceCheckResult> {
  const keyTerms = extractKeyTerms(claim)

  const result: SourceCheckResult = {
    claim,
    sourceUrl,
    accessible: false,
    contentSnippet: null,
    keyTermsFound: [],
    keyTermsMissing: [],
    error: null,
  }

  if (keyTerms.length === 0) {
    result.error = 'No meaningful terms to check in claim'
    return result
  }

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15_000)

    const response = await fetch(sourceUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; JarvisVerona/1.0; Research Verification)',
        Accept: 'text/html,application/xhtml+xml',
      },
    })

    clearTimeout(timeout)

    if (!response.ok) {
      result.error = `HTTP ${response.status}`
      return result
    }

    const html = await response.text()

    // Strip scripts/styles, then tags
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .toLowerCase()

    result.accessible = true
    result.contentSnippet = text.slice(0, 2000)

    const found: string[] = []
    const missing: string[] = []

    for (const term of keyTerms) {
      if (text.includes(term)) {
        found.push(term)
      } else {
        missing.push(term)
      }
    }

    result.keyTermsFound = found
    result.keyTermsMissing = missing

    return result
  } catch (error) {
    result.error =
      error instanceof Error ? error.message : 'Unknown fetch error'
    return result
  }
}