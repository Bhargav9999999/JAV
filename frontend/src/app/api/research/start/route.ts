import { createClient } from '@/lib/supabase/server'
import { createResearchProject } from '@/backend/database/queries/research'
import { NextResponse } from 'next/server'

export const maxDuration = 10

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: { title?: unknown; objective?: unknown; maxRounds?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const title =
    typeof body.title === 'string' ? body.title.trim() : ''
  const objective =
    typeof body.objective === 'string' ? body.objective.trim() : ''
  const maxRounds =
    typeof body.maxRounds === 'number'
      ? Math.min(Math.max(body.maxRounds, 1), 5)
      : 2

  if (!title || !objective) {
    return NextResponse.json(
      { error: 'title and objective are required' },
      { status: 400 }
    )
  }

  if (objective.length > 2000) {
    return NextResponse.json(
      { error: 'objective must be under 2000 characters' },
      { status: 400 }
    )
  }

  try {
    const project = await createResearchProject(
      user.id,
      title,
      objective,
      maxRounds
    )

    return NextResponse.json({ projectId: project.id }, { status: 201 })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to create research job'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}