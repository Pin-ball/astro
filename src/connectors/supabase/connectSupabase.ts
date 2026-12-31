import type { Connector } from '@src/connectors/contract'
import { testAccess } from '@src/connectors/testAccess'

const API_URL = 'https://api.supabase.com/v1'

export function connectSupabase(token: string): Connector {
  const access = { headers: { Accept: 'application/json', Authorization: `Bearer ${token}` } }

  return {
    catalogKey: 'supabase',
    testAccess: async () => [await testAccess(`${API_URL}/projects`, access)],
  }
}
