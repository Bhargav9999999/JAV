import { createClient } from '@/lib/supabase/server'
import { generateEmbedding } from './embeddings'

/**
 * Retrieve semantically relevant memory context using pgvector.
 * Falls back to recency+importance ranking if embedding fails.
 */
export async function retrieveMemoryContext(
  userId: string,
  query: string,
  limit: number = 5
): Promise<string> {
  const supabase = await createClient()

  // Try semantic search first
  const embedding = await generateEmbedding(query)

  if (embedding) {
    const { data, error } = await supabase.rpc('search_memory', {
      p_user_id: userId,
      p_embedding: embedding as unknown as string,
      p_match_threshold: 0.65,
      p_match_count: limit,
    })

    if (!error && data && data.length > 0) {
      // Update access stats
      const ids = data.map((m: { id: string }) => m.id)
      await supabase
        .from('memory_entries')
        .update({
          last_accessed_at: new Date().toISOString(),
        })
        .in('id', ids)

      return data
        .map(
          (m: { category: string; content: string; similarity: number }) =>
            `[${m.category}] ${m.content}`
        )
        .join('\n')
    }
  }

  // Fallback: recency + importance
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