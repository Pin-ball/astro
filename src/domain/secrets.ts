import { RefusalError } from './refusal'

const TOKEN_PREFIXES = [
  'gh[oprsu]_',
  'github_pat_',
  'glpat-',
  '[rs]k_(?:live|test)_',
  'whsec_',
  'xkeysib-',
  'xsmtpsib-',
  'napi_',
  'npg_',
  'vc[akp]_',
  'sbp_',
  'sb_secret_',
  'sntry[su]_',
  'ph[sx]_',
  'AIza',
  'GOCSPX-',
  'xox[abeprs]-',
]

const AMBIGUOUS_TOKEN_PREFIXES = ['re_', 'sk-']

const SECRET_FORMATS = [
  new RegExp(`(?<![A-Za-z0-9])(?:${TOKEN_PREFIXES.join('|')})[\\w-]{12,}`),
  new RegExp(
    `(?<![A-Za-z0-9])(?:${AMBIGUOUS_TOKEN_PREFIXES.join('|')})(?=[\\w-]*\\d)(?=[\\w-]*[A-Z])[\\w-]{24,}`,
  ),
  /(?<![A-Za-z0-9])A[KS]IA[A-Z0-9]{16}/,
  /eyJ[\w-]{10,}\.eyJ[\w-]{10,}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /hooks\.slack\.com\/services\/\w/,
  /\/\/[^\s/:@]*:(?!\d+\/)[^\s@]+@/,
  /[^\s/:@]+:[^\s/@]+@[\w.-]+(?::\d|\/\w)/,
]

export function looksLikeSecret(value: string): boolean {
  return SECRET_FORMATS.some((format) => format.test(value))
}

export function refuseSecrets(...values: readonly string[]): void {
  if (values.some(looksLikeSecret)) throw new RefusalError('secret')
}
