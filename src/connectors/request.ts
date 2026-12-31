import type { ConnectorFailure } from '@src/domain/scan'
import type { z } from 'zod'
import { ConnectorError } from './ConnectorError'

type RequestHeaders = Readonly<Record<string, string>>

export type RequestAccess = {
  readonly headers: RequestHeaders
  readonly isRateLimited?: (response: Response) => boolean
}

const TIMEOUT_MS = 15_000

const FAILURES: Readonly<Record<number, ConnectorFailure>> = {
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not-found',
  429: 'rate-limited',
}

function failureOf(response: Response, { isRateLimited }: RequestAccess): ConnectorFailure {
  if (isRateLimited?.(response)) return 'rate-limited'

  const { status } = response

  return FAILURES[status] ?? (status >= 500 ? 'unavailable' : 'unexpected-response')
}

function areSendable(headers: RequestHeaders): boolean {
  try {
    new Headers(headers)
    return true
  } catch {
    return false
  }
}

async function send(url: URL, access: RequestAccess, body?: unknown): Promise<Response> {
  const { headers } = access
  if (!areSendable(headers)) throw new ConnectorError('unauthorized')

  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    ...(body === undefined ? {} : { method: 'POST', body: JSON.stringify(body) }),
  }).catch(() => undefined)
  if (!response) throw new ConnectorError('unavailable')
  if (!response.ok) throw new ConnectorError(failureOf(response, access), response.status)

  return response
}

async function readText(response: Response): Promise<string> {
  const text = await response.text().catch(() => undefined)
  if (text === undefined) throw new ConnectorError('unavailable')

  return text
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new ConnectorError('unexpected-response')
  }
}

async function readJson<Schema extends z.ZodType>(
  response: Response,
  schema: Schema,
): Promise<z.output<Schema>> {
  const parsed = schema.safeParse(parseJson(await readText(response)))
  if (!parsed.success) throw new ConnectorError('unexpected-response')

  return parsed.data
}

export async function requestText(url: URL, access: RequestAccess): Promise<string> {
  return readText(await send(url, access))
}

export async function requestNothing(url: URL, access: RequestAccess): Promise<void> {
  const response = await send(url, access)
  await response.body?.cancel()
}

export async function requestHeader(
  url: URL,
  access: RequestAccess,
  name: string,
): Promise<string | null> {
  const response = await send(url, access)
  await response.body?.cancel()

  return response.headers.get(name)
}

export async function requestJson<Schema extends z.ZodType>(
  url: URL,
  access: RequestAccess,
  schema: Schema,
  body?: unknown,
): Promise<z.output<Schema>> {
  return readJson(await send(url, access, body), schema)
}

export async function* requestPages<Schema extends z.ZodType>(
  url: URL,
  access: RequestAccess,
  schema: Schema,
): AsyncGenerator<z.output<Schema>> {
  for (let page = 1, hasNext = true; hasNext; page += 1) {
    const pageUrl = new URL(url)
    pageUrl.searchParams.set('page', String(page))
    const response = await send(pageUrl, access)
    hasNext = response.headers.get('link')?.includes('rel="next"') ?? false

    yield await readJson(response, schema)
  }
}
