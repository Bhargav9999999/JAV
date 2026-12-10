import { createClient } from '@/lib/supabase/server'
import { geminiProvider } from '@/backend/ai/gemini'
import { jarvisConfig } from '@/backend/agents/jarvis/config'
import type { ChatMessage } from '@/types/agent'

/**
 * Summarize a conversation and store as a memory entry.
 * Called when a conversation exceeds a message threshold or on user request.
 */
export async function summarizeConversation(
  conversationId: string,
  userId: string
): Promise<void> {
  const supabase = await createClient()

  const { data: messages } = await supabase
    .from('messages')
    .select('role, content, created_at')
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)
    .order('created_at', { ascending: true })

  if (!messages || messages.length < 4) return

  const transcript = messages
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join('\n\n')

  const summaryMessages: ChatMessage[] = [
    {
      id: '1',
      role: 'user',
      content: `Summarize this conversation in 2-4 sentences. Focus on: what the user asked, what was concluded, any preferences or facts the user revealed about themselves, and any ongoing projects mentioned. Output only the summary, no preamble.\n\nConversation:\n${transcript}`,
      createdAt: new Date().toISOString(),
    },
  ]

  let summary = ''
  const stream = geminiProvider.streamChat({
    agent: jarvisConfig,
    messages: summaryMessages,
    mode: 'assistant',
  })

  for await (const chunk of stream) {
    if (chunk.done) break
    summary += chunk.text
  }

  if (!summary.trim()) return

  // Store as memory entry
  await supabase.from('memory_entries').insert({
    user_id: userId,
    category: 'project',
    content: summary.trim(),
    importance: 6,
    source_conversation_id: conversationId,
  })

  // Update conversation summary
  await supabase
    .from('conversations')
    .update({ summary: summary.trim() })
    .eq('id', conversationId)
    .eq('user_id', userId)
}