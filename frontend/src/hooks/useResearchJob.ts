'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { ResearchJobState } from '@/types/research'

export function useResearchJob(projectId: string | null) {
  const [state, setState] = useState<ResearchJobState | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const fetchState = useCallback(async () => {
    if (!projectId) return

    try {
      const res = await fetch(`/api/research/status?id=${projectId}`)
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error ?? 'Failed to load')
      }
      const data = (await res.json()) as ResearchJobState
      setState(data)

      // Stop polling if terminal state
      if (
        data.project?.status === 'complete' ||
        data.project?.status === 'failed' ||
        data.project?.status === 'cancelled'
      ) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current)
          intervalRef.current = null
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }, [projectId])

  useEffect(() => {
    if (!projectId) {
      setState(null)
      return
    }

    setLoading(true)
    fetchState().finally(() => setLoading(false))

    // Poll every 3 seconds
    intervalRef.current = setInterval(fetchState, 3000)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [projectId, fetchState])

  return { state, loading, error, refresh: fetchState }
}