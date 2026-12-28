import type { ServiceDescription } from '@src/domain/service'
import {
  compareServices,
  countDependentProjects,
  describeService,
  listKnownServices,
  listUsedServices,
} from '@src/domain/service'
import { describe, expect, it } from 'vitest'

describe('describeService', () => {
  it('still names a service that left the catalog', () => {
    expect(describeService({ catalogKey: 'retired', name: null, usage: null })).toEqual({
      catalogKey: 'retired',
      name: 'retired',
      usages: [],
      isManual: false,
    })
  })
})

describe('listUsedServices', () => {
  it('ignores removed links and archived projects', () => {
    const usedServices = listUsedServices([
      { name: 'used', links: [{ isRejected: false, project: { id: 'one', state: 'paused' } }] },
      { name: 'rejected', links: [{ isRejected: true, project: { id: 'one', state: 'active' } }] },
      {
        name: 'archived',
        links: [{ isRejected: false, project: { id: 'one', state: 'archived' } }],
      },
      { name: 'unlinked', links: [] },
    ])

    expect(usedServices.map(({ name }) => name)).toEqual(['used'])
  })
})

describe('countDependentProjects', () => {
  it('counts a project once, whatever its number of links', () => {
    expect(
      countDependentProjects([
        { isRejected: false, project: { id: 'one', state: 'active' } },
        { isRejected: false, project: { id: 'one', state: 'active' } },
        { isRejected: false, project: { id: 'two', state: 'paused' } },
      ]),
    ).toBe(2)
  })
})

describe('compareServices', () => {
  it('follows the order of usages, then the name, without usage last', () => {
    const services: Pick<ServiceDescription, 'name' | 'usages'>[] = [
      { name: 'Unknown', usages: [] },
      { name: 'Neon', usages: ['database'] },
      { name: 'Vercel', usages: ['hosting', 'domain'] },
      { name: 'Aiven', usages: ['database'] },
    ]

    expect(services.toSorted(compareServices).map(({ name }) => name)).toEqual([
      'Vercel',
      'Aiven',
      'Neon',
      'Unknown',
    ])
  })
})

describe('listKnownServices', () => {
  it('adds manual services to the catalog, without repeating it', () => {
    const services: ServiceDescription[] = [
      { catalogKey: 'brevo', name: 'Brevo', usages: ['email'], isManual: false },
      { catalogKey: null, name: 'Acme', usages: ['other'], isManual: true },
    ]

    const names = listKnownServices(services).map(({ name }) => name)

    expect(names[0]).toBe('Acme')
    expect(names.filter((name) => name === 'Brevo')).toHaveLength(1)
  })
})
