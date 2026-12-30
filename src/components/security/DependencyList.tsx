import type { DependencyAlert } from '@src/domain/security'
import { DependencyRow } from './DependencyRow'
import { OtherDependencies } from './OtherDependencies'

const FIRST_DEPENDENCIES = 5

export function DependencyList({ alerts }: { alerts: readonly DependencyAlert[] }) {
  return (
    <>
      {alerts.slice(0, FIRST_DEPENDENCIES).map((alert) => (
        <DependencyRow key={alert.name} alert={alert} />
      ))}
      <OtherDependencies alerts={alerts.slice(FIRST_DEPENDENCIES)} />
    </>
  )
}
