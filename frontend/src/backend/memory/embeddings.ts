import { GoogleGenAI } from '@google/genai'

const EMBEDDING_MODEL = 'text-embedding-004'
const EMBEDDING_DIMENSION = 768

let client: GoogleGenAI | null = null

function getClient(): GoogleGenAI {
  if (client) return client
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured')
  }
  client = new GoogleGenAI({ apiKey })
  return client
}

/**
 * Generate a 768-dimensional embedding for a piece of text.
 * Returns null on failure — callers should store the memory entry
 * without an embedding rather than fail the whole operation.
 */
export async function generateEmbedding(
  text: string
): Promise<number[] | null> {
  if (!text.trim()) return null

  try {
    const ai = getClient()
    const response = await ai.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: [{ parts: [{ text: text.trim() }] }],
    })

    const values = response.embeddings?.[0]?.values
    if (!values || values.length !== EMBEDDING_DIMENSION) {
      console.error(
        `Embedding returned ${values?.length ?? 0} dimensions, expected ${EMBEDDING_DIMENSION}`
      )
      return null
    }

    return values
  } catch (error) {
    console.error('Embedding generation failed:', error)
    return null
  }
}