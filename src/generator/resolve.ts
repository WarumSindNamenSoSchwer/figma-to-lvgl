import type { WidgetKind } from './ir'

export type ResolvedKind = WidgetKind | 'container' | 'skip'

export interface Resolvable {
  type: string
  name: string
  visible: boolean
  fills?: Array<{ type: string; visible?: boolean }>
  children?: unknown[]
  lvglWidget?: string
  lvglSymbol?: string
}

export function resolveKind(node: Resolvable): ResolvedKind {
  if (!node.visible) return 'skip'

  // 0. Symbol tag — always a label, highest priority
  if (node.lvglSymbol) return 'label'

  // 1. pluginData override
  if (node.lvglWidget) {
    const k = node.lvglWidget
    if (['label', 'image', 'button', 'line', 'obj', 'container'].includes(k)) {
      return k as ResolvedKind
    }
  }

  // 2. name prefix (case-insensitive)
  const lower = node.name.toLowerCase()
  if (lower.startsWith('btn/')) return 'button'
  if (lower.startsWith('label/') || lower.startsWith('data/')) return 'label'
  if (lower.startsWith('img/')) return 'image'
  if (lower.startsWith('line/')) return 'line'
  if (lower.startsWith('obj/')) return 'obj'
  if (lower.startsWith('container/')) return 'container'

  // 3. auto-infer from Figma type
  switch (node.type) {
    case 'TEXT':
      return 'label'
    case 'LINE':
    case 'VECTOR':
      return 'line'
    case 'ELLIPSE':
      return 'obj'
    case 'RECTANGLE': {
      const hasImageFill = (node.fills ?? []).some(
        f => f.type === 'IMAGE' && f.visible !== false
      )
      return hasImageFill ? 'image' : 'obj'
    }
    case 'FRAME':
    case 'GROUP':
    case 'COMPONENT':
    case 'INSTANCE': {
      const hasChildren = (node.children ?? []).length > 0
      return hasChildren ? 'container' : 'obj'
    }
    default:
      return 'obj'
  }
}

export function isDynamic(name: string): boolean {
  return name.toLowerCase().startsWith('data/')
}
