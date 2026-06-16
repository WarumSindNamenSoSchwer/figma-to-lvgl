import JSZip from 'jszip'
import { generateProject } from '../generator/generateProject'
import type { FigmaNodeSnapshot, Warning } from '../generator/ir'
import { LVGL_SYMBOLS, symbolSvg } from '../shared/symbols'

// ── State ────────────────────────────────────────────────────────────────────

let currentFiles = new Map<string, string>()
let currentWarnings: Warning[] = []
let selectedNodeId: string | null = null
let selectedFile: string | null = null

// ── DOM refs ─────────────────────────────────────────────────────────────────

const generateBtn = document.getElementById('generateBtn') as HTMLButtonElement
const downloadBtn = document.getElementById('downloadBtn') as HTMLButtonElement
const copyBtn = document.getElementById('copyBtn') as HTMLButtonElement
const fileTree = document.getElementById('fileTree')!
const codeView = document.getElementById('codeView')!
const statusMsg = document.getElementById('statusMsg')!
const warnBadge = document.getElementById('warnBadge')!
const warningsPanel = document.getElementById('warningsPanel')!
const overrideHint = document.getElementById('overrideHint')!
const nodeInfo = document.getElementById('nodeInfo') as HTMLElement
const overrideNodeName = document.getElementById('overrideNodeName')!
const widgetSelect = document.getElementById('widgetSelect') as HTMLSelectElement
const applyOverrideBtn = document.getElementById('applyOverrideBtn') as HTMLButtonElement
const clearOverrideBtn = document.getElementById('clearOverrideBtn') as HTMLButtonElement
const iconGrid = document.getElementById('iconGrid')!
const iconSearch = document.getElementById('iconSearch') as HTMLInputElement
const frameLabel = document.getElementById('frameLabel')!

// ── Tab switching ─────────────────────────────────────────────────────────────

document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const target = (tab as HTMLElement).dataset.tab!
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'))
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'))
    tab.classList.add('active')
    document.getElementById(`tab-${target}`)?.classList.add('active')
  })
})

// ── Generate ──────────────────────────────────────────────────────────────────

generateBtn.addEventListener('click', () => {
  setStatus('Extracting...', '')
  parent.postMessage({ pluginMessage: { type: 'GENERATE' } }, '*')
})

// ── Icons tab ─────────────────────────────────────────────────────────────────

function renderIconGrid(filter = ''): void {
  iconGrid.innerHTML = ''
  const q = filter.trim().toLowerCase()
  const filtered = q
    ? LVGL_SYMBOLS.filter(
        s => s.label.toLowerCase().includes(q) ||
             s.macro.toLowerCase().includes(q) ||
             s.group.toLowerCase().includes(q)
      )
    : LVGL_SYMBOLS

  for (const sym of filtered) {
    const cell = document.createElement('div')
    cell.className = 'icon-cell'
    cell.title = `${sym.label} · ${sym.macro}`
    cell.draggable = true
    cell.innerHTML = symbolSvg(sym, '#d4d4d4')

    cell.addEventListener('dragend', (e) => {
      // Only trigger when dropped outside the plugin iframe
      const inside = e.clientX >= 0 && e.clientX <= window.innerWidth &&
                     e.clientY >= 0 && e.clientY <= window.innerHeight
      if (inside) return
      const file = new File([symbolSvg(sym, '#ffffff')], `${sym.macro}.svg`, { type: 'image/svg+xml' })
      window.parent.postMessage({
        pluginDrop: {
          clientX: e.clientX,
          clientY: e.clientY,
          files: [file],
          dropMetadata: { macro: sym.macro },
        },
      }, '*')
    })

    cell.addEventListener('click', () => {
      parent.postMessage(
        { pluginMessage: { type: 'INSERT_SYMBOL', payload: { macro: sym.macro } } },
        '*'
      )
    })

    iconGrid.appendChild(cell)
  }

  if (filtered.length === 0) {
    iconGrid.innerHTML = '<p class="no-warnings">No icons match.</p>'
  }
}

