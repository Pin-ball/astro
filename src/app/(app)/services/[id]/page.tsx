import { loadServices } from '@src/app/loaders'
import { ServiceDetail } from '@src/components/services/ServiceDetail'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

async function findService(params: PageProps<'/services/[id]'>['params']) {
  const [{ id }, services] = await Promise.all([params, loadServices()])
  return services.find((service) => service.id === id)
}

export async function generateMetadata({ params }: PageProps<'/services/[id]'>): Promise<Metadata> {
  const service = await findService(params)
  return service ? { title: service.name } : {}
}

export default async function ServicePage({ params }: PageProps<'/services/[id]'>) {
  const service = await findService(params)
  if (!service) notFound()

  return <ServiceDetail service={service} />
}
