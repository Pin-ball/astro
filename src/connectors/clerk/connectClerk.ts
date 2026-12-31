import type { Connector } from '@src/connectors/contract'
import { testAccess } from '@src/connectors/testAccess'

const API_URL = 'https://api.clerk.com/v1'

export type ClerkApplication = {
  readonly name: string | null
  readonly secretKey: string
}

export function connectClerk(applications: readonly ClerkApplication[]): Connector {
  return {
    catalogKey: 'clerk',
    testAccess: () =>
      Promise.all(
        applications.map(({ name, secretKey }) =>
          testAccess(
            `${API_URL}/instance`,
            { headers: { Accept: 'application/json', Authorization: `Bearer ${secretKey}` } },
            name,
          ),
        ),
      ),
  }
}
