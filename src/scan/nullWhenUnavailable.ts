import { ConnectorError } from '@src/connectors/ConnectorError'

export async function nullWhenUnavailable<Value>(reading: Promise<Value>): Promise<Value | null> {
  try {
    return await reading
  } catch (error) {
    if (error instanceof ConnectorError) return null

    throw error
  }
}
