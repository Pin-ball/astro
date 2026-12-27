import 'server-only'
import { readAccessConfig } from '@src/config/readAccessConfig'
import { createAccess } from './createAccess'

const accessConfig = readAccessConfig(process.env)

export const access =
  accessConfig.state === 'ready' ? createAccess(accessConfig.settings) : undefined
