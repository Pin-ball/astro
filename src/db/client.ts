import type { PostgresClient } from '@prisma/orm-postgres/runtime'
import postgres from '@prisma/orm-postgres/runtime'
import { contractFromJson } from '@prisma/orm-postgres/static'
import type { Contract } from './contract.d.ts'
import contractJson from './contract.json' with { type: 'json' }

export type Database = PostgresClient<Contract>

const CONNECTION_TIMEOUT_MS = 5_000

const contract = contractFromJson<Contract>(contractJson)

export function connectDatabase(databaseUrl: string): Database {
  return postgres({
    contract,
    url: databaseUrl,
    poolOptions: { connectionTimeoutMillis: CONNECTION_TIMEOUT_MS },
  })
}
