import { parseProjectAddress } from '@src/domain/projectAddress'
import { describe, expect, it } from 'vitest'

describe('parseProjectAddress', () => {
  it.each([
    [' https://astro.example/ ', 'astro.example'],
    ['http://localhost:3000', 'localhost:3000'],
    ['astro.example/app', 'astro.example/app'],
    ['', ''],
  ])('reads %j as %j', (value, address) => {
    expect(parseProjectAddress(value)).toBe(address)
  })

  it.each([
    'two words',
    'ftp://astro.example',
    'https:/astro.example',
    'https:///astro.example',
    'https://',
    '/app',
    'javascript:alert(1)',
  ])('refuses %s', (value) => {
    expect(() => parseProjectAddress(value)).toThrow('address-invalid')
  })

  it.each(['https://admin:hidden@astro.example', 'token@astro.example'])(
    'refuses the credentials of %s',
    (value) => {
      expect(() => parseProjectAddress(value)).toThrow('secret')
    },
  )
})
