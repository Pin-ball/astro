import 'server-only'
import { config } from '@src/config/server'
import type { SecuritySources } from '@src/connectors/contract'
import { findSupportEnds } from '@src/connectors/endOfLife/findSupportEnds'
import { findAdvisories } from '@src/connectors/osv/findAdvisories'
import { connectPlatforms } from '@src/connectors/registry'

export const connectors = connectPlatforms(config.tokens)

export const resourcePlatforms = connectors
  .filter(({ listResources }) => listResources !== undefined)
  .map(({ catalogKey }) => catalogKey)

export const security: SecuritySources = { findAdvisories, findSupportEnds }
