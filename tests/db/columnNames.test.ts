import contract from '@src/db/contract.json'
import { expect, it } from 'vitest'

const SNAKE_CASE = /^[a-z]+(?:_[a-z]+)*$/

it('names every table and column in snake case', () => {
  const tables = Object.entries(contract.storage.namespaces.public.entries.table)
  const names = tables.flatMap(([table, { columns }]) => [table, ...Object.keys(columns)])

  expect(names.length).toBeGreaterThan(100)
  expect(names.filter((name) => !SNAKE_CASE.test(name))).toEqual([])
})
