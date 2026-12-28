import type { Transaction } from './client'

export async function lockProjects(transaction: Transaction): Promise<void> {
  await transaction.execute(
    transaction.raw.sql`LOCK TABLE projects IN SHARE ROW EXCLUSIVE MODE`.affectedCount().build(),
  )
}

export async function lockScans(transaction: Transaction): Promise<void> {
  await transaction.execute(
    transaction.raw.sql`LOCK TABLE scans IN SHARE ROW EXCLUSIVE MODE`.affectedCount().build(),
  )
}

export async function lockServices(transaction: Transaction): Promise<void> {
  await transaction.execute(
    transaction.raw.sql`LOCK TABLE services IN SHARE ROW EXCLUSIVE MODE`.affectedCount().build(),
  )
}