renderIconGrid()

iconSearch.addEventListener('input', () => renderIconGrid(iconSearch.value))

// ── Message handler ────────────────────────────────────────────────────────────

window.onmessage = async (event: MessageEvent) => {
  const msg = event.data.pluginMessage as { type: string; payload?: unknown } | undefined
  if (!msg) return

  switch (msg.type) {
    case 'SNAPSHOT': {
      const { snapshots, pngMap } = msg.payload as {
        snapshots: FigmaNodeSnapshot[]
        pngMap: Record<string, number[]>
      }
      await handleSnapshot(snapshots, pngMap)
      break
    }
    case 'ERROR': {
      const { message } = msg.payload as { message: string }
      setStatus(message, 'error')
      break
    }
    case 'SELECTION_CHANGE': {
      const { frameNames, singleNode } = msg.payload as {
        frameNames: string[]
        singleNode: { nodeId: string; nodeName: string; currentOverride: string } | null
      }
      // Toolbar frame label
      if (frameNames.length === 1) {
        frameLabel.textContent = frameNames[0]!
      } else if (frameNames.length > 1) {
        frameLabel.textContent = `${frameNames.length} frames`
      } else {
        frameLabel.textContent = ''
      }
      // Override tab
      if (singleNode) {
        selectedNodeId = singleNode.nodeId
        overrideHint.style.display = 'none'
        nodeInfo.style.display = 'flex'
        overrideNodeName.textContent = singleNode.nodeName
        widgetSelect.value = singleNode.currentOverride || ''
      } else {
        selectedNodeId = null
        overrideHint.style.display = ''
        nodeInfo.style.display = 'none'
      }
      break
    }
  }
}

async function handleSnapshot(
  snapshots: FigmaNodeSnapshot[],
  pngMap: Record<string, number[]>
): Promise<void> {
  setStatus('Decoding images...', '')

  // Decode PNG bytes → RGBA via Canvas
  const decoded = new Map<string, { rgba: number[]; w: number; h: number }>()
  for (const [hash, bytes] of Object.entries(pngMap)) {
    try {
      const result = await decodePng(new Uint8Array(bytes))
      decoded.set(hash, result)
    } catch {
      // skip undecodable images
    }
  }

  setStatus('Generating...', '')

  try {
    const { files, warnings } = generateProject(snapshots, decoded)
    currentFiles = files
    currentWarnings = warnings

    renderFileTree(files)
    updateWarnings(warnings)

    downloadBtn.disabled = false
    copyBtn.disabled = selectedFile === null

    const count = files.size
    const warnCount = warnings.length
    setStatus(
      `${count} file${count !== 1 ? 's' : ''} generated${warnCount ? `, ${warnCount} warning${warnCount !== 1 ? 's' : ''}` : ''}`,
      warnCount ? '' : 'ok'
    )
  } catch (err) {
    setStatus(String(err), 'error')
  }
}

// Decode PNG bytes to RGBA using OffscreenCanvas / regular Canvas
async function decodePng(bytes: Uint8Array): Promise<{ rgba: number[]; w: number; h: number }> {
  const blob = new Blob([new Uint8Array(bytes)], { type: 'image/png' })
  const bitmap = await createImageBitmap(blob)
  const { width: w, height: h } = bitmap

  const canvas = new OffscreenCanvas(w, h)
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()

  const data = ctx.getImageData(0, 0, w, h)
  return { rgba: Array.from(data.data), w, h }
}

// ── File tree ────────────────────────────────────────────────────────────────

