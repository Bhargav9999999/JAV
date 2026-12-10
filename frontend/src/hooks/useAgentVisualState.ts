'use client'

import { useMemo } from 'react'

export type AgentVisualState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'researching'
  | 'verifying'
  | 'error'

interface DeriveStateParams {
  isStreaming: boolean
  isListening: boolean
  isSpeaking: boolean
  mode: 'assistant' | 'research'
  hasError: boolean
  agentId: 'jarvis' | 'verona'
}

export function useAgentVisualState({
  isStreaming,
  isListening,
  isSpeaking,
  mode,
  hasError,
  agentId,
}: DeriveStateParams): AgentVisualState {
  return useMemo(() => {
    if (hasError) return 'error'
    if (isListening) return 'listening'
    if (isSpeaking) return 'speaking'
    if (isStreaming) {
      if (mode === 'research') {
        // VERONA in research mode is verifying; JARVIS is researching
        return agentId === 'verona' ? 'verifying' : 'researching'
      }
      return 'thinking'
    }
    return 'idle'
  }, [isStreaming, isListening, isSpeaking, mode, hasError, agentId])
}