import type { RequestAccess } from '@src/connectors/request'
import { requestJson } from '@src/connectors/request'
import type { Runtime, SupportEnd } from '@src/domain/supportEnd'
import { z } from 'zod'

const PRODUCT = z.object({
  result: z.object({
    releases: z.array(
      z.object({
        name: z.string(),
        isLts: z.boolean(),
        isEol: z.boolean(),
        eolFrom: z.iso.date().nullable(),
      }),
    ),
  }),
})

const API_URL = 'https://endoflife.date/api/v1/products'
const ACCESS: RequestAccess = { headers: { Accept: 'application/json' } }

export async function findSupportEnds(runtimes: readonly Runtime[]): Promise<SupportEnd[]> {
  const groups = [...Map.groupBy(runtimes, ({ product }) => product)]

  const supportEnds = await Promise.all(
    groups.map(async ([product, productRuntimes]) => {
      const { result } = await requestJson(new URL(`${API_URL}/${product}/`), ACCESS, PRODUCT)
      const advisedVersion = result.releases.find(({ isLts, isEol }) => isLts && !isEol)?.name

      return productRuntimes.flatMap((runtime) => {
        const release = result.releases.find(({ name }) => name === runtime.version)

        return release?.eolFrom
          ? [
              {
                ...runtime,
                endsAt: new Date(release.eolFrom),
                advisedVersion:
                  advisedVersion && Number(advisedVersion) > Number(runtime.version)
                    ? advisedVersion
                    : null,
              },
            ]
          : []
      })
    }),
  )

  return supportEnds.flat()
}
