import {
  CARD_HEIGHT_PX,
  CARD_WIDTH_PX,
  HEADING_HEIGHT_PX,
  placeNodes,
} from '@src/components/map/placeNodes'
import { arrangeGraph } from '@src/domain/graph/arrangeGraph'
import { buildGraph } from '@src/domain/graph/buildGraph'
import { expect, it } from 'vitest'
import { createLink, createProject } from '../domain/graph/graphFixtures'

const PROJECTS = [
  createProject({
    name: 'shop',
    links: [
      createLink('github', 'repository'),
      createLink('neon', 'database'),
      createLink('supabase', 'database'),
      createLink('brevo', 'email'),
    ],
  }),
  createProject({ name: 'blog', state: 'paused' }),
]

it('never overlaps two nodes', () => {
  const boxes = placeNodes(arrangeGraph(buildGraph(PROJECTS))).map(({ kind, x, y }) => ({
    x,
    top: y,
    bottom: y + (kind === 'heading' ? HEADING_HEIGHT_PX : CARD_HEIGHT_PX),
  }))
  const overlaps = boxes.flatMap((box, index) =>
    boxes
      .slice(index + 1)
      .filter(
        (other) =>
          Math.abs(other.x - box.x) < CARD_WIDTH_PX &&
          other.top < box.bottom &&
          box.top < other.bottom,
      ),
  )

  expect(boxes).toHaveLength(11)
  expect(overlaps).toEqual([])
})

it('centers each column on the same line', () => {
  const nodes = placeNodes(arrangeGraph(buildGraph(PROJECTS)))
  const centers = [...Map.groupBy(nodes, ({ x }) => x).values()].map((column) => {
    const bottom = Math.max(...column.map(({ y }) => y)) + CARD_HEIGHT_PX

    return (Math.min(...column.map(({ y }) => y)) + bottom) / 2
  })

  expect(new Set(centers).size).toBe(1)
})

it('starts on the left when no service comes before the projects', () => {
  const nodes = placeNodes(arrangeGraph(buildGraph([createProject({ name: 'alone' })])))

  expect(nodes.map(({ id, x }) => [id, x])).toEqual([
    ['group-unhosted', 0],
    ['alone', 0],
  ])
})
