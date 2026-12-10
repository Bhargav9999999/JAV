import { createClient } from '@/lib/supabase/server'
import { jarvisConfig } from '@/backend/agents/jarvis/config'
import { veronaConfig } from '@/backend/agents/verona/config'
import { geminiProvider } from '@/backend/ai/gemini'
import { withRetry } from '@/backend/ai/retry'
import { retrieveMemoryContext } from '@/backend/memory/retrieval'
import type { AgentConfig, AgentId, ChatMessage } from '@/types/agent'
import { NextResponse } from 'next/server'

export const maxDuration = 60

const AGENTS: Record<AgentId, AgentConfig> = {
  jarvis: jarvisConfig,
  verona: veronaConfig,
}

function isAgentId(value: string): value is AgentId {
  return value === 'jarvis' || value === 'verona'
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ agent: string }> }
) {
  const { agent } = await params

  if (!isAgentId(agent)) {
    return NextResponse.json(
      { error: 'Invalid agent. Must be "jarvis" or "verona".' },
      { status: 400 }
    )
  }

  // Auth check — RLS also enforces this, but we fail fast
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Parse and validate body
  let body: { messages?: unknown; mode?: unknown; conversationId?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const mode = body.mode === 'research' ? 'research' : 'assistant'

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return NextResponse.json(
      { error: 'messages must be a non-empty array' },
      { status: 400 }
    )
  }

  // Validate message shape and size
  const messages: ChatMessage[] = []
  for (const raw of body.messages) {
    if (
      typeof raw !== 'object' ||
      raw === null ||
      typeof (raw as ChatMessage).content !== 'string' ||
      !['user', 'assistant'].includes((raw as ChatMessage).role)
    ) {
      return NextResponse.json(
        { error: 'Each message must have role and content' },
        { status: 400 }
      )
    }

    const content = (raw as ChatMessage).content.trim()
    if (content.length === 0 || content.length > 32_000) {
      return NextResponse.json(
        { error: 'Message content must be between 1 and 32,000 characters' },
        { status: 400 }
      )
    }

    messages.push({
      id: (raw as ChatMessage).id ?? crypto.randomUUID(),
      role: (raw as ChatMessage).role,
      content,
      createdAt: (raw as ChatMessage).createdAt ?? new Date().toISOString(),
    })
  }

  // Retrieve memory context (best-effort; failure doesn't block chat)
  let contextMemory = ''
  try {
    const lastUserMessage = [...messages]
      .reverse()
      .find((m) => m.role === 'user')
    if (lastUserMessage) {
      contextMemory = await retrieveMemoryContext(
        user.id,
        lastUserMessage.content
      )
    }
  } catch {
    // Memory retrieval failure is non-fatal
  }

  const agentConfig = AGENTS[agent]

  // Stream response using ReadableStream with SSE framing
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        )
      }

      try {
        const generator = withRetry(() =>
          Promise.resolve(
            geminiProvider.streamChat({
              agent: agentConfig,
              messages,
              mode,
              contextMemory,
            })
          )
        )

        const resolved = await generator

        for await (const chunk of resolved) {
          if (chunk.done) break
          if (chunk.text) {
            send('chunk', { text: chunk.text })
          }
        }

        send('done', {})
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'AI generation failed'
        send('error', { error: message })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}