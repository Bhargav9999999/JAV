import { createClient } from '@/lib/supabase/server'
import { uploadToYouTube } from '@/backend/publishing/youtube'
import { publishToInstagram } from '@/backend/publishing/instagram'
import { NextResponse } from 'next/server'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: job } = await supabase.from('publish_jobs').select('*').eq('id', id).eq('user_id', user.id).single()
  if (!job) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (job.status !== 'awaiting_approval') {
    return NextResponse.json({ error: 'Job already processed' }, { status: 400 })
  }

  await supabase.from('publish_jobs').update({ status: 'executing' }).eq('id', id)

  try {
    let externalId: string
    if (job.platform === 'youtube') {
      externalId = await uploadToYouTube({
        videoUrl: job.video_url,
        title: job.title,
        description: job.description ?? undefined,
        tags: job.tags ?? [],
        privacy: job.privacy as 'public' | 'unlisted' | 'private',
      })
    } else {
      externalId = await publishToInstagram({
        videoUrl: job.video_url,
        caption: job.description ?? job.title,
      })
    }

    await supabase.from('publish_jobs').update({
      status: 'completed', external_id: externalId, executed_at: new Date().toISOString(),
    }).eq('id', id)

    return NextResponse.json({ status: 'completed', externalId })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Publish failed'
    await supabase.from('publish_jobs').update({
      status: 'failed', error_message: message,
    }).eq('id', id)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}