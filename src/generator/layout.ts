import type { IRLayout, IRFlex, Warning } from './ir'
import { warn } from './warnings'

const SCREEN_W = 368
const SCREEN_H = 448

interface LayoutSource {
  id?: string
  name: string
  x: number
  y: number
  width: number
  height: number
  layoutMode?: string
  primaryAxisAlignItems?: string
  counterAxisAlignItems?: string
  itemSpacing?: number
  paddingLeft?: number
  paddingRight?: number
  paddingTop?: number
  paddingBottom?: number
}

const MAIN_ALIGN: Record<string, string> = {
  MIN: 'LV_FLEX_ALIGN_START',
  CENTER: 'LV_FLEX_ALIGN_CENTER',
  MAX: 'LV_FLEX_ALIGN_END',
  SPACE_BETWEEN: 'LV_FLEX_ALIGN_SPACE_BETWEEN',
}

const CROSS_ALIGN: Record<string, string> = {
  MIN: 'LV_FLEX_ALIGN_START',
  CENTER: 'LV_FLEX_ALIGN_CENTER',
  MAX: 'LV_FLEX_ALIGN_END',
  BASELINE: 'LV_FLEX_ALIGN_CENTER',
}

export function buildLayout(
  node: LayoutSource,
  warnings: Warning[],
  coordOffset: { x: number; y: number } = { x: 0, y: 0 }
): IRLayout {
  const x = Math.round(node.x) - coordOffset.x
  const y = Math.round(node.y) - coordOffset.y
  const w = Math.round(node.width)
  const h = Math.round(node.height)
  const usePct = w >= 360

  if (x + w > SCREEN_W || y + h > SCREEN_H || x < 0 || y < 0) {
    warn(
      warnings,
      'OUT_OF_BOUNDS',
      `"${node.name}" overflows the screen — position (${x}, ${y}), size ${w}×${h} (screen is 368×448)`,
      node.id,
      node.name
    )
  }

  let flex: IRFlex | undefined
  if (node.layoutMode && node.layoutMode !== 'NONE') {
    flex = {
      flow: node.layoutMode === 'HORIZONTAL' ? 'LV_FLEX_FLOW_ROW' : 'LV_FLEX_FLOW_COLUMN',
      mainAlign: MAIN_ALIGN[node.primaryAxisAlignItems ?? 'MIN'] ?? 'LV_FLEX_ALIGN_START',
      crossAlign: CROSS_ALIGN[node.counterAxisAlignItems ?? 'MIN'] ?? 'LV_FLEX_ALIGN_START',
      trackAlign: 'LV_FLEX_ALIGN_START',
      gap: Math.round(node.itemSpacing ?? 0),
      padLeft: Math.round(node.paddingLeft ?? 0),
      padRight: Math.round(node.paddingRight ?? 0),
      padTop: Math.round(node.paddingTop ?? 0),
      padBottom: Math.round(node.paddingBottom ?? 0),
    }
  }

  return { x, y, w, h, usePct, flex }
}
