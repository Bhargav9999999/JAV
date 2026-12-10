'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getAvailableVoices,
  isSpeechSynthesisSupported,
  speak,
  stopSpeaking,
} from '@/services/speech/synthesis'
import {
  JARVIS_VOICE_PROFILE,
  selectVoice,
  VERONA_VOICE_PROFILE,
} from '@/services/speech/voiceProfiles'

export function useSpeechSynthesis(
  agentId: 'jarvis' | 'verona',
  speechRate: number = 1.0
) {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isSupported, setIsSupported] = useState(false)
  const [voicesLoaded, setVoicesLoaded] = useState(false)
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null)

  useEffect(() => {
    setIsSupported(isSpeechSynthesisSupported())

    if (!isSpeechSynthesisSupported()) return

    function loadVoices() {
      const voices = getAvailableVoices()
      if (voices.length === 0) return

      const profile =
        agentId === 'jarvis' ? JARVIS_VOICE_PROFILE : VERONA_VOICE_PROFILE
      voiceRef.current = selectVoice(voices, profile)
      setVoicesLoaded(true)
    }

    loadVoices()
    // Chrome loads voices asynchronously
    window.speechSynthesis.onvoiceschanged = loadVoices

    return () => {
      window.speechSynthesis.onvoiceschanged = null
    }
  }, [agentId])

  const speakText = useCallback(
    (text: string) => {
      if (!text.trim()) return

      const profile =
        agentId === 'jarvis' ? JARVIS_VOICE_PROFILE : VERONA_VOICE_PROFILE

      speak(text, {
        voice: voiceRef.current ?? undefined,
        rate: speechRate,
        pitch: profile.fallbackPitch,
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      })
    },
    [agentId, speechRate]
  )

  const stop = useCallback(() => {
    stopSpeaking()
    setIsSpeaking(false)
  }, [])

  return { isSpeaking, isSupported, voicesLoaded, speakText, stop }
}