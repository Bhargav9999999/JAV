'use client'

import type { ResearchStatus } from '@/types/research'

const STATUS_LABELS: Record<ResearchStatus, string> = {
  pending: 'Queued — waiting for processor',
  jarvis_researching: 'JARVIS is researching...',
  verona_verifying: 'VERONA is independently verifying claims...',
  jarvis_revision: 'JARVIS is revising based on VERONA\'s findings...',
  complete: 'Research complete',
  failed: 'Research failed',
  cancelled: 'Cancelled',
}

const STATUS_STEPS: ResearchStatus[] = [
  'jarvis_researching',
  'verona_verifying',
  'jarvis_revision',
  'complete',
]

export function ResearchProgress({ status }: { status: ResearchStatus }) {
  const isFailed = status === 'failed'
  const currentIndex = STATUS_STEPS.indexOf(status)

  return (
    <div className="space-y-4">
      <p
        className={`text-sm font-medium ${
          isFailed ? 'text-red-400' : 'text-cyan-400'
        }`}
      >
        {STATUS_LABELS[status]}
      </p>

      {!isFailed && status !== 'pending' && (
        <div className="flex items-center gap-1">
          {STATUS_STEPS.map((step, i) => {
            const done = currentIndex > i || status === 'complete'
            const active = currentIndex === i && status !== 'complete'

            return (
              <div key={step} className="flex items-center gap-1 flex-1">
                <div
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    done
                      ? 'bg-cyan-500'
                      : active
                        ? 'bg-cyan-500/50 animate-pulse'
                        : 'bg-gray-800'
                  }`}
                />
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}