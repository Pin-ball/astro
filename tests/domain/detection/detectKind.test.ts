import { detectKind } from '@src/domain/detection/detectKind'
import { expect, it } from 'vitest'

it.each([
  ['a website', [], ['next', 'react-dom'], 'website'],
  ['a page without any package', ['index.html'], [], 'website'],
  ['an installable site', ['public/manifest.webmanifest'], ['react-dom'], 'webApp'],
  ['a Next.js web app', ['src/app/manifest.ts'], ['next'], 'webApp'],
  ['a mobile app that also runs on the web', [], ['expo', 'react-dom'], 'mobileApp'],
  ['an API', ['src/main.ts'], ['@nestjs/core'], 'api'],
  ['a website with its own API', ['api/index.ts'], ['express', 'vue'], 'website'],
  ['a command line tool', ['cli/run.py'], [], 'cli'],
  ['a Nuxt web app', [], ['nuxt', '@vite-pwa/nuxt'], 'webApp'],
  ['no tool in its documentation', ['guide/cli.md'], ['zod'], null],
  ['a library', ['src/client.ts', 'src/index.html.ts'], ['zod'], null],
])('recognizes %s', (_, paths, packages, kind) => {
  expect(detectKind(paths, packages)).toBe(kind)
})
