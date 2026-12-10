export class AIProviderError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly retryable: boolean = false,
    public readonly statusCode?: number
  ) {
    super(message)
    this.name = 'AIProviderError'
  }
}

export function isRetryableError(error: unknown): boolean {
  if (error instanceof AIProviderError) return error.retryable
  if (error instanceof Error) {
    const msg = error.message.toLowerCase()
    return (
      msg.includes('rate limit') ||
      msg.includes('429') ||
      msg.includes('timeout') ||
      msg.includes('unavailable') ||
      msg.includes('503')
    )
  }
  return false
}