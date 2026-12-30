export function joinDetails(details: readonly (string | null | false)[]): string {
  return details.filter(Boolean).join(' · ')
}
