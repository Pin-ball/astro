import { AdvisoryCount } from '@src/components/security/AdvisoryCount'
import { PackageCount } from '@src/components/security/PackageCount'
import type { DependencyUpdate } from '@src/domain/attention'
import { environmentOf, packagesOf } from '@src/domain/attention'
import { countAdvisories } from '@src/domain/security'
import { DevelopmentTag } from './DevelopmentTag'

export function DependencyFacts({ action }: { action: DependencyUpdate }) {
  const packages = packagesOf(action)
  const packageCount = new Set(packages.map(({ name }) => name)).size

  return (
    <>
      {environmentOf(action) === 'development' && <DevelopmentTag />}
      {packageCount > 1 && <PackageCount count={packageCount} />}
      <AdvisoryCount count={countAdvisories(packages)} />
    </>
  )
}
