// Voice selection for JARVIS (masculine) and VERONA (feminine)

export interface VoiceProfile {
  preferredNames: string[]
  fallbackPitch: number
  fallbackRate: number
}

export const JARVIS_VOICE_PROFILE: VoiceProfile = {
  preferredNames: [
    'Google UK English Male',
    'Daniel',
    'Alex',
    'Microsoft David',
  ],
  fallbackPitch: 0.85,
  fallbackRate: 1.0,
}

export const VERONA_VOICE_PROFILE: VoiceProfile = {
  preferredNames: [
    'Google UK English Female',
    'Samantha',
    'Victoria',
    'Microsoft Zira',
  ],
  fallbackPitch: 1.15,
  fallbackRate: 1.0,
}

export function selectVoice(
  voices: SpeechSynthesisVoice[],
  profile: VoiceProfile
): SpeechSynthesisVoice | null {
  // Try exact name match first
  for (const name of profile.preferredNames) {
    const match = voices.find((v) => v.name === name)
    if (match) return match
  }

  // Try partial match
  for (const name of profile.preferredNames) {
    const match = voices.find((v) =>
      v.name.toLowerCase().includes(name.toLowerCase())
    )
    if (match) return match
  }

  // Fallback: pick first English voice matching gender heuristic
  const isJarvis = profile.fallbackPitch < 1.0
  const genderHints = isJarvis
    ? ['male', 'david', 'daniel', 'alex', 'george']
    : ['female', 'samantha', 'victoria', 'zira', 'karen']

  const hint = voices.find(
    (v) =>
      v.lang.startsWith('en') &&
      genderHints.some((h) => v.name.toLowerCase().includes(h))
  )
  if (hint) return hint

  // Last resort: first English voice
  return voices.find((v) => v.lang.startsWith('en')) ?? voices[0] ?? null
}