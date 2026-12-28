import { parseLocale, preferredLocale } from '@src/i18n/locale'
import { describe, expect, it } from 'vitest'

describe('preferredLocale', () => {
  it.each([
    ['fr-FR,fr;q=0.9,en;q=0.8', 'fr'],
    ['en;q=0.5, fr;q=0.9', 'fr'],
    ['de-DE,de;q=0.9,fr;q=0.8,en;q=0.7', 'fr'],
    ['en-GB,en;q=0.9,fr;q=0.8', 'en'],
    ['en; q=0.5, fr; q=0.9', 'fr'],
    ['fr;q=0, de', 'en'],
    ['de', 'en'],
    ['', 'en'],
  ])('reads %j as %s', (acceptLanguage, locale) => {
    expect(preferredLocale(acceptLanguage)).toBe(locale)
  })
})

describe('parseLocale', () => {
  it.each([
    ['fr', 'fr'],
    ['de', undefined],
    [undefined, undefined],
  ])('reads the stored choice %j as %j', (value, locale) => {
    expect(parseLocale(value)).toBe(locale)
  })
})
