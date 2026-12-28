import 'dotenv/config'
import { defineConfig } from '@prisma/orm-postgres/config'
import { definePrismaConfig } from 'prisma/config'

export default definePrismaConfig({
  orm: defineConfig({
    contract: '../src/db/contract.prisma',
    migrations: { dir: '../src/db/migrations' },
    db: { connection: process.env['DATABASE_URL'] ?? '' },
  }),
})
