import { createClient } from '@/lib/supabase/server'
import { generateEmbedding } from './embeddings'

/**
 * Check if a memory entry is a semantic duplicate of an existing one.
 * Returns the existing entry id if duplicate, null otherwise.
 */
export async function findDuplicate(
  userId: string,
  content: string,
  threshold: number = 0.92
): Promise<string | null> {
  const embedding = await generateEmbedding(content)
  if (!embedding) return null

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('search_memory', {
    p_user_id: userId,
    p_embedding: embedding as unknown as string,
    p_match_threshold: threshold,
    p_match_count: 1,
  })

  if (error || !data || data.length === 0) return null

  return (data[0] as { id: string }).id
}