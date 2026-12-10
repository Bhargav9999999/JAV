import { createClient } from '@/lib/supabase/server'
import { buildResearchExportMarkdown } from '@/backend/research/exporter'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const projectId = searchParams.get('id')
  if (!projectId) return NextResponse.json({ error: 'id required' }, { status: 400 })

  const result = await buildResearchExportMarkdown(projectId, user.id)
  if (!result) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return NextResponse.json(result)
}