'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'

export function ResearchForm() {
  const [title, setTitle] = useState('')
  const [objective, setObjective] = useState('')
  const [maxRounds, setMaxRounds] = useState(2)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim() || !objective.trim()) return

    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/research/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          objective: objective.trim(),
          maxRounds,
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error ?? 'Failed to start research')
      }

      const data = await res.json()
      router.push(`/research/${data.projectId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl">
      {error && (
        <div className="p-3 text-sm text-red-400 bg-red-950/40 border border-red-900 rounded-md">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <label className="text-sm text-gray-300">Research Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., The State of Quantum Computing in 2026"
          required
          className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-md text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm text-gray-300">Objective</label>
        <textarea
          value={objective}
          onChange={(e) => setObjective(e.target.value)}
          placeholder="What specifically should JARVIS research? Be precise. e.g., 'Research recent breakthroughs in quantum error correction and compare the approaches taken by Google, IBM, and startups.'"
          required
          rows={4}
          className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-md text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 resize-none"
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm text-gray-300">
          Maximum Discussion Rounds
        </label>
        <input
          type="number"
          min={1}
          max={5}
          value={maxRounds}
          onChange={(e) => setMaxRounds(Number(e.target.value))}
          className="w-24 px-3 py-2 bg-gray-800 border border-gray-700 rounded-md text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
        />
        <p className="text-xs text-gray-500">
          2 = JARVIS researches, VERONA verifies, JARVIS revises once. 1 = skip
          revision.
        </p>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-700 text-white font-medium rounded-md transition-colors"
      >
        {loading ? 'Starting...' : 'Begin Research'}
      </button>
    </form>
  )
}