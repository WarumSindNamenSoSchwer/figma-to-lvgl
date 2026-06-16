import type {
  FigmaNodeSnapshot,
  FigmaFill,
  IRScreen,
  IRContainer,
  IRWidget,
  IRImage,
  Warning,
} from './ir'
import { resolveKind, isDynamic } from './resolve'
import { NamingRegistry, VarRegistry, lcFirst } from './naming'
import { buildLayout } from './layout'
import { buildStyle, toIRColor } from './style'
import { snapFont } from './fonts'
import { warn } from './warnings'

export function walkProject(
  frames: FigmaNodeSnapshot[],
  imageMap: Map<string, IRImage>,
  naming: NamingRegistry
): { screens: IRScreen[]; warnings: Warning[] } {
  const warnings: Warning[] = []
  const screens: IRScreen[] = []

  for (const frame of frames) {
    if (!frame.visible) continue
    if (frame.type !== 'FRAME' && frame.type !== 'COMPONENT') continue
    screens.push(walkScreen(frame, naming, imageMap, warnings))
  }

  return { screens, warnings }
}

function walkScreen(
  frame: FigmaNodeSnapshot,
  naming: NamingRegistry,
  imageMap: Map<string, IRImage>,
  warnings: Warning[]
): IRScreen {
  const className = naming.allocClass(frame.name, 'Screen')
  const style = buildStyle(frame, warnings)
  const containers: IRContainer[] = []

  for (const child of frame.children ?? []) {
    const kind = resolveKind(child)
    if (kind === 'skip') continue

    if (kind === 'container') {
      containers.push(walkContainer(child, naming, imageMap, warnings))
    } else {
      // Lone leaf in screen → wrap in a synthetic single-widget container
      const synth = wrapAsContainer(child, naming, kind, imageMap, warnings)
      if (synth) containers.push(synth)
    }
  }

  return {
    className,
    fileBase: lcFirst(className),
    bgColor: style.bgColor,
    containers,
  }
}

function walkContainer(
  node: FigmaNodeSnapshot,
  naming: NamingRegistry,
  imageMap: Map<string, IRImage>,
  warnings: Warning[],
  coordOffset: { x: number; y: number } = { x: 0, y: 0 }
): IRContainer {
  const className = naming.allocClass(node.name, 'Container')
  const layout = buildLayout(node, warnings, coordOffset)
  const style = buildStyle(node, warnings)
  const varReg = new VarRegistry()

  // GROUP nodes don't establish their own coordinate system in Figma —
  // children's x,y are in the GROUP's parent frame's coordinate space.
  // Subtract the GROUP's raw position so children become GROUP-relative.
  const childOffset: { x: number; y: number } = node.type === 'GROUP'
    ? { x: Math.round(node.x), y: Math.round(node.y) }
    : { x: 0, y: 0 }

  const widgets: IRWidget[] = []
  const children: IRContainer[] = []
  const dynamicMembers: string[] = []

  for (const child of node.children ?? []) {
    const kind = resolveKind(child)
    if (kind === 'skip') continue

    if (kind === 'container') {
      children.push(walkContainer(child, naming, imageMap, warnings, childOffset))
    } else {
      const w = buildWidget(child, kind, varReg, imageMap, warnings, childOffset)
      if (w) {
        widgets.push(w)
        if (w.dynamic) dynamicMembers.push(w.varName)
      }
    }
  }

  return {
    className,
    fileBase: lcFirst(className),
    layout,
    style,
    widgets,
    children,
    hasDynamic: dynamicMembers.length > 0,
    dynamicMembers,
  }
}

function wrapAsContainer(
  node: FigmaNodeSnapshot,
  naming: NamingRegistry,
  kind: Exclude<ReturnType<typeof resolveKind>, 'container' | 'skip'>,
  imageMap: Map<string, IRImage>,
  warnings: Warning[]
): IRContainer | null {
  const className = naming.allocClass(node.name, 'Container')
  const layout = buildLayout(node, warnings)
  const style = buildStyle(node, warnings)
  const varReg = new VarRegistry()
  const w = buildWidget(node, kind, varReg, imageMap, warnings)
  if (!w) return null
  // Widget is the sole content of the wrapper — position is (0,0) within it
  w.layout = { ...w.layout, x: 0, y: 0 }

  return {
    className,
    fileBase: lcFirst(className),
    layout,
    style,
    widgets: [w],
    children: [],
    hasDynamic: w.dynamic ?? false,
    dynamicMembers: w.dynamic ? [w.varName] : [],
  }
}

