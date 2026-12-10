interface TavilySearchParams {
  query: string
  maxResults?: number
  searchDepth?: 'basic' | 'advanced'
  includeDomains?: string[]
  excludeDomains?: string[]
}

interface TavilyResult {
  title: string
  url: string
  content: string
  score: number
  published_date?: string
}

interface TavilyResponse {
  query: string
  results: TavilyResult[]
  response_time: number
}

const TAVILY_API_URL = 'https://api.tavily.com/search'

export async function tavilySearch(
  params: TavilySearchParams
): Promise<TavilyResponse> {
  const apiKey = process.env.TAVILY_API_KEY

  if (!apiKey) {
    throw new Error('TAVILY_API_KEY is not configured')
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 30_000)

  try {
    const response = await fetch(TAVILY_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        query: params.query,
        max_results: params.maxResults ?? 5,
        search_depth: params.searchDepth ?? 'advanced',
        include_raw_content: false,
        include_answer: false,
        ...(params.includeDomains && { include_domains: params.includeDomains }),
        ...(params.excludeDomains && { exclude_domains: params.excludeDomains }),
      }),
      signal: controller.signal,
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Tavily API error (${response.status}): ${errorText}`)
    }

    const data = (await response.json()) as TavilyResponse
    return data
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * Run multiple queries for research. JARVIS uses this to gather evidence
 * from multiple angles. Advanced depth costs 2 credits per query.
 */
export async function multiQuerySearch(
  queries: string[],
  maxResultsPerQuery: number = 4
): Promise<Map<string, TavilyResult[]>> {
  const results = new Map<string, TavilyResult[]>()

  for (const query of queries) {
    try {
      const response = await tavilySearch({
        query,
        maxResults: maxResultsPerQuery,
        searchDepth: 'advanced',
      })
      results.set(query, response.results)
    } catch (error) {
      // One failed query should not kill the whole research job
      results.set(query, [])
      console.error(`Tavily search failed for "${query}":`, error)
    }
  }

  return results
}

export type { TavilyResult }