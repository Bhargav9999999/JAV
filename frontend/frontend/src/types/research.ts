export type ResearchStatus =
  | 'pending'
  | 'jarvis_researching'
  | 'verona_verifying'
  | 'jarvis_revision'
  | 'complete'
  | 'failed'
  | 'cancelled'

export interface ResearchProject {
  id: string
  title: string
  objective: string | null
  category: string | null
  status: ResearchStatus
  discussion_rounds_completed: number
  max_discussion_rounds: number
  error_message: string | null
  created_at: string
  completed_at: string | null
}

export interface ResearchClaim {
  claim: string
  source_url: string | null
  source_title: string | null
}

export interface VerificationResult {
  id: string
  claim: string
  claim_source_url: string | null
  status: 'supported' | 'unsupported' | 'incorrect' | 'needs_investigation' | 'unverifiable'
  confidence: number | null
  explanation: string | null
  supporting_sources: Array<{ url: string; title?: string }>
  contradictory_sources: Array<{ url: string; title?: string }>
}

export interface ResearchReport {
  id: string
  agent_id: 'jarvis' | 'verona'
  version: number
  title: string
  executive_summary: string | null
  detailed_findings: string | null
  contradictory_evidence: string | null
  uncertainties: string | null
  conclusion: string | null
  is_final: boolean
  created_at: string
}

export interface ResearchJobState {
  project: ResearchProject | null
  reports: ResearchReport[]
  verifications: VerificationResult[]
  agentMessages: AgentMessage[]
}

export interface AgentMessage {
  id: string
  from_agent_id: string
  to_agent_id: string
  message_type: string
  content: string
  created_at: string
}