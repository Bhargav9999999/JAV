'use client'

import type { AgentConfig } from '@/types/agent'

interface VoiceControlsProps {
  agent: AgentConfig
  isListening: boolean
  isSpeaking: boolean
  isSupported: boolean
  interimTranscript: string
  onStartListening: () => void
  onStopListening: () => void
  onStopSpeaking: () => void
  voiceError: string | null
}

export function VoiceControls({
  agent,
  isListening,
  isSpeaking,
  isSupported,
  interimTranscript,
  onStartListening,
  onStopListening,
  onStopSpeaking,
  voiceError,
}: VoiceControlsProps) {
  if (!isSupported) {
    return (
      <p className="text-xs text-gray-600 px-2">
        Voice input requires Chrome or Edge.
      </p>
    )
  }

  return (
    <div className="space-y-1">
      {voiceError && (
        <p className="text-xs text-red-400 px-2">{voiceError}</p>
      )}
      {interimTranscript && (
        <p className="text-xs text-gray-500 italic px-2 truncate">
          {interimTranscript}
        </p>
      )}
      <div className="flex items-center gap-2 px-2">
        {/* Push-to-talk mic button */}
        <button
          type="button"
          onMouseDown={onStartListening}
          onMouseUp={onStopListening}
          onTouchStart={onStartListening}
          onTouchEnd={onStopListening}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
            isListening
              ? 'text-white animate-pulse'
              : 'text-gray-400 hover:text-white border border-gray-700'
          }`}
          style={
            isListening
              ? { backgroundColor: agent.colorPrimary }
              : undefined
          }
        >
          {isListening ? 'Listening…' : 'Hold to talk'}
        </button>

        {/* Stop speaking button */}
        {isSpeaking && (
          <button
            type="button"
            onClick={onStopSpeaking}
            className="px-3 py-1.5 rounded-md text-xs font-medium bg-red-600 text-white hover:bg-red-500 transition-colors"
          >
            Stop voice
          </button>
        )}

        <span className="text-[11px] text-gray-600 ml-auto">
          {isSpeaking ? 'Speaking…' : isListening ? 'Listening…' : 'Voice ready'}
        </span>
      </div>
    </div>
  )
}