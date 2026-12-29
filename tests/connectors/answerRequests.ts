import { vi } from 'vitest'

export type Reply = { status?: number; headers?: Record<string, string>; body?: unknown }

export function answerRequests(apiUrl: string, replies: Readonly<Record<string, Reply>>) {
  const fetchMock = vi.fn(async (url: URL, _options: RequestInit) => {
    const reply = replies[url.href.replace(apiUrl, '')]
    if (!reply) throw new Error(`Unexpected request: ${url.href}`)

    const body = typeof reply.body === 'string' ? reply.body : JSON.stringify(reply.body)
    return new Response(body, { status: reply.status ?? 200, headers: reply.headers ?? {} })
  })
  vi.stubGlobal('fetch', fetchMock)

  return fetchMock
}
