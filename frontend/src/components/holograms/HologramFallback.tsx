'use client'

import type { AgentVisualState } from '@/hooks/useAgentVisualState'

interface HologramFallbackProps {
  agentId: 'jarvis' | 'verona'
  state: AgentVisualState
}

// CSS-only fallback for weak devices. No WebGL, no Three.js.
export function HologramFallback({ agentId, state }: HologramFallbackProps) {
  const isJarvis = agentId === 'jarvis'
  const primary = isJarvis ? '#0EA5E9' : '#DC2626'
  const secondary = isJarvis ? '#06B6D4' : '#991B1B'

  const isActive = state === 'thinking' || state === 'speaking' || state === 'researching' || state === 'verifying'

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-gray-950 overflow-hidden">
      {/* Animated rings via CSS */}
      <div
        className={`absolute w-40 h-40 rounded-full border-2 ${isActive ? 'animate-pulse' : ''}`}
        style={{ borderColor: `${primary}60` }}
      />
      <div
        className="absolute w-52 h-52 rounded-full border opacity-40"
        style={{ borderColor: `${secondary}40` }}
      />
      <div
        className="absolute w-64 h-64 rounded-full border opacity-20"
        style={{ borderColor: `${primary}30` }}
      />

      {/* Core */}
      <div
        className={`relative w-24 h-24 rounded-full ${isActive ? 'animate-pulse' : ''}`}
        style={{
          backgroundColor: `${primary}20`,
          border: `2px solid ${primary}`,
          boxShadow: `0 0 40px ${primary}60`,
        }}
      >
        <div
          className="absolute inset-4 rounded-full"
          style={{ backgroundColor: `${secondary}40` }}
        />
      </div>

      <div className="absolute bottom-4 left-0 right-0 text-center">
        <p className="text-xs" style={{ color: primary }}>
          {agentId.toUpperCase()} · {state}
        </p>
      </div>
    </div>
  )
}