export class TeacherError extends Error {
  constructor(readonly status: number, readonly retryAfter: string | null) {
    super(status === 409 ? 'The student changed. Reload the list before retrying.' :
      status === 429 ? 'Too many attempts. Try again in ' + (retryAfter ?? 'a few') + ' seconds.' :
      status === 401 ? 'The PIN or session is invalid.' : 'The request could not be completed. Refresh before retrying a change.')
  }
}

export async function api<T>(path: string, options?: { method: string; data: unknown; token?: string }, interaction = false): Promise<T> {
  const headers: Record<string, string> = {}
  if (options) headers['Content-Type'] = 'application/json'
  if (options?.token) headers['X-CSRF-Token'] = options.token
  if (interaction) headers['X-Teacher-Interaction'] = '1'
  const response = await fetch('/api' + path, {
    method: options?.method ?? 'GET', body: options && JSON.stringify(options.data),
    headers, cache: 'no-store', signal: AbortSignal.timeout(5000),
  })
  if (!response.ok) throw new TeacherError(response.status, response.headers.get('Retry-After'))
  return response.status === 204 ? undefined as T : response.json()
}

export function post<T>(path: string, data: unknown, token?: string) {
  return api<T>(path, { method: 'POST', data, token })
}
