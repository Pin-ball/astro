import { CircleQuestionMark } from 'lucide-react'

export function QuestionTile() {
  return (
    <span
      aria-hidden="true"
      className="border-ring grid size-8 shrink-0 place-items-center rounded-[9px] border border-dashed [&_svg]:size-4"
    >
      <CircleQuestionMark />
    </span>
  )
}
