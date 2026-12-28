import type { DeclaredName } from './declaredName'
import { keepFirstDeclarations } from './declaredName'

const QUOTED_VALUE = /=[ \t]*(["'`])(?:\\\1|(?!\1)[\s\S])*\1/g
const KEY_BLOCK_START = '-----BEGIN'
const KEY_BLOCK = /-----BEGIN[\s\S]*?-----END/g
const DECLARATION = /^\s*(?:#\s*)?(?:export\s+)?([A-Z_][A-Z0-9_]*)\s*=(?!=)/

function keepLineBreaks(text: string): string {
  return text.replace(/[^\n]/g, '')
}

function removeMultilineValues(content: string): string {
  return content
    .replace(QUOTED_VALUE, (value) => `=${keepLineBreaks(value)}`)
    .replace(KEY_BLOCK, keepLineBreaks)
}

export function readEnvNames(content: string): DeclaredName[] | undefined {
  const text = removeMultilineValues(content)
  if (text.includes(KEY_BLOCK_START)) return undefined

  const declarations = text.split('\n').flatMap((line, index) => {
    const name = DECLARATION.exec(line)?.[1]
    return name === undefined ? [] : [{ name, line: index + 1 }]
  })

  return keepFirstDeclarations(declarations)
}
