import type { IRStyle, IRColor, FigmaFill, Warning } from './ir'
import { warn } from './warnings'

interface StyleSource {
  id?: string
  name: string
  fills: FigmaFill[]
  strokes: Array<{ color?: { r: number; g: number; b: number; a: number } }>
  strokeWeight: number
  cornerRadius: number
  opacity: number
}

export function buildStyle(node: StyleSource, warnings: Warning[]): IRStyle {
  return {
    bgColor: extractBgColor(node, warnings),
    bgOpa: extractBgOpa(node),
    borderWidth: Math.round(node.strokeWeight) || 0,
    radius: Math.round(node.cornerRadius) || 0,
    opa: Math.round(node.opacity * 255),
  }
}

function extractBgColor(node: StyleSource, warnings: Warning[]): IRColor {
  const solid = node.fills.find(f => f.type === 'SOLID' && f.visible !== false)
  if (solid?.color) return toIRColor(solid.color)

  const grad = node.fills.find(
    f =>
      (f.type === 'GRADIENT_LINEAR' ||
        f.type === 'GRADIENT_RADIAL' ||
        f.type === 'GRADIENT_ANGULAR') &&
      f.visible !== false
  )
  if (grad?.gradientStops?.length) {
    warn(
      warnings,
      'GRADIENT_FLATTENED',
      `"${node.name}" uses a gradient — LVGL doesn't support gradients, using the first stop color`,
      node.id,
      node.name
    )
    return toIRColor(grad.gradientStops[0].color)
  }

  return { r: 0, g: 0, b: 0 }
}

function extractBgOpa(node: StyleSource): number {
  const solid = node.fills.find(f => f.type === 'SOLID' && f.visible !== false)
  if (!solid) return 0
  const alpha = solid.color?.a ?? 1
  const fillOpa = solid.opacity ?? 1
  return Math.round(alpha * fillOpa * node.opacity * 255)
}

export function toIRColor(c: { r: number; g: number; b: number }): IRColor {
  return {
    r: Math.round(c.r * 255),
    g: Math.round(c.g * 255),
    b: Math.round(c.b * 255),
  }
}
