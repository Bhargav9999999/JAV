'use client'

import type { AgentConfig, ChatMode } from '@/types/agent'

interface AgentHeaderProps {
  agent: AgentConfig
  mode: ChatMode
  onModeChange: (mode: ChatMode) => void
  onClear: () => void
  isStreaming: boolean
  onStop: () => void
}

export function AgentHeader({
  agent,
  mode,
  onModeChange,
  onClear,
  isStreaming,
  onStop,
}: AgentHeaderProps) {
  const isJarvis = agent.id === 'jarvis'

  return (
    <div className="border-b border-gray-800 bg-gray-900/50 px-4 py-3">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div
            className="w-3 h-3 rounded-full animate-pulse"
            style={{ backgroundColor: agent.colorPrimary }}
          />
          <div>
            <h1 className="text-lg font-semibold text-white">
              {agent.displayName}
            </h1>
            <p className="text-xs text-gray-400">
              {isJarvis
                ? 'Primary research intelligence'
                : 'Independent verification partner'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Mode toggle */}
          <div className="flex rounded-md border border-gray-700 overflow-hidden text-xs">
            <button
              onClick={() => onModeChange('assistant')}
              className={`px-3 py-1.5 transition-colors ${
                mode === 'assistant'
                  ? 'text-white'
                  : 'text-gray-400 hover:text-gray-300'
              }`}
              style={
                mode === 'assistant'
                  ? { backgroundColor: agent.colorPrimary }
                  : undefined
              }
            >
              Assistant
            </button>
            <button
              onClick={() => onModeChange('research')}
              className={`px-3 py-1.5 transition-colors ${
                mode === 'research'
                  ? 'text-white'
                  : 'text-gray-400 hover:text-gray-300'
              }`}
              style={
                mode === 'research'
                  ? { backgroundColor: agent.colorPrimary }
                  : undefined
              }
            >
              Research
            </button>
          </div>

          {isStreaming ? (
            <button
              onClick={onStop}
              className="px-3 py-1.5 text-xs bg-red-600 hover:bg-red-500 text-white rounded-md transition-colors"
            >
              Stop
            </button>
          ) : (
            <button
              onClick={onClear}
              className="px-3 py-1.5 text-xs text-gray-400 hover:text-white border border-gray-700 rounded-md transition-colors"
            >
              Clear
            </button>
          )}
        </div>
      </div>
    </div>
  )
}