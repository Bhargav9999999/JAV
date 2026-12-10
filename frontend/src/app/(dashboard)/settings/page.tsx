'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getAvailableVoices } from '@/services/speech/synthesis'

export default function SettingsPage() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [speechRate, setSpeechRate] = useState(1.0)
  const [saved, setSaved] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    function load() {
      const v = getAvailableVoices()
      if (v.length > 0) setVoices(v)
    }
    load()
    window.speechSynthesis.onvoiceschanged = load

    // Load user preference
    async function loadPrefs() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from('user_preferences')
        .select('speech_rate')
        .eq('user_id', user.id)
        .single()
      if (data?.speech_rate) setSpeechRate(Number(data.speech_rate))
    }
    loadPrefs()

    return () => {
      window.speechSynthesis.onvoiceschanged = null
    }
  }, [])

  async function saveSpeechRate() {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return

    const { error } = await supabase
      .from('user_preferences')
      .update({ speech_rate: speechRate })
      .eq('user_id', user.id)

    if (!error) {
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-sm text-gray-400 mt-1">
          Voice and accessibility preferences.
        </p>
      </div>

      <section className="space-y-4 bg-gray-900 border border-gray-800 rounded-lg p-4">
        <h2 className="text-lg font-semibold text-white">Voice</h2>

        <div className="space-y-2">
          <label className="text-sm text-gray-300">
            Speech rate: {speechRate.toFixed(2)}x
          </label>
          <input
            type="range"
            min={0.5}
            max={2.0}
            step={0.05}
            value={speechRate}
            onChange={(e) => setSpeechRate(Number(e.target.value))}
            className="w-full"
          />
          <button
            onClick={saveSpeechRate}
            className="px-3 py-1.5 text-xs bg-cyan-600 hover:bg-cyan-500 text-white rounded-md"
          >
            {saved ? 'Saved' : 'Save'}
          </button>
        </div>

        <div className="space-y-1">
          <p className="text-sm text-gray-300">Available voices</p>
          <p className="text-xs text-gray-500">
            {voices.length} voice{voices.length === 1 ? '' : 's'} detected. JARVIS
            prefers a masculine voice; VERONA prefers a feminine voice. The
            browser selects the closest match automatically.
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-gray-500">
            Speech recognition support: {typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) ? 'Available' : 'Not available in this browser'}
          </p>
        </div>
      </section>
    </div>
  )
}