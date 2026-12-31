import type { AccessTest } from '@src/domain/connection'
import { ConnectorError } from './ConnectorError'
import type { RequestAccess } from './request'
import { requestNothing } from './request'

export async function testAccess(
  url: string,
  access: RequestAccess,
  name: string | null = null,
): Promise<AccessTest> {
  try {
    await requestNothing(new URL(url), access)

    return { name, failure: null }
  } catch (error) {
    if (!(error instanceof ConnectorError)) throw error

    return { name, failure: error.failure }
  }
}
