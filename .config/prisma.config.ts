import 'dotenv/config'
import { defineConfig as defineOrmConfig } from '@prisma/orm-postgres/config'
import { definePrismaConfig } from 'prisma/config'

export default definePrismaConfig({
  orm: defineOrmConfig({
    contract: '../src/db/contract.prisma',
    migrations: { dir: '../src/db/migrations' },
    db: { connection: process.env['DATABASE_URL'] ?? '' },
  }),
})
