// Dashboard themes: token overrides on the board's own container only. No orange, no status hues.
import type { ThemeId } from './model'

export const THEMES: Record<ThemeId, { label: string; description: string; className: string }> = {
  default: { label: 'Default', description: 'White cards on the page canvas.', className: '' },
  slate: { label: 'Slate', description: 'Cards on a darker grey board.', className: 'dash-theme-slate' },
  contrast: { label: 'Contrast', description: 'Stronger borders and headings.', className: 'dash-theme-contrast' },
  soft: { label: 'Soft accent', description: 'A light wash of the accent colour.', className: 'dash-theme-soft' },
}

export const THEME_OPTIONS = Object.entries(THEMES) as [ThemeId, (typeof THEMES)[ThemeId]][]
