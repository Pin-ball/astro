import { parseProjectAddress } from './projectAddress'
import { RefusalError } from './refusal'
import { looksLikeSecret } from './secrets'
import { MAX_TEXT_LENGTH } from './textLength'

export function detectedText(text: string | null): string | null {
  const trimmedText = text?.trim()
  if (!trimmedText || looksLikeSecret(trimmedText)) return null

  return trimmedText.slice(0, MAX_TEXT_LENGTH)
}

export function detectedAddress(text: string | null): string | null {
  const address = detectedText(text)
  if (address === null) return null

  try {
    return parseProjectAddress(address) || null
  } catch (error) {
    if (error instanceof RefusalError) return null
    throw error
  }
}

export function deployedAddress(text: string | null): string | null {
  if (text === null || !URL.canParse(text)) return null

  const { origin, pathname } = new URL(text)
  const address = pathname === '/' ? origin : `${origin}${pathname}`

  return looksLikeSecret(address) ? null : address
}
