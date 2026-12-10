import { createClient } from '@/lib/supabase/server'

export async function getOrCreateConversation(
  userId: string,
  agentId: 'jarvis' | 'verona',
  mode: 'assistant' | 'research' = 'assistant'
) {
  const supabase = await createClient()

  // Try to find an existing open conversation for this agent+mode
  const { data: existing } = await supabase
    .from('conversations')
    .select('*')
    .eq('user_id', userId)
    .eq('agent_id', agentId)
    .eq('mode', mode)
    .order('last_message_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (existing) return existing

  const { data: created, error } = await supabase
    .from('conversations')
    .insert({
      user_id: userId,
      agent_id: agentId,
      mode,
      title: mode === 'research' ? 'Research Session' : 'Conversation',
    })
    .select()
    .single()

  if (error) throw error
  return created
}

export async function saveMessage(
  conversationId: string,
  userId: string,
  role: 'user' | 'assistant',
  content: string,
  agentId: 'jarvis' | 'verona' | null
) {
  const supabase = await createClient()

  const { error } = await supabase.from('messages').insert({
    conversation_id: conversationId,
    user_id: userId,
    role,
    agent_id: agentId,
    content,
  })

  if (error) throw error

  // Update last_message_at
  await supabase
    .from('conversations')
    .update({ last_message_at: new Date().toISOString() })
    .eq('id', conversationId)
}

export async function loadConversationMessages(
  conversationId: string,
  userId: string
) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data ?? []
}