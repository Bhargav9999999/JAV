import { ResearchForm } from '@/components/research/ResearchForm'

export const metadata = { title: 'Research Department' }

export default function ResearchPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Research Department</h1>
        <p className="text-sm text-gray-400 mt-1">
          JARVIS researches. VERONA independently verifies. You get a
          transparent report.
        </p>
      </div>
      <ResearchForm />
    </div>
  )
}