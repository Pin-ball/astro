import 'server-only'
import { config } from '@src/config/server'
import { connectPlatforms } from '@src/connectors/registry'

export const connectors = connectPlatforms(config.tokens)
