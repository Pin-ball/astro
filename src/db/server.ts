import 'server-only'
import { config } from '@src/config/server'
import { connectDatabase } from './client'

export const database = config.databaseUrl ? connectDatabase(config.databaseUrl) : undefined
