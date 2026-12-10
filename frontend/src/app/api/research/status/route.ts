import { createClient } from '@/lib/supabase/server'
import { getResearchJobState } from '@/backend/database/queries/research'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const projectId = searchParams.get('id')

  if (!projectId) {
    return NextResponse.json(
      { error: 'id query parameter is required' },
      { status: 400 }
    )
  }

  try {
    const state = await getResearchJobState(projectId, user.id)

    if (!state.project) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    return NextResponse.json(state)
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load research state'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}