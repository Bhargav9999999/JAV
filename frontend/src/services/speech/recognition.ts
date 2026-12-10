// Browser Speech Recognition wrapper with support detection

export interface RecognitionCallbacks {
  onTranscript: (text: string, isFinal: boolean) => void
  onError: (error: string) => void
  onEnd: () => void
}

type SpeechRecognitionConstructor = new () => SpeechRecognition

interface SpeechRecognition extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  start(): void
  stop(): void
  abort(): void
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
}

interface SpeechRecognitionEvent {
  resultIndex: number
  results: SpeechRecognitionResultList
}

interface SpeechRecognitionResultList {
  length: number
  item(index: number): SpeechRecognitionResult
  [index: number]: SpeechRecognitionResult
}

interface SpeechRecognitionResult {
  isFinal: boolean
  length: number
  item(index: number): SpeechRecognitionAlternative
  [index: number]: SpeechRecognitionAlternative
}

interface SpeechRecognitionAlternative {
  transcript: string
  confidence: number
}

interface SpeechRecognitionErrorEvent {
  error: string
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition)
}

export function createRecognition(
  callbacks: RecognitionCallbacks,
  lang: string = 'en-US'
): SpeechRecognition | null {
  if (!isSpeechRecognitionSupported()) {
    return null
  }

  const Constructor =
    window.SpeechRecognition || window.webkitSpeechRecognition!

  const recognition = new Constructor()
  recognition.continuous = false
  recognition.interimResults = true
  recognition.lang = lang

  recognition.onresult = (event) => {
    let interim = ''
    let final = ''

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i]
      const transcript = result[0].transcript
      if (result.isFinal) {
        final += transcript
      } else {
        interim += transcript
      }
    }

    if (final) {
      callbacks.onTranscript(final, true)
    } else if (interim) {
      callbacks.onTranscript(interim, false)
    }
  }

  recognition.onerror = (event) => {
    const messages: Record<string, string> = {
      'not-allowed': 'Microphone permission denied.',
      'no-speech': 'No speech detected. Try again.',
      'audio-capture': 'No microphone found.',
      network: 'Network error during recognition.',
      aborted: 'Recognition aborted.',
    }
    callbacks.onError(messages[event.error] ?? `Speech error: ${event.error}`)
  }

  recognition.onend = () => {
    callbacks.onEnd()
  }

  return recognition
}