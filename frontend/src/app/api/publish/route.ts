import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { platform, video_url, title, description, tags, privacy } = body

  if (!['youtube', 'instagram'].includes(platform)) {
    return NextResponse.json({ error: 'Invalid platform' }, { status: 400 })
  }
  if (!video_url || !title) {
    return NextResponse.json({ error: 'video_url and title required' }, { status: 400 })
  }

  const { data, error } = await supabase.from('publish_jobs').insert({
    user_id: user.id,
    platform,
    video_url,
    title,
    description: description ?? null,
    tags: tags ?? [],
    privacy: privacy ?? 'unlisted',
    status: 'awaiting_approval',
  }).select().single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ job: data }, { status: 201 })
}