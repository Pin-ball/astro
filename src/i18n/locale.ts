const DEFAULT_LOCALE = 'en'

export const LOCALES = [DEFAULT_LOCALE, 'fr'] as const

export type Locale = (typeof LOCALES)[number]

export const LOCALE_COOKIE = 'locale'

export function parseLocale(value: string | undefined): Locale | undefined {
  return LOCALES.find((locale) => locale === value)
}

function parsePreference(entry: string): { language: string; quality: number } {
  const [tag = '', ...parameters] = entry.split(';').map((part) => part.trim().toLowerCase())
  const [language = ''] = tag.split('-')
  const weight = parameters.find((parameter) => parameter.startsWith('q='))
  return { language, quality: weight ? Number(weight.slice(2)) : 1 }
}

export function preferredLocale(acceptLanguage: string): Locale {
  const locales = acceptLanguage
    .split(',')
    .map(parsePreference)
    .filter(({ quality }) => quality > 0)
    .toSorted((first, second) => second.quality - first.quality)
    .flatMap(({ language }) => LOCALES.filter((locale) => locale === language))

  return locales[0] ?? DEFAULT_LOCALE
}
