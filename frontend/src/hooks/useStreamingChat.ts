'use client'

import { useCallback, useRef, useState } from 'react'
import type { AgentId, ChatMessage, ChatMode } from '@/types/agent'

interface UseStreamingChatOptions {
  agentId: AgentId
  mode: ChatMode
}

export function useStreamingChat({ agentId, mode }: UseStreamingChatOptions) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const sendMessage = useCallback(
    async (content: string) => {
      if (isStreaming || !content.trim()) return

      setError(null)

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: content.trim(),
        createdAt: new Date().toISOString(),
      }

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        agentId,
        content: '',
        createdAt: new Date().toISOString(),
      }

      const history = [...messages, userMessage]
      setMessages([...history, assistantMessage])
      setIsStreaming(true)

      const controller = new AbortController()
      abortRef.current = controller

      try {
        const response = await fetch(`/api/chat/${agentId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: history.map((m) => ({
              role: m.role,
              content: m.content,
            })),
            mode,
          }),
          signal: controller.signal,
        })

        if (!response.ok) {
          const err = await response.json().catch(() => ({}))
          throw new Error(err.error ?? `Request failed (${response.status})`)
        }

        if (!response.body) {
          throw new Error('No response body received')
        }

        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        let accumulated = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const events = buffer.split('\n\n')
          buffer = events.pop() ?? ''

          for (const eventBlock of events) {
            const lines = eventBlock.split('\n')
            let eventType = 'message'
            let dataLine = ''

            for (const line of lines) {
              if (line.startsWith('event: ')) eventType = line.slice(7)
              if (line.startsWith('data: ')) dataLine = line.slice(6)
            }

            if (!dataLine) continue

            let parsed: { text?: string; error?: string }
            try {
              parsed = JSON.parse(dataLine)
            } catch {
              continue
            }

            if (eventType === 'chunk' && parsed.text) {
              accumulated += parsed.text
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMessage.id
                    ? { ...m, content: accumulated }
                    : m
                )
              )
            } else if (eventType === 'error') {
              throw new Error(parsed.error ?? 'Streaming error')
            }
          }
        }

        if (!accumulated) {
          throw new Error('The assistant returned an empty response.')
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          // User cancelled — keep partial response
        } else {
          const message =
            err instanceof Error ? err.message : 'Failed to get response'
          setError(message)
          // Remove the empty assistant placeholder on failure
          setMessages((prev) =>
            prev.filter(
              (m) => !(m.id === assistantMessage.id && m.content === '')
            )
          )
        }
      } finally {
        setIsStreaming(false)
        abortRef.current = null
      }
    },
    [agentId, mode, messages, isStreaming]
  )

  const stop = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  const clear = useCallback(() => {
    abortRef.current?.abort()
    setMessages([])
    setError(null)
  }, [])

  return { messages, isStreaming, error, sendMessage, stop, clear }
}