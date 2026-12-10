'use client'

import { useEffect, useState } from 'react'

interface AutomationJob {
  id: string
  tool_name: string
  parameters: Record<string, unknown>
  status: string
  preview: string | null
  error_message: string | null
  created_at: string
}

export default function AutomationPage() {
  const [jobs, setJobs] = useState<AutomationJob[]>([])
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const res = await fetch('/api/automation')
      if (res.ok) {
        const data = await res.json()
        setJobs(data.jobs ?? [])
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function decide(id: string, action: 'approve' | 'reject') {
    await fetch(`/api/automation/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    })
    load()
  }

  return (
    <div className="p-6 space-y-4 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Automation</h1>
        <p className="text-sm text-gray-400 mt-1">
          AI-proposed actions. Nothing runs until you approve it.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Loading...</p>
      ) : jobs.length === 0 ? (
        <p className="text-sm text-gray-500 py-8 text-center">
          No automation jobs yet. Ask JARVIS or VERONA to create a task or
          reminder in assistant mode.
        </p>
      ) : (
        <div className="space-y-2">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="p-3 bg-gray-900 border border-gray-800 rounded"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1">
                  <div className="text-xs text-gray-500 mb-1">
                    {job.tool_name} ·{' '}
                    <span
                      className={
                        job.status === 'awaiting_approval'
                          ? 'text-yellow-400'
                          : job.status === 'completed'
                            ? 'text-green-400'
                            : job.status === 'failed'
                              ? 'text-red-400'
                              : 'text-gray-400'
                      }
                    >
                      {job.status}
                    </span>
                  </div>
                  <p className="text-sm text-white">{job.preview}</p>
                  {job.error_message && (
                    <p className="text-xs text-red-400 mt-1">
                      {job.error_message}
                    </p>
                  )}
                </div>
                {job.status === 'awaiting_approval' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => decide(job.id, 'approve')}
                      className="px-3 py-1.5 text-xs bg-green-700 hover:bg-green-600 text-white rounded"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => decide(job.id, 'reject')}
                      className="px-3 py-1.5 text-xs bg-red-700 hover:bg-red-600 text-white rounded"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}