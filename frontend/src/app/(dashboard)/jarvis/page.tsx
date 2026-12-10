import { ChatInterface } from '@/components/chat/ChatInterface'
import { jarvisConfig } from '@/backend/agents/jarvis/config'

export const metadata = {
  title: 'JARVIS — Research Intelligence',
}

export default function JarvisPage() {
  return <ChatInterface agent={jarvisConfig} />
}