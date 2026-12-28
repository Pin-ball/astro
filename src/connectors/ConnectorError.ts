export type ConnectorFailure =
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'rate-limited'
  | 'unavailable'
  | 'unexpected-response'

export class ConnectorError extends Error {
  readonly failure: ConnectorFailure
  readonly status: number | undefined

  constructor(failure: ConnectorFailure, status?: number) {
    super(status === undefined ? failure : `${failure} (${status})`)
    this.name = 'ConnectorError'
    this.failure = failure
    this.status = status
  }
}
