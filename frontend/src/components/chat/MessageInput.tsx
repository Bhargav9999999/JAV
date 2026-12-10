'use client'

import { useState, type FormEvent } from 'react'
import type { AgentConfig } from '@/types/agent'

interface MessageInputProps {
  agent: AgentConfig
  onSend: (content: string) => void
  disabled: boolean
  mode: 'assistant' | 'research'
}

export function MessageInput({
  agent,
  onSend,
  disabled,
  mode,
}: MessageInputProps) {
  const [value, setValue] = useState('')

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = value.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setValue('')
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-gray-800 bg-gray-900/50 p-3"
    >
      <div className="flex items-end gap-2">
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={
            mode === 'research'
              ? `Ask ${agent.displayName} to research a topic...`
              : `Message ${agent.displayName}...`
          }
          rows={1}
          className="flex-1 resize-none px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-md text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 disabled:opacity-50 max-h-32"
          style={{ focusRingColor: agent.colorPrimary } as React.CSSProperties}
        />
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="px-4 py-2.5 text-sm font-medium text-white rounded-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ backgroundColor: agent.colorPrimary }}
        >
          Send
        </button>
      </div>
      <p className="text-[11px] text-gray-600 mt-1.5 px-1">
        Enter to send · Shift+Enter for new line ·{' '}
        <span style={{ color: agent.colorPrimary }}>{mode} mode</span>
      </p>
    </form>
  )
}