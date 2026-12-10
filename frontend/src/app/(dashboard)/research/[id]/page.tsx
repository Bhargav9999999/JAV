'use client'

import { use } from 'react'
import { useResearchJob } from '@/hooks/useResearchJob'
import { ResearchProgress } from '@/components/research/ResearchProgress'
import { VerificationPanel } from '@/components/research/VerificationPanel'

export default function ResearchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const { state, loading, error } = useResearchJob(id)

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-gray-400">Loading research state...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="p-4 text-sm text-red-400 bg-red-950/40 border border-red-900 rounded-md">
          {error}
        </div>
      </div>
    )
  }

  if (!state?.project) {
    return (
      <div className="p-6">
        <p className="text-gray-400">Research project not found.</p>
      </div>
    )
  }

  const { project, reports, verifications } = state
  const jarvisFinal = reports
    .filter((r) => r.agent_id === 'jarvis')
    .sort((a, b) => b.version - a.version)[0]

  return (
    <div className="p-6 space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-white">{project.title}</h1>
        {project.objective && (
          <p className="text-sm text-gray-400 mt-1">{project.objective}</p>
        )}
      </div>

      <ResearchProgress status={project.status} />

      {project.error_message && (
        <div className="p-3 text-sm text-red-400 bg-red-950/40 border border-red-900 rounded-md">
          {project.error_message}
        </div>
      )}

      {verifications.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">
            VERONA's Verification
          </h2>
          <VerificationPanel verifications={verifications} />
        </section>
      )}

      {jarvisFinal && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">
            JARVIS's {jarvisFinal.is_final ? 'Final ' : ''}Report
          </h2>
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 space-y-3">
            {jarvisFinal.executive_summary && (
              <div>
                <h3 className="text-sm font-medium text-cyan-400 mb-1">
                  Executive Summary
                </h3>
                <p className="text-sm text-gray-300 whitespace-pre-wrap">
                  {jarvisFinal.executive_summary}
                </p>
              </div>
            )}
            {jarvisFinal.detailed_findings && (
              <div>
                <h3 className="text-sm font-medium text-cyan-400 mb-1">
                  Detailed Findings
                </h3>
                <p className="text-sm text-gray-300 whitespace-pre-wrap">
                  {jarvisFinal.detailed_findings}
                </p>
              </div>
            )}
            {jarvisFinal.uncertainties && (
              <div>
                <h3 className="text-sm font-medium text-yellow-500 mb-1">
                  Uncertainties
                </h3>
                <p className="text-sm text-gray-300 whitespace-pre-wrap">
                  {jarvisFinal.uncertainties}
                </p>
              </div>
            )}
            {jarvisFinal.conclusion && (
              <div>
                <h3 className="text-sm font-medium text-cyan-400 mb-1">
                  Conclusion
                </h3>
                <p className="text-sm text-gray-300 whitespace-pre-wrap">
                  {jarvisFinal.conclusion}
                </p>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  )
}