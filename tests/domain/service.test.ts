import { describeService } from '@src/domain/service'
import { describe, expect, it } from 'vitest'

describe('describeService', () => {
  it('still names a service that left the catalog', () => {
    expect(describeService({ catalogKey: 'retired', name: null, usage: null })).toEqual({
      name: 'retired',
      usages: [],
      isManual: false,
    })
  })
})
