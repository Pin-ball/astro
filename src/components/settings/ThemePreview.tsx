import type { Theme } from '@src/preferences/theme'

const DARK_PANES = ['#303038', '#111115']
const LIGHT_PANES = ['#d3d3d8', '#ffffff']

const PREVIEWS: Record<Theme, { readonly background: string; readonly panes: readonly string[] }> =
  {
    dark: { background: '#1c1c21', panes: DARK_PANES },
    light: { background: '#e9e9ec', panes: LIGHT_PANES },
    system: {
      background: 'linear-gradient(90deg, #1c1c21 50%, #e9e9ec 50%)',
      panes: ['#111115', '#ffffff'],
    },
  }

export function ThemePreview({ theme }: { theme: Theme }) {
  const { background, panes } = PREVIEWS[theme]

  return (
    <span
      aria-hidden="true"
      className="grid h-21 grid-cols-2 gap-1.5 rounded-lg p-2"
      style={{ background }}
    >
      {panes.map((pane) => (
        <span key={pane} className="rounded-[5px]" style={{ background: pane }} />
      ))}
    </span>
  )
}
