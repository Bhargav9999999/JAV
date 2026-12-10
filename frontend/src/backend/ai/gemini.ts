import { GoogleGenAI } from '@google/genai'
import type {
  AIProvider,
  ChatCompletionChunk,
  ChatCompletionRequest,
} from './provider'
import { AIProviderError } from './errors'

const GEMINI_TIMEOUT_MS = 60_000

let client: GoogleGenAI | null = null

function getClient(): GoogleGenAI {
  if (client) return client

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new AIProviderError(
      'GEMINI_API_KEY is not configured. Add it to .env.local.',
      'MISSING_API_KEY',
      false
    )
  }

  client = new GoogleGenAI({ apiKey })
  return client
}

export class GeminiProvider implements AIProvider {
  async *streamChat(
    request: ChatCompletionRequest
  ): AsyncGenerator<ChatCompletionChunk> {
    const ai = getClient()
    const { agent, messages, mode, contextMemory } = request

    // Build system prompt with mode awareness and memory context
    const systemParts = [agent.systemPrompt]

    if (mode === 'research') {
      systemParts.push(
        'You are currently in RESEARCH MODE. Be systematic, evidence-focused, and cite sources explicitly. Acknowledge uncertainty clearly.'
      )
    } else {
      systemParts.push(
        'You are currently in ASSISTANT MODE. Be conversational and helpful. You may ask clarifying questions when needed.'
      )
    }

    if (contextMemory && contextMemory.trim().length > 0) {
      systemParts.push(
        `Relevant context from previous conversations:\n${contextMemory}`
      )
    }

    // Convert to Gemini content format
    // Gemini requires alternating user/model turns; assistant → model
    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
      parts: [{ text: m.content }],
    }))

    // Gemini requires the first turn to be user
    if (contents.length === 0 || contents[0].role !== 'user') {
      throw new AIProviderError(
        'Conversation must start with a user message.',
        'INVALID_CONVERSATION',
        false
      )
    }

    try {
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error('Request timed out')),
          GEMINI_TIMEOUT_MS
        )
      )

      const streamPromise = ai.models.generateContentStream({
        model: agent.modelId,
        contents,
        config: {
          systemInstruction: systemParts.join('\n\n'),
          // thinking_level is supported by gemini-3.5-flash-lite
          // via the config object in @google/genai SDK
        },
      })

      const response = await Promise.race([streamPromise, timeoutPromise])

      for await (const chunk of response) {
        const text = chunk.text
        if (text) {
          yield { text, done: false }
        }
      }

      yield { text: '', done: true }
    } catch (error) {
      if (error instanceof AIProviderError) throw error

      const message =
        error instanceof Error ? error.message : 'Unknown Gemini error'

      // Classify error for retry logic
      const isRateLimit =
        message.includes('429') || message.toLowerCase().includes('rate')
      const isAuth =
        message.includes('401') || message.includes('403')

      throw new AIProviderError(
        message,
        isRateLimit ? 'RATE_LIMIT' : isAuth ? 'AUTH_ERROR' : 'GEMINI_ERROR',
        isRateLimit
      )
    }
  }
}

export const geminiProvider = new GeminiProvider()