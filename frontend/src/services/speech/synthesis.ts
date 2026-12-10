// Browser Speech Synthesis wrapper

export interface SpeechOptions {
  voice?: SpeechSynthesisVoice
  rate?: number
  pitch?: number
  onStart?: () => void
  onEnd?: () => void
  onError?: (error: string) => void
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return []
  return window.speechSynthesis.getVoices()
}

export function speak(text: string, options: SpeechOptions = {}): void {
  if (!isSpeechSynthesisSupported()) {
    options.onError?.('Speech synthesis is not supported in this browser.')
    return
  }

  // Cancel any ongoing speech
  window.speechSynthesis.cancel()

  const utterance = new SpeechSynthesisUtterance(text)

  if (options.voice) utterance.voice = options.voice
  utterance.rate = options.rate ?? 1.0
  utterance.pitch = options.pitch ?? 1.0

  utterance.onstart = () => options.onStart?.()
  utterance.onend = () => options.onEnd?.()
  utterance.onerror = (event) => {
    // "interrupted" and "canceled" are normal when user stops speech
    if (event.error === 'interrupted' || event.error === 'canceled') {
      options.onEnd?.()
      return
    }
    options.onError?.(`Speech error: ${event.error}`)
  }

  window.speechSynthesis.speak(utterance)
}

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel()
  }
}

export function isSpeaking(): boolean {
  return isSpeechSynthesisSupported() && window.speechSynthesis.speaking
}