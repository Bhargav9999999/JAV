'use client'

import { useEffect, useRef } from 'react'
import type { AgentConfig, ChatMessage } from '@/types/agent'

interface MessageListProps {
  messages: ChatMessage[]
  agent: AgentConfig
  isStreaming: boolean
}

export function MessageList({ messages, agent, isStreaming }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isStreaming])

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center space-y-2 max-w-md">
          <div
            className="w-16 h-16 mx-auto rounded-full flex items-center justify-center text-2xl font-bold"
            style={{
              backgroundColor: `${agent.colorPrimary}15`,
              color: agent.colorPrimary,
              border: `1px solid ${agent.colorPrimary}40`,
            }}
          >
            {agent.displayName[0]}
          </div>
          <p className="text-gray-300 font-medium">
            {agent.displayName} is ready
          </p>
          <p className="text-sm text-gray-500">
            {agent.id === 'jarvis'
              ? 'Ask a question, request research, or discuss a project.'
              : 'Present a claim or topic for independent verification.'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      {messages.map((message) => {
        const isUser = message.role === 'user'
        const isAgent = message.role === 'assistant'
        const isCurrentlyStreaming =
          isStreaming &&
          isAgent &&
          message.content === '' &&
          message === messages[messages.length - 1]

        return (
          <div
            key={message.id}
            className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] sm:max-w-[75%] rounded-lg px-4 py-2.5 ${
                isUser
                  ? 'bg-gray-700 text-white'
                  : 'bg-gray-900 border border-gray-800'
              }`}
              style={
                isAgent
                  ? { borderLeftColor: agent.colorPrimary, borderLeftWidth: 3 }
                  : undefined
              }
            >
              {isAgent && (
                <p
                  className="text-xs font-medium mb-1"
                  style={{ color: agent.colorPrimary }}
                >
                  {agent.displayName}
                </p>
              )}
              {isCurrentlyStreaming ? (
                <div className="flex items-center gap-1.5 py-1">
                  <span
                    className="w-1.5 h-1.5 rounded-full animate-bounce"
                    style={{ backgroundColor: agent.colorPrimary }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:150ms]"
                    style={{ backgroundColor: agent.colorPrimary }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:300ms]"
                    style={{ backgroundColor: agent.colorPrimary }}
                  />
                </div>
              ) : (
                <p className="text-sm whitespace-pre-wrap break-words">
                  {message.content}
                </p>
              )}
            </div>
          </div>
        )
      })}
      <div ref={bottomRef} />
    </div>
  )
}