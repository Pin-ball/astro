import { DetailRow } from '@src/components/detail/DetailRow'
import { File } from 'lucide-react'

type FileRowProps = {
  readonly path: string
  readonly repository: string
  readonly url?: string
}

export function FileRow({ path, repository, url }: FileRowProps) {
  return <DetailRow icon={<File />} title={path} detail={repository} url={url} />
}
