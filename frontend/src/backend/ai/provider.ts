import type { AgentConfig, ChatMessage } from '@/types/agent'

export interface ChatCompletionRequest {
  agent: AgentConfig
  messages: ChatMessage[]
  mode: 'assistant' | 'research'
  contextMemory?: string
}

export interface ChatCompletionChunk {
  text: string
  done: boolean
}

export interface AIProvider {
  /**
   * Stream a chat completion. Yields text chunks as they arrive.
   * Throws AIProviderError on failure.
   */
  streamChat(request: ChatCompletionRequest): AsyncGenerator<ChatCompletionChunk>
}

export interface ProviderUsage {
  promptTokens: number
  completionTokens: number
  totalTokens: number
}