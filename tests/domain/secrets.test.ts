import { looksLikeSecret } from '@src/domain/secrets'
import { describe, expect, it } from 'vitest'

const RANDOM_PART = 'A1b2C3d4E5f6G7h8I9j0K1l2M3'

describe('looksLikeSecret', () => {
  it.each([
    `ghp_${RANDOM_PART}`,
    `sk_live_${RANDOM_PART}`,
    `whsec_${RANDOM_PART}`,
    `sntrys_${RANDOM_PART}`,
    `phx_${RANDOM_PART}`,
    `re_${RANDOM_PART}`,
    `sk-proj-${RANDOM_PART}`,
    `key: napi_${RANDOM_PART}`,
    `GOCSPX-${RANDOM_PART}`,
    `xoxb-${RANDOM_PART}`,
    `ASIA${'A1B2C3D4E5F6G7H8'}`,
    `eyJ${RANDOM_PART}.eyJ${RANDOM_PART}.${RANDOM_PART}`,
    'https://hooks.slack.com/services/T000/B000/token',
    `AKIA${'A1B2C3D4E5F6G7H8'}`,
    '-----BEGIN PRIVATE KEY-----',
    'postgresql://user:password@host/database',
    'postgresql://user:pass/word@host/database',
    'redis://:password@host',
    'user:password@host.example/database',
    'user:password@host:5432',
  ])('recognises %s', (value) => {
    expect(looksLikeSecret(value)).toBe(true)
  })

  it.each([
    're_engagement_flow_for_customers',
    'sk-learn-experiments-for-the-blog',
    'postgresql://host/database',
    'https://astro.example/path',
    'http://localhost:4873/@scope/package',
    'contact@astro.example',
    'mailto:contact@astro.example',
    'localhost:4873/@scope/package',
  ])('accepts %s', (value) => {
    expect(looksLikeSecret(value)).toBe(false)
  })
})
