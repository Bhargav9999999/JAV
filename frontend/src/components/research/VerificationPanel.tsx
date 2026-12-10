import type { VerificationResult } from '@/types/research'

const STATUS_STYLES: Record<
  VerificationResult['status'],
  { label: string; color: string }
> = {
  supported: { label: 'Supported', color: 'text-green-400 border-green-900 bg-green-950/30' },
  unsupported: { label: 'Unsupported', color: 'text-yellow-400 border-yellow-900 bg-yellow-950/30' },
  incorrect: { label: 'Incorrect', color: 'text-red-400 border-red-900 bg-red-950/30' },
  needs_investigation: { label: 'Needs Investigation', color: 'text-orange-400 border-orange-900 bg-orange-950/30' },
  unverifiable: { label: 'Unverifiable', color: 'text-gray-400 border-gray-700 bg-gray-900/30' },
}

export function VerificationPanel({
  verifications,
}: {
  verifications: VerificationResult[]
}) {
  if (verifications.length === 0) {
    return (
      <p className="text-sm text-gray-500">
        VERONA has not yet produced verification results.
      </p>
    )
  }

  const counts = verifications.reduce(
    (acc, v) => {
      acc[v.status] = (acc[v.status] ?? 0) + 1
      return acc
    },
    {} as Record<string, number>
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-xs">
        {Object.entries(counts).map(([status, count]) => {
          const style = STATUS_STYLES[status as VerificationResult['status']]
          return (
            <span
              key={status}
              className={`px-2 py-1 rounded border ${style?.color ?? 'text-gray-400 border-gray-700'}`}
            >
              {style?.label ?? status}: {count}
            </span>
          )
        })}
      </div>

      <div className="space-y-2">
        {verifications.map((v, i) => {
          const style = STATUS_STYLES[v.status]
          return (
            <div
              key={v.id ?? i}
              className={`p-3 rounded-md border ${style?.color ?? 'border-gray-700'}`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm text-white font-medium">{v.claim}</p>
                <span className="text-xs shrink-0 px-2 py-0.5 rounded bg-black/30">
                  {v.status.replace('_', ' ')}
                  {v.confidence !== null &&
                    ` · ${Math.round(v.confidence * 100)}%`}
                </span>
              </div>
              {v.explanation && (
                <p className="text-xs text-gray-400 mt-1.5">{v.explanation}</p>
              )}
              {v.claim_source_url && (
                <a
                  href={v.claim_source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-cyan-500 hover:text-cyan-400 mt-1 inline-block truncate max-w-full"
                >
                  {v.claim_source_url}
                </a>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}