// Plugin main — runs in the Figma sandbox (no DOM, no canvas).
// Owns all Figma API calls; sends plain JSON messages to the UI iframe.

import { getSelectedFrames } from './main/selection'
import { extractSnapshot } from './main/extract'
import { exportImagePngs } from './main/exportImages'
import { setWidgetOverride, clearWidgetOverride, getWidgetOverride, setSymbol } from './main/pluginData'
import { LVGL_SYMBOLS, symbolSvg } from './shared/symbols'

figma.showUI(__html__, { width: 250, height: 290, title: 'Figma → LVGL' })

figma.on('drop', (event: DropEvent) => {
  const meta = event.dropMetadata as { macro?: string } | undefined
  if (!meta?.macro) return true  // not our drop — let Figma handle natively
  insertSymbolNode(meta.macro, {
    node: event.node,
    x: event.x,
    y: event.y,
    absoluteX: event.absoluteX,
    absoluteY: event.absoluteY,
  })
  return false
})

figma.on('selectionchange', () => {
  const sel = figma.currentPage.selection
  const frames = sel.filter(n => n.type === 'FRAME')
  figma.ui.postMessage({
    type: 'SELECTION_CHANGE',
    payload: {
      frameNames: frames.map(f => f.name),
      singleNode: sel.length === 1 ? {
        nodeId: sel[0].id,
        nodeName: sel[0].name,
        currentOverride: getWidgetOverride(sel[0]),
      } : null,
    },
  })
})

// Handle drag-and-drop of symbol icons from the Icons tab.
// Figma only forwards text/plain items from the plugin iframe — custom MIME types are stripped.

interface DropPosition {
  node: BaseNode | null
  x: number        // relative to event.node (frame-local when dropped on a frame)
  y: number
  absoluteX: number // canvas-absolute always
  absoluteY: number
}

// Types that can host children and are valid drop targets (PAGE handled separately)
const HOST_TYPES = new Set(['FRAME', 'COMPONENT', 'INSTANCE', 'GROUP', 'SECTION'])

// Inserts an LVGL symbol as a real vector node (white, 36 px, recolorable).
// Tagged with lvgl.symbol pluginData so the generator emits the right macro.
// Fully synchronous — no loadFontAsync needed.
function insertSymbolNode(macro: string, pos: DropPosition): void {
  try {
    const sym = LVGL_SYMBOLS.find(s => s.macro === macro)
    if (!sym) return
    const frame = figma.createNodeFromSvg(symbolSvg(sym))
    const host: FrameNode | GroupNode | PageNode =
      (pos.node && pos.node.type !== 'PAGE' && HOST_TYPES.has(pos.node.type))
        ? (pos.node as FrameNode | GroupNode) : figma.currentPage
    let vec: VectorNode
    const kids = frame.children
    if (kids.length === 1) {
      vec = kids[0] as VectorNode
      host.appendChild(vec)
      frame.remove()
    } else {
      // Compound SVG (multi-path): flatten to single VectorNode
      vec = figma.flatten([frame])
      if (host !== figma.currentPage) host.appendChild(vec)
    }
    const aspect = vec.width > 0 ? vec.height / vec.width : 1
    vec.resize(36, Math.round(36 * aspect))
    vec.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 1 }]
    vec.name = 'icon/' + macro.replace('LV_SYMBOL_', '').toLowerCase()
    setSymbol(vec, macro)
    if (host === figma.currentPage) {
      vec.x = pos.absoluteX - vec.width / 2
      vec.y = pos.absoluteY - vec.height / 2
    } else {
      vec.x = pos.x - vec.width / 2
      vec.y = pos.y - vec.height / 2
    }
    figma.currentPage.selection = [vec]
  } catch (err) {
    figma.notify('Icon-Insert fehlgeschlagen: ' + String(err))
  }
}

figma.ui.onmessage = async (msg: { type: string; payload?: unknown }) => {
  switch (msg.type) {
    case 'GENERATE': {
      try {
        const frames = getSelectedFrames()
        if (frames.length === 0) {
          figma.ui.postMessage({
            type: 'ERROR',
            payload: { message: 'Select at least one Frame to export.' },
          })
          return
        }

        const snapshots = frames.map(f => extractSnapshot(f))
        const pngMap = await exportImagePngs(snapshots)

        const pngSerial: Record<string, number[]> = {}
        for (const [hash, bytes] of pngMap) {
          pngSerial[hash] = Array.from(bytes)
        }

        figma.ui.postMessage({
          type: 'SNAPSHOT',
          payload: { snapshots, pngMap: pngSerial },
        })
      } catch (err) {
        figma.ui.postMessage({
          type: 'ERROR',
          payload: { message: String(err) },
        })
      }
      break
    }

    case 'INSERT_SYMBOL': {
      // Click-fallback from Icons tab (no drag).
      // Selected frame/group → insert at center; otherwise → viewport center on page.
      const { macro } = msg.payload as { macro: string }
      const sel = figma.currentPage.selection
      const selHost = sel.length === 1 && HOST_TYPES.has(sel[0].type)
        ? (sel[0] as FrameNode | GroupNode)
        : null

      if (selHost) {
        insertSymbolNode(macro, {
          node: selHost,
          x: selHost.width / 2,
          y: selHost.height / 2,
          absoluteX: (selHost.absoluteBoundingBox?.x ?? 0) + selHost.width / 2,
          absoluteY: (selHost.absoluteBoundingBox?.y ?? 0) + selHost.height / 2,
        })
      } else {
        const center = figma.viewport.center
        insertSymbolNode(macro, {
          node: null,
          x: center.x,
          y: center.y,
          absoluteX: center.x,
          absoluteY: center.y,
        })
      }
      break
    }

    case 'SET_OVERRIDE': {
      const { nodeId, widget } = msg.payload as { nodeId: string; widget: string }
      const node = await figma.getNodeByIdAsync(nodeId)
      if (node && 'getPluginData' in node) {
        if (widget) {
          setWidgetOverride(node as SceneNode, widget)
        } else {
          clearWidgetOverride(node as SceneNode)
        }
      }
      break
    }

    case 'FOCUS_NODE': {
      const { nodeId } = msg.payload as { nodeId: string }
      const node = await figma.getNodeByIdAsync(nodeId)
      if (node && 'type' in node) {
        figma.currentPage.selection = [node as SceneNode]
        figma.viewport.scrollAndZoomIntoView([node as SceneNode])
      }
      break
    }

    case 'RESIZE': {
      const { w, h } = msg.payload as { w: number; h: number }
      figma.ui.resize(w, h)
      break
    }

    case 'CLOSE':
      figma.closePlugin()
      break
  }
}
