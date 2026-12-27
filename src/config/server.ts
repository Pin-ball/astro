import 'server-only'
import { readConfig } from './readConfig'

export const config = readConfig(process.env)
