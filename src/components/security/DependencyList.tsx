import type { PackageAlert } from '@src/domain/security'
import { groupByDependency } from '@src/domain/security'
import { DependencyRow } from './DependencyRow'
import { OtherDependencies } from './OtherDependencies'

const FIRST_DEPENDENCIES = 5

export function DependencyList({ packages }: { packages: readonly PackageAlert[] }) {
  const dependencies = groupByDependency(packages)

  return (
    <>
      {dependencies.slice(0, FIRST_DEPENDENCIES).map((alert) => (
        <DependencyRow key={alert.name} alert={alert} />
      ))}
      <OtherDependencies alerts={dependencies.slice(FIRST_DEPENDENCIES)} />
    </>
  )
}
