import type { FontPx, Warning } from './ir'
import { warn } from './warnings'

const VALID_FONTS: FontPx[] = [20, 32, 36, 48]

export function snapFont(
  px: number,
  warnings: Warning[],
  nodeId?: string,
  nodeName?: string
): FontPx {
  let best: FontPx = VALID_FONTS[0]
  let bestDelta = Math.abs(px - best)

  for (const f of VALID_FONTS) {
    const d = Math.abs(px - f)
    if (d < bestDelta || (d === bestDelta && f > best)) {
      best = f
      bestDelta = d
    }
  }

  if (bestDelta > 6) {
    warn(
      warnings,
      'FONT_SNAP',
      `Font ${px}px → ${best}px (no exact LVGL match, off by ${bestDelta}px — valid sizes: 20, 32, 36, 48)`,
      nodeId,
      nodeName
    )
  }

  return best
}
