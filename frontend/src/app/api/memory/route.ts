import { createClient } from '@/lib/supabase/server'
import { generateEmbedding } from '@/backend/memory/embeddings'
import { findDuplicate } from '@/backend/memory/deduplicator'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')

  let query = supabase
    .from('memory_entries')
    .select('*')
    .eq('user_id', user.id)
    .order('importance', { ascending: false })
    .order('updated_at', { ascending: false })
    .limit(100)

  if (category) query = query.eq('category', category)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ entries: data ?? [] })
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: { content?: unknown; category?: unknown; importance?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const content = typeof body.content === 'string' ? body.content.trim() : ''
  const category = typeof body.category === 'string' ? body.category : 'personal'
  const importance =
    typeof body.importance === 'number'
      ? Math.min(Math.max(body.importance, 1), 10)
      : 5

  const validCategories = ['personal', 'preference', 'project', 'research_finding', 'instruction']
  if (!validCategories.includes(category)) {
    return NextResponse.json({ error: 'Invalid category' }, { status: 400 })
  }

  if (!content || content.length > 4000) {
    return NextResponse.json(
      { error: 'content required, max 4000 chars' },
      { status: 400 }
    )
  }

  // Deduplicate
  const existingId = await findDuplicate(user.id, content)
  if (existingId) {
    return NextResponse.json(
      { error: 'A similar memory already exists', existingId },
      { status: 409 }
    )
  }

  const { data, error } = await supabase
    .from('memory_entries')
    .insert({ user_id: user.id, content, category, importance, is_user_edited: true })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Generate embedding asynchronously
  const embedding = await generateEmbedding(content)
  if (embedding) {
    await supabase.from('memory_embeddings').insert({
      memory_entry_id: data.id,
      user_id: user.id,
      embedding: embedding as unknown as string,
    })
  }

  return NextResponse.json({ entry: data }, { status: 201 })
}