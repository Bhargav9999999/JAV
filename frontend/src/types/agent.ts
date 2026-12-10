export type AgentId = 'jarvis' | 'verona'

export type ThinkingLevel = 'minimal' | 'low' | 'medium' | 'high'

export type ChatMode = 'assistant' | 'research'

export interface AgentConfig {
  id: AgentId
  displayName: string
  modelId: string
  thinkingLevel: ThinkingLevel
  systemPrompt: string
  colorPrimary: string
  colorSecondary: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  agentId?: AgentId
  createdAt: string
}

export interface StreamChunk {
  type: 'text' | 'error' | 'done'
  text?: string
  error?: string
}