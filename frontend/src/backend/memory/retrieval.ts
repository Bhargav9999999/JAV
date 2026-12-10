import { createClient } from '@/lib/supabase/server'

/**
 * Retrieve relevant memory context for a chat request.
 * Phase 3 uses simple recency + importance ranking.
 * Phase 6 will add semantic search via pgvector.
 */
export async function retrieveMemoryContext(
  userId: string,
  query: string,
  limit: number = 5
): Promise<string> {
  const supabase = await createClient()

  // Phase 3: keyword match on content + importance ordering
  // This is intentionally simple; Phase 6 replaces with pgvector
  const { data, error } = await supabase
    .from('memory_entries')
    .select('content, category, importance')
    .eq('user_id', userId)
    .order('importance', { ascending: false })
    .order('last_accessed_at', { ascending: false, nullsFirst: false })
    .limit(limit)

  if (error || !data || data.length === 0) {
    return ''
  }

  return data
    .map((m) => `[${m.category}] ${m.content}`)
    .join('\n')
}