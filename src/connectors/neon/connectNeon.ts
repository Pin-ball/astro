import type { Connector } from '@src/connectors/contract'
import { testAccess } from '@src/connectors/testAccess'

const API_URL = 'https://console.neon.tech/api/v2'

export function connectNeon(token: string): Connector {
  const access = { headers: { Accept: 'application/json', Authorization: `Bearer ${token}` } }

  return {
    catalogKey: 'neon',
    testAccess: async () => [await testAccess(`${API_URL}/projects?limit=1`, access)],
  }
}
