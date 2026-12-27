import { readAccessConfig } from '@src/config/readAccessConfig'

export function register(): void {
  const accessConfig = readAccessConfig(process.env)
  if (accessConfig.state === 'ready') return

  console.error(
    'Access closed, missing or invalid environment variables:',
    accessConfig.variables.join(', '),
  )
}
