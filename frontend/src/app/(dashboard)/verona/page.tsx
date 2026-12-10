import { ChatInterface } from '@/components/chat/ChatInterface'
import { veronaConfig } from '@/backend/agents/verona/config'

export const metadata = {
  title: 'VERONA — Independent Verification',
}

export default function VeronaPage() {
  return <ChatInterface agent={veronaConfig} />
}