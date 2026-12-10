'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface AgentMessageRow {
  id: string
  from_agent_id: string
  to_agent_id: string
  message_type: string
  content: string
  created_at: string
  research_project_id: string
}

export default function CollaborationPage() {
  const [messages, setMessages] = useState<AgentMessageRow[]>([])
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    let cancelled = false

    // Initial load
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from('agent_messages')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)

      if (cancelled) return
      if (error) {
        setError(error.message)
        return
      }
      setMessages((data ?? []).reverse())
    }

    load()

    // Realtime subscription
    const channel = supabase
      .channel('agent_messages_realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'agent_messages' },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as AgentMessageRow])
        }
      )
      .subscribe()

    return () => {
      cancelled = true
      supabase.removeChannel(channel)
    }
  }, [])

  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">
          AI Collaboration Room
        </h1>
        <p className="text-sm text-gray-400 mt-1">
          Watch JARVIS and VERONA discuss research in real time.
        </p>
      </div>

      {error && (
        <div className="p-3 text-sm text-red-400 bg-red-950/40 border border-red-900 rounded-md">
          {error}
        </div>
      )}

      {messages.length === 0 ? (
        <p className="text-sm text-gray-500 py-8 text-center">
          No agent-to-agent messages yet. Start a research project to see them
          collaborate.
        </p>
      ) : (
        <div className="space-y-3">
          {messages.map((m) => {
            const isJarvis = m.from_agent_id === 'jarvis'
            return (
              <div
                key={m.id}
                className={`p-3 rounded-md border ${
                  isJarvis
                    ? 'border-cyan-900/50 bg-cyan-950/10'
                    : 'border-red-900/50 bg-red-950/10'
                }`}
              >
                <div className="flex items-center gap-2 text-xs mb-1.5">
                  <span
                    className={
                      isJarvis ? 'text-cyan-400' : 'text-red-400'
                    }
                  >
                    {m.from_agent_id.toUpperCase()}
                  </span>
                  <span className="text-gray-600">→</span>
                  <span className="text-gray-400">
                    {m.to_agent_id.toUpperCase()}
                  </span>
                  <span className="text-gray-600">·</span>
                  <span className="text-gray-500">{m.message_type}</span>
                </div>
                <p className="text-sm text-gray-300 whitespace-pre-wrap line-clamp-6">
                  {m.content}
                </p>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}