function renderFileTree(files: Map<string, string>): void {
  fileTree.innerHTML = ''
  const sorted = [...files.keys()].sort()

  for (const path of sorted) {
    const parts = path.split('/')
    const name = parts[parts.length - 1]!
    const dir = parts.length > 1 ? parts[0] + '/' : ''
    const ext = name.split('.').pop()!

    const extIcons: Record<string, string> = { h: '🔵', cpp: '🟣', c: '🟡' }

    const item = document.createElement('div')
    item.className = 'tree-item' + (path === selectedFile ? ' selected' : '')
    item.innerHTML = `
      <span class="icon">${extIcons[ext] ?? '📄'}</span>
      <span class="path-prefix">${dir}</span>${name}
    `
    item.addEventListener('click', () => {
      selectedFile = path
      copyBtn.disabled = false
      document.querySelectorAll('.tree-item').forEach(el => el.classList.remove('selected'))
      item.classList.add('selected')
      codeView.textContent = files.get(path) ?? ''
    })
    fileTree.appendChild(item)
  }

  // Auto-select first file
  if (sorted.length > 0) {
    selectedFile = sorted[0]
    codeView.textContent = files.get(sorted[0]) ?? ''
    fileTree.querySelector('.tree-item')?.classList.add('selected')
    copyBtn.disabled = false
  }
}

// ── Warnings ─────────────────────────────────────────────────────────────────

function updateWarnings(warnings: Warning[]): void {
  if (warnings.length === 0) {
    warnBadge.classList.add('hidden')
    warningsPanel.innerHTML = '<p class="no-warnings">No warnings.</p>'
    return
  }

  warnBadge.textContent = String(warnings.length)
  warnBadge.classList.remove('hidden')

  warningsPanel.innerHTML = warnings
    .map(
      w => `
    <div class="warning-item" data-node-id="${w.nodeId ?? ''}">
      <div class="warning-meta">
        <span class="warning-code">${w.code.replace(/_/g, ' ')}</span>
        ${w.nodeName ? `<span class="warning-node">${w.nodeName}</span>` : ''}
      </div>
      <div class="warning-msg">${w.message}</div>
    </div>
  `
    )
    .join('')

  warningsPanel.querySelectorAll('.warning-item').forEach(el => {
    const nodeId = (el as HTMLElement).dataset.nodeId
    if (nodeId) {
      el.addEventListener('click', () => {
        parent.postMessage({ pluginMessage: { type: 'FOCUS_NODE', payload: { nodeId } } }, '*')
      })
    }
  })
}

// ── Override controls ─────────────────────────────────────────────────────────

applyOverrideBtn.addEventListener('click', () => {
  if (!selectedNodeId) return
  parent.postMessage(
    {
      pluginMessage: {
        type: 'SET_OVERRIDE',
        payload: { nodeId: selectedNodeId, widget: widgetSelect.value },
      },
    },
    '*'
  )
})

clearOverrideBtn.addEventListener('click', () => {
  if (!selectedNodeId) return
  widgetSelect.value = ''
  parent.postMessage(
    {
      pluginMessage: {
        type: 'SET_OVERRIDE',
        payload: { nodeId: selectedNodeId, widget: '' },
      },
    },
    '*'
  )
})

// ── Download ZIP ──────────────────────────────────────────────────────────────

downloadBtn.addEventListener('click', async () => {
  const zip = new JSZip()
  for (const [path, content] of currentFiles) {
    zip.file(path, content)
  }
  const blob = await zip.generateAsync({ type: 'blob' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'lvgl-export.zip'
  a.click()
  URL.revokeObjectURL(url)
})

// ── Copy button ───────────────────────────────────────────────────────────────

copyBtn.addEventListener('click', async () => {
  if (!selectedFile) return
  const content = currentFiles.get(selectedFile) ?? ''
  await navigator.clipboard.writeText(content)
  const orig = copyBtn.textContent
  copyBtn.textContent = 'Copied!'
  setTimeout(() => { copyBtn.textContent = orig }, 1200)
})

// ── Status ────────────────────────────────────────────────────────────────────

function setStatus(msg: string, cls: '' | 'error' | 'ok'): void {
  statusMsg.textContent = msg
  statusMsg.className = 'status' + (cls ? ' ' + cls : '')
}
