import { createClient } from '@/lib/supabase/server'

export async function saveAgentMessage(
  userId: string,
  projectId: string,
  fromAgent: string,
  toAgent: string,
  messageType: string,
  content: string
) {
  const supabase = await createClient()

  const { error } = await supabase.from('agent_messages').insert({
    user_id: userId,
    research_project_id: projectId,
    from_agent_id: fromAgent,
    to_agent_id: toAgent,
    message_type: messageType,
    content,
  })

  if (error) throw error
}