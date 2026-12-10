'use client'

import { useEffect, useState } from 'react'

interface MemoryEntry {
  id: string
  category: string
  content: string
  importance: number
  is_user_edited: boolean
  updated_at: string
}

export default function MemoryPage() {
  const [entries, setEntries] = useState<MemoryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [content, setContent] = useState('')
  const [category, setCategory] = useState('personal')
  const [error, setError] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    try {
      const res = await fetch('/api/memory')
      if (res.ok) {
        const data = await res.json()
        setEntries(data.entries ?? [])
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function addEntry(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim()) return
    setError(null)

    const res = await fetch('/api/memory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: content.trim(), category, importance: 5 }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      setError(err.error ?? 'Failed to save')
      return
    }

    setContent('')
    load()
  }

  async function deleteEntry(id: string) {
    if (!confirm('Delete this memory entry?')) return
    await fetch(`/api/memory/${id}`, { method: 'DELETE' })
    load()
  }

  return (
    <div className="p-6 space-y-4 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Memory</h1>
        <p className="text-sm text-gray-400 mt-1">
          Facts, preferences, and project notes both agents will remember.
        </p>
      </div>

      <form onSubmit={addEntry} className="space-y-2">
        {error && (
          <div className="p-2 text-xs text-red-400 bg-red-950/40 border border-red-900 rounded">
            {error}
          </div>
        )}
        <div className="flex gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 bg-gray-800 border border-gray-700 rounded text-sm text-white"
          >
            <option value="personal">Personal</option>
            <option value="preference">Preference</option>
            <option value="project">Project</option>
            <option value="research_finding">Research Finding</option>
            <option value="instruction">Instruction</option>
          </select>
          <input
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="e.g., Prefers concise answers. Works on a book about Renaissance art."
            className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded text-sm text-white placeholder-gray-500"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-sm rounded"
          >
            Add
          </button>
        </div>
      </form>

      {loading ? (
        <p className="text-sm text-gray-500">Loading...</p>
      ) : entries.length === 0 ? (
        <p className="text-sm text-gray-500 py-8 text-center">
          No memories yet. Add one above.
        </p>
      ) : (
        <div className="space-y-2">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="p-3 bg-gray-900 border border-gray-800 rounded flex items-start justify-between gap-2"
            >
              <div className="flex-1">
                <div className="flex gap-2 items-center text-xs text-gray-500 mb-1">
                  <span className="px-1.5 py-0.5 bg-gray-800 rounded">
                    {entry.category}
                  </span>
                  <span>importance {entry.importance}</span>
                  {entry.is_user_edited && (
                    <span className="text-cyan-500">edited</span>
                  )}
                </div>
                <p className="text-sm text-gray-200">{entry.content}</p>
              </div>
              <button
                onClick={() => deleteEntry(entry.id)}
                className="text-xs text-red-400 hover:text-red-300 shrink-0"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}