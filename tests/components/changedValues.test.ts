import { changedValues } from '@src/components/workspace/changedValues'
import { expect, it } from 'vitest'

it('keeps only the changed fields, cleared ones included', () => {
  const initialValues = { name: 'astro', description: 'Map', address: '' }

  expect(changedValues(initialValues, { ...initialValues, description: '' })).toEqual({
    description: '',
  })
  expect(changedValues(initialValues, initialValues)).toEqual({})
})
