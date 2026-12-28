import { readEnvNames } from '@src/domain/detection/readEnvNames'
import { describe, expect, it } from 'vitest'

describe('readEnvNames', () => {
  it('reads each name once, optional ones included, with its line', () => {
    const content = [
      '# Email',
      'BREVO_API_KEY=xkeysib-1234 # key',
      '',
      '# VITE_POSITION=45.7,4.8',
      'export SITE_URL = "https://site.example"',
      'BREVO_API_KEY=',
    ].join('\r\n')

    expect(readEnvNames(content)).toEqual([
      { name: 'BREVO_API_KEY', line: 2 },
      { name: 'VITE_POSITION', line: 4 },
      { name: 'SITE_URL', line: 5 },
    ])
  })

  it.each([
    ['a quoted value', 'KEY="first\nSECRET=hidden\n\\"SECRET=hidden"\nNEXT=1'],
    ['an unquoted private key', 'KEY=-----BEGIN KEY-----\nSECRET=\n-----END KEY-----\nNEXT=1'],
    ['an unquoted encoded value', 'KEY=MIIabc\nQUJDREVG==\nNEXT=1'],
  ])('takes no name from the lines of %s', (_, content) => {
    expect(readEnvNames(content)?.map(({ name }) => name)).toEqual(['KEY', 'NEXT'])
  })

  it('gives up on a private key that never ends', () => {
    expect(readEnvNames('KEY=-----BEGIN KEY-----...\nBREVO_API_KEY=')).toBeUndefined()
  })
})
