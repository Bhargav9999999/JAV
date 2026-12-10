import { createClient } from '@/lib/supabase/server'
import { AUTOMATION_TOOLS } from '@/backend/automation/tools'
import { NextResponse } from 'next/server'

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('automation_jobs')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ jobs: data ?? [] })
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: { tool_name?: unknown; parameters?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const toolName = typeof body.tool_name === 'string' ? body.tool_name : ''
  const tool = AUTOMATION_TOOLS[toolName]
  if (!tool) {
    return NextResponse.json(
      { error: 'Tool not whitelisted' },
      { status: 400 }
    )
  }

  const parameters =
    typeof body.parameters === 'object' && body.parameters !== null
      ? (body.parameters as Record<string, unknown>)
      : {}

  // Validate required parameter types
  for (const [key, type] of Object.entries(tool.parametersSchema)) {
    if (type === 'string' && typeof parameters[key] !== 'string') {
      return NextResponse.json(
        { error: `Parameter "${key}" must be a string` },
        { status: 400 }
      )
    }
  }

  const preview = tool.generatePreview(parameters)

  const { data, error } = await supabase
    .from('automation_jobs')
    .insert({
      user_id: user.id,
      tool_name: toolName,
      parameters,
      preview,
      status: 'awaiting_approval',
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ job: data }, { status: 201 })
}