function buildWidget(
  node: FigmaNodeSnapshot,
  kind: Exclude<ReturnType<typeof resolveKind>, 'container' | 'skip'>,
  varReg: VarRegistry,
  imageMap: Map<string, IRImage>,
  warnings: Warning[],
  coordOffset: { x: number; y: number } = { x: 0, y: 0 }
): IRWidget | null {
  const varName = varReg.alloc(node.name, kind)
  const layout = buildLayout(node, warnings, coordOffset)
  const style = buildStyle(node, warnings)
  const dynamic = isDynamic(node.name)

  const widget: IRWidget = { kind, varName, layout, style, dynamic }

  switch (kind) {
    case 'label': {
      if (node.lvglSymbol) {
        // LVGL built-in symbol — emit as unquoted macro
        widget.text = node.lvglSymbol
        widget.textIsSymbol = true
        widget.font = snapFont(node.height ?? 36, warnings, node.id, node.name)
        // Use first solid fill color from the vector node, default white
        const solidFill = (node.fills ?? []).find(
          f => f.type === 'SOLID' && f.visible !== false
        )
        widget.textColor = solidFill?.color
          ? toIRColor(solidFill.color)
          : { r: 255, g: 255, b: 255 }
      } else {
        widget.text = node.characters ?? ''
        widget.font = snapFont(node.fontSize ?? 36, warnings, node.id, node.name)
        widget.textColor = node.textFillColor
          ? toIRColor(node.textFillColor)
          : { r: 255, g: 255, b: 255 }
      }
      break
    }
    case 'image': {
      const imgFill = (node.fills ?? []).find(
        f => f.type === 'IMAGE' && f.visible !== false
      ) as (FigmaFill & { imageHash?: string }) | undefined
      if (imgFill?.imageHash) {
        const img = imageMap.get(imgFill.imageHash)
        if (img) widget.imageRef = img.symbol
      }
      break
    }
    case 'line': {
      widget.linePoints = [
        { x: 0, y: 0 },
        { x: Math.round(node.width), y: Math.round(node.height) },
      ]
      const stroke = node.strokes?.[0]
      widget.lineColor = stroke?.color ? toIRColor(stroke.color) : { r: 255, g: 255, b: 255 }
      widget.lineWidth = Math.round(node.strokeWeight) || 1
      break
    }
    case 'button': {
      const textChild = (node.children ?? []).find(c => c.type === 'TEXT')
      widget.caption = textChild?.characters ?? node.name
      widget.captionFont = snapFont(textChild?.fontSize ?? 36, warnings, node.id, node.name)
      widget.captionColor = textChild?.textFillColor
        ? toIRColor(textChild.textFillColor)
        : { r: 255, g: 255, b: 255 }
      break
    }
    case 'obj':
      // plain rect — no extra fields
      break
    default: {
      warn(warnings, 'UNMAPPABLE_WIDGET', `"${node.name}" couldn't be mapped to a widget — use the Override tab to assign one`, node.id, node.name)
      return null
    }
  }

  return widget
}

// Scan all snapshots to collect image hashes without a full IR walk
export function collectImageHashes(
  frames: FigmaNodeSnapshot[]
): Map<string, string> {
  const result = new Map<string, string>()
  for (const f of frames) scanNodeHashes(f, result)
  return result
}

function scanNodeHashes(node: FigmaNodeSnapshot, out: Map<string, string>): void {
  for (const fill of node.fills ?? []) {
    if (fill.type === 'IMAGE' && fill.imageHash && !out.has(fill.imageHash)) {
      out.set(fill.imageHash, node.name)
    }
  }
  for (const child of node.children ?? []) {
    scanNodeHashes(child, out)
  }
}
