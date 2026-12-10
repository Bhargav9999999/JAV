'use client'

import { useState, useCallback } from 'react'
import { useStreamingChat } from '@/hooks/useStreamingChat'
import { useVoiceRecognition } from '@/hooks/useVoiceRecognition'
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis'
import { useAgentVisualState } from '@/hooks/useAgentVisualState'
import { AgentHeader } from './AgentHeader'
import { MessageList } from './MessageList'
import { MessageInput } from './MessageInput'
import { VoiceControls } from './VoiceControls'
import { HologramCanvas } from '@/components/holograms/HologramCanvas'
import type { AgentConfig, ChatMode } from '@/types/agent'

interface ChatInterfaceProps {
  agent: AgentConfig
}

export function ChatInterface({ agent }: ChatInterfaceProps) {
  const [mode, setMode] = useState<ChatMode>('assistant')
  const { messages, isStreaming, error, sendMessage, stop, clear } =
    useStreamingChat({ agentId: agent.id, mode })

  const { isSpeaking, isSupported: ttsSupported, speakText, stop: stopSpeaking } =
    useSpeechSynthesis(agent.id)

  const handleVoiceTranscript = useCallback(
    (text: string) => {
      sendMessage(text)
    },
    [sendMessage]
  )

  const {
    isListening,
    interimTranscript,
    error: voiceError,
    isSupported: sttSupported,
    startListening,
    stopListening,
  } = useVoiceRecognition(handleVoiceTranscript)

  const visualState = useAgentVisualState({
    isStreaming,
    isListening,
    isSpeaking,
    mode,
    hasError: !!error,
    agentId: agent.id,
  })

  // Auto-speak new assistant messages
  const lastMessage = messages[messages.length - 1]
  const spokenRef = useState<Set<string>>(() => new Set())[0]

  if (
    lastMessage &&
    lastMessage.role === 'assistant' &&
    lastMessage.content &&
    !isStreaming &&
    !spokenRef.has(lastMessage.id) &&
    ttsSupported
  ) {
    spokenRef.add(lastMessage.id)
    speakText(lastMessage.content)
  }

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

      {/* Hologram — compact height on mobile, larger on desktop */}
      <div className="h-40 sm:h-56 shrink-0 border-b border-gray-800">
        <HologramCanvas
          agentId={agent.id}
          state={visualState}
          className="w-full h-full"
        />
      </div>

      {error && (
        <div className="mx-4 mt-3 p-3 text-sm text-red-400 bg-red-950/40 border border-red-900 rounded-md">
          {error}
        </div>
      )}

      <MessageList messages={messages} agent={agent} isStreaming={isStreaming} />

      <div className="border-t border-gray-800 bg-gray-900/50">
        <VoiceControls
          agent={agent}
          isListening={isListening}
          isSpeaking={isSpeaking}
          isSupported={sttSupported}
          interimTranscript={interimTranscript}
          onStartListening={startListening}
          onStopListening={stopListening}
          onStopSpeaking={stopSpeaking}
          voiceError={voiceError}
        />
        <MessageInput
          agent={agent}
          onSend={sendMessage}
          disabled={isStreaming || isListening}
          mode={mode}
        />
      </div>
    </div>
  )
}