import type { FigmaNodeSnapshot, FigmaFill, FigmaStroke } from '../generator/ir'
import { resolveComponentSymbol } from '../shared/symbolMap'

export function extractSnapshot(node: SceneNode): FigmaNodeSnapshot {
  const snap: FigmaNodeSnapshot = {
    id: node.id,
    name: node.name,
    type: node.type,
    visible: 'visible' in node ? (node as BaseNode & { visible: boolean }).visible : true,
    x: 'x' in node ? (node as { x: number }).x : 0,
    y: 'y' in node ? (node as { y: number }).y : 0,
    width: 'width' in node ? (node as { width: number }).width : 0,
    height: 'height' in node ? (node as { height: number }).height : 0,
    fills: extractFills(node),
    strokes: extractStrokes(node),
    strokeWeight: extractStrokeWeight(node),
    cornerRadius: extractCornerRadius(node),
    opacity: 'opacity' in node ? (node as { opacity: number }).opacity : 1,
  }

  // TEXT node extras
  if (node.type === 'TEXT') {
    const t = node as TextNode
    snap.characters = t.characters
    snap.fontSize = typeof t.fontSize === 'number' ? t.fontSize : 36
    if (t.fills && Array.isArray(t.fills)) {
      const solid = (t.fills as readonly Paint[]).find(
        f => f.type === 'SOLID' && f.visible !== false
      ) as SolidPaint | undefined
      if (solid) {
        snap.textFillColor = {
          r: solid.color.r,
          g: solid.color.g,
          b: solid.color.b,
        }
      }
    }
  }

  // Auto-layout properties
  if ('layoutMode' in node) {
    const f = node as FrameNode
    snap.layoutMode = f.layoutMode
    snap.primaryAxisAlignItems = f.primaryAxisAlignItems
    snap.counterAxisAlignItems = f.counterAxisAlignItems
    snap.itemSpacing = f.itemSpacing
    snap.paddingLeft = f.paddingLeft
    snap.paddingRight = f.paddingRight
    snap.paddingTop = f.paddingTop
    snap.paddingBottom = f.paddingBottom
  }

  // pluginData overrides
  const lvglWidget = node.getPluginData('lvgl.widget')
  if (lvglWidget) snap.lvglWidget = lvglWidget

  let hasSymbol = false
  const lvglSymbolData = node.getPluginData('lvgl.symbol')
  if (lvglSymbolData) {
    snap.lvglSymbol = lvglSymbolData
    hasSymbol = true
  } else if (node.type === 'INSTANCE') {
    // Auto-detect LVGL symbol from Figma component library name.
    // Works with Material Icons, Material Symbols, Feather, Heroicons, etc.
    const compName = (node as InstanceNode).mainComponent?.name
    if (compName) {
      const sym = resolveComponentSymbol(compName)
      if (sym) {
        snap.lvglSymbol = sym
        hasSymbol = true
      }
    }
  }

  // Children (symbol nodes are leaves — no children needed)
  // Guard: some Figma nodes pass the 'children' check but throw on access (internal Figma error)
  if ('children' in node && !hasSymbol) {
    try {
      const parent = node as ChildrenMixin
      snap.children = parent.children.map(c => extractSnapshot(c as SceneNode))
    } catch {
      // treat as leaf — Figma threw accessing .children (broken instance / detached component)
    }
  }

  return snap
}

function extractFills(node: SceneNode): FigmaFill[] {
  if (!('fills' in node)) return []
  const fills = (node as GeometryMixin).fills
  if (!Array.isArray(fills)) return []

  return (fills as readonly Paint[]).map(f => {
    const fill: FigmaFill = { type: f.type as FigmaFill['type'], visible: f.visible }
    if (f.type === 'SOLID') {
      fill.color = { r: f.color.r, g: f.color.g, b: f.color.b, a: f.opacity ?? 1 }
    } else if (f.type === 'IMAGE') {
      const img = f as ImagePaint
      fill.imageHash = img.imageHash ?? undefined
    } else if (
      f.type === 'GRADIENT_LINEAR' ||
      f.type === 'GRADIENT_RADIAL' ||
      f.type === 'GRADIENT_ANGULAR'
    ) {
      const g = f as GradientPaint
      fill.gradientStops = g.gradientStops.map(s => ({
        color: { r: s.color.r, g: s.color.g, b: s.color.b, a: s.color.a },
        position: s.position,
      }))
    }
    return fill
  })
}

function extractStrokes(node: SceneNode): FigmaStroke[] {
  if (!('strokes' in node)) return []
  const strokes = (node as GeometryMixin).strokes
  if (!Array.isArray(strokes)) return []

  return (strokes as readonly Paint[])
    .filter(s => s.type === 'SOLID')
    .map(s => {
      const solid = s as SolidPaint
      return {
        type: 'SOLID',
        color: { r: solid.color.r, g: solid.color.g, b: solid.color.b, a: solid.opacity ?? 1 },
      }
    })
}

function extractStrokeWeight(node: SceneNode): number {
  if (!('strokeWeight' in node)) return 0
  const sw = (node as MinimalStrokesMixin).strokeWeight
  return typeof sw === 'number' ? sw : 0
}

function extractCornerRadius(node: SceneNode): number {
  if (!('cornerRadius' in node)) return 0
  const cr = (node as CornerMixin).cornerRadius
  return typeof cr === 'number' ? cr : 0
}
