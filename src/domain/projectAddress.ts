import { RefusalError } from './refusal'

function isAddress(value: string): boolean {
  const [authority = ''] = value.split(/[/?#]/, 1)
  return (
    authority !== '' &&
    !/\s/.test(value) &&
    !authority.endsWith(':') &&
    URL.canParse(`https://${value}`)
  )
}

function hasCredentials(address: string): boolean {
  const { username, password } = new URL(`https://${address}`)
  return username !== '' || password !== ''
}

export function parseProjectAddress(value: string): string {
  const submitted = value.trim()
  if (!submitted) return ''

  const address = submitted.replace(/^https?:\/\//i, '').replace(/\/+$/, '')
  if (!isAddress(address)) throw new RefusalError('address-invalid')
  if (hasCredentials(address)) throw new RefusalError('secret')

  return address
}
