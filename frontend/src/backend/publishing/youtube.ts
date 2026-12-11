import { google } from 'googleapis'
import { Readable } from 'stream'

interface YouTubeUploadParams {
  videoUrl: string
  title: string
  description?: string
  tags?: string[]
  privacy: 'public' | 'unlisted' | 'private'
}

export async function uploadToYouTube(params: YouTubeUploadParams): Promise<string> {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  )
  oauth2Client.setCredentials({ refresh_token: process.env.YOUTUBE_REFRESH_TOKEN })

  const youtube = google.youtube({ version: 'v3', auth: oauth2Client })

  // Fetch video from public URL
  const videoRes = await fetch(params.videoUrl)
  if (!videoRes.ok) throw new Error(`Failed to fetch video: ${videoRes.status}`)
  
  const arrayBuffer = await videoRes.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)

  const res = await youtube.videos.insert({
    part: ['snippet', 'status'],
    requestBody: {
      snippet: {
        title: params.title,
        description: params.description ?? '',
        tags: params.tags ?? [],
      },
      status: { privacyStatus: params.privacy },
    },
    media: { 
      body: Readable.from(buffer) 
    },
  })

  const videoId = res.data.id
  if (!videoId) throw new Error('YouTube returned no video ID')
  return videoId
}