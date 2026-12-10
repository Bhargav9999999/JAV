interface InstagramPublishParams {
  videoUrl: string
  caption: string
}

const GRAPH = 'https://graph.facebook.com/v21.0'

export async function publishToInstagram(params: InstagramPublishParams): Promise<string> {
  const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN
  const igUserId = process.env.INSTAGRAM_BUSINESS_ID
  if (!accessToken || !igUserId) throw new Error('Instagram credentials not configured')

  // Step 1: Create media container
  const containerRes = await fetch(`${GRAPH}/${igUserId}/media`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      media_type: 'REELS',
      video_url: params.videoUrl,
      caption: params.caption,
      access_token: accessToken,
    }),
  })
  const container = await containerRes.json()
  if (container.error) throw new Error(container.error.message)

  // Step 2: Wait for processing (poll status)
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 5000))
    const statusRes = await fetch(`${GRAPH}/${container.id}?fields=status_code&access_token=${accessToken}`)
    const status = await statusRes.json()
    if (status.status_code === 'FINISHED') break
    if (status.status_code === 'ERROR') throw new Error('Instagram media processing failed')
  }

  // Step 3: Publish
  const publishRes = await fetch(`${GRAPH}/${igUserId}/media_publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ creation_id: container.id, access_token: accessToken }),
  })
  const published = await publishRes.json()
  if (published.error) throw new Error(published.error.message)
  return published.id
}