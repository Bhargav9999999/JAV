import { google } from 'googleapis'

export async function createMeetSpace(): Promise<{ uri: string; code: string }> {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  )
  oauth2Client.setCredentials({ refresh_token: process.env.MEET_REFRESH_TOKEN })

  const meet = google.meet({ version: 'v2', auth: oauth2Client })
  const res = await meet.spaces.create({ requestBody: {} })

  return {
    uri: res.data.meetingUri ?? '',
    code: res.data.meetingCode ?? '',
  }
}

export async function fetchMeetTranscripts(conferenceRecordName: string): Promise<string> {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  )
  oauth2Client.setCredentials({ refresh_token: process.env.MEET_REFRESH_TOKEN })

  const meet = google.meet({ version: 'v2', auth: oauth2Client })
  const res = await meet.conferenceRecords.transcripts.list({ parent: conferenceRecordName })

  const transcripts = res.data.transcripts ?? []
  let combined = ''
  for (const t of transcripts) {
    const entriesRes = await meet.conferenceRecords.transcripts.entries.list({ parent: t.name! })
    for (const e of entriesRes.data.transcriptEntries ?? []) {
      combined += `${e.participant ?? 'Unknown'}: ${e.text}\n`
    }
  }
  return combined
}