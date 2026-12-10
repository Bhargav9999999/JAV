'use client'

import { useState } from 'react'
import { useStreamingChat } from '@/hooks/useStreamingChat'
import { AgentHeader } from './AgentHeader'
import { MessageList } from './MessageList'
import { MessageInput } from './MessageInput'
import type { AgentConfig, ChatMode } from '@/types/agent'

interface ChatInterfaceProps {
  agent: AgentConfig
}

export function ChatInterface({ agent }: ChatInterfaceProps) {
  const [mode, setMode] = useState<ChatMode>('assistant')
  const { messages, isStreaming, error, sendMessage, stop, clear } =
    useStreamingChat({ agentId: agent.id, mode })

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)]">
      <AgentHeader
        agent={agent}
        mode={mode}
        onModeChange={setMode}
        onClear={clear}
        isStreaming={isStreaming}
        onStop={stop}
      />

      {error && (
        <div className="mx-4 mt-3 p-3 text-sm text-red-400 bg-red-950/40 border border-red-900 rounded-md flex items-start justify-between gap-2">
          <span>{error}</span>
        </div>
      )}

      <MessageList
        messages={messages}
        agent={agent}
        isStreaming={isStreaming}
      />

      <MessageInput
        agent={agent}
        onSend={sendMessage}
        disabled={isStreaming}
        mode={mode}
      />
    </div>
  )
}