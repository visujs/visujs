export interface VisujsError extends Error {
  statusCode?: number
  statusMessage?: string
  fatal?: boolean
}

export function normalizeVisujsError(err: unknown): VisujsError {
  if (err instanceof Error) {
    const e = err as VisujsError
    e.statusCode ??= 500
    e.statusMessage ??= err.message
    return e
  }
  const e = new Error(String(err)) as VisujsError
  e.statusCode = 500
  e.statusMessage = String(err)
  return e
}

export function createVisujsError(
  message: string,
  statusCode = 500,
): VisujsError {
  const e = new Error(message) as VisujsError
  e.statusCode = statusCode
  e.statusMessage = message
  return e
}
