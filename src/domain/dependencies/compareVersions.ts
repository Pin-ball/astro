type Version = {
  readonly numbers: readonly number[]
  readonly preRelease: readonly string[]
}

const DIGITS = /^\d+$/

function parseVersion(text: string): Version {
  const [version = ''] = text.split('+', 1)
  const separator = version.indexOf('-')
  const release = separator === -1 ? version : version.slice(0, separator)

  return {
    numbers: release.split('.').map(Number),
    preRelease: separator === -1 ? [] : version.slice(separator + 1).split('.'),
  }
}

function comparePreReleaseParts(first: string | undefined, second: string | undefined): number {
  if (first === undefined || second === undefined) {
    return Number(first !== undefined) - Number(second !== undefined)
  }

  const isFirstNumber = DIGITS.test(first)
  const isSecondNumber = DIGITS.test(second)
  if (isFirstNumber && isSecondNumber) return Number(first) - Number(second)
  if (isFirstNumber !== isSecondNumber) return isFirstNumber ? -1 : 1
  if (first === second) return 0

  return first < second ? -1 : 1
}

function comparePreReleases(first: readonly string[], second: readonly string[]): number {
  if (first.length === 0 || second.length === 0) {
    return Number(first.length === 0) - Number(second.length === 0)
  }

  const length = Math.max(first.length, second.length)
  for (let index = 0; index < length; index += 1) {
    const difference = comparePreReleaseParts(first[index], second[index])
    if (difference !== 0) return difference
  }

  return 0
}

export function compareVersions(firstText: string, secondText: string): number {
  const first = parseVersion(firstText)
  const second = parseVersion(secondText)

  for (let index = 0; index < 3; index += 1) {
    const difference = (first.numbers[index] ?? 0) - (second.numbers[index] ?? 0)
    if (difference !== 0) return difference
  }

  return comparePreReleases(first.preRelease, second.preRelease)
}
