import { describe, it, expect } from 'vitest'
import { generateProject } from '../src/generator/generateProject'
import type { FigmaNodeSnapshot } from '../src/generator/ir'
import { resolveKind } from '../src/generator/resolve'
import { snapFont } from '../src/generator/fonts'
import { LVGL_SYMBOLS, symbolSvg } from '../src/shared/symbols'

// ── resolveKind: symbol tag → label ──────────────────────────────────────────

describe('resolveKind with lvglSymbol', () => {
  it('returns label for vector node tagged as symbol', () => {
    const node = {
      type: 'VECTOR',
      name: 'icon/ok',
      visible: true,
      lvglSymbol: 'LV_SYMBOL_OK',
    }
    expect(resolveKind(node)).toBe('label')
  })

  it('symbol tag takes priority over name prefix and type', () => {
    const node = {
      type: 'RECTANGLE',
      name: 'img/something',
      visible: true,
      fills: [{ type: 'SOLID', visible: true }],
      lvglSymbol: 'LV_SYMBOL_WIFI',
    }
    expect(resolveKind(node)).toBe('label')
  })

  it('invisible symbol node → skip', () => {
    const node = {
      type: 'VECTOR',
      name: 'icon/ok',
      visible: false,
      lvglSymbol: 'LV_SYMBOL_OK',
    }
    expect(resolveKind(node)).toBe('skip')
  })
})

// ── snapFont from height (symbol sizing) ─────────────────────────────────────

describe('snapFont for symbol icons', () => {
  it('height 36 → font 36', () => {
    const warnings: never[] = []
    expect(snapFont(36, warnings)).toBe(36)
  })

  it('height 24 → font 20 (closest)', () => {
    const warnings: never[] = []
    expect(snapFont(24, warnings)).toBe(20)
  })

  it('height 40 → font 36 (closer than 48)', () => {
    const warnings: never[] = []
    expect(snapFont(40, warnings)).toBe(36)
  })

  it('height 44 → font 48 (closer)', () => {
    const warnings: never[] = []
    expect(snapFont(44, warnings)).toBe(48)
  })
})

// ── Symbol emit: unquoted macro vs quoted string ──────────────────────────────

function makeSymbolFrame(macro: string): FigmaNodeSnapshot {
  return {
    id: 'frame1',
    name: 'TestScreen',
    type: 'FRAME',
    visible: true,
    x: 0, y: 0, width: 368, height: 448,
    fills: [{ type: 'SOLID', color: { r: 0, g: 0, b: 0, a: 1 }, visible: true }],
    strokes: [], strokeWeight: 0, cornerRadius: 0, opacity: 1,
    children: [
      {
        id: 'container1',
        name: 'iconContainer',
        type: 'FRAME',
        visible: true,
        x: 0, y: 0, width: 100, height: 100,
        fills: [], strokes: [], strokeWeight: 0, cornerRadius: 0, opacity: 1,
        children: [
          {
            id: 'sym1',
            name: 'icon/ok',
            type: 'VECTOR',
            visible: true,
            x: 10, y: 10, width: 36, height: 36,
            fills: [{ type: 'SOLID', color: { r: 1, g: 1, b: 1, a: 1 }, visible: true }],
            strokes: [], strokeWeight: 0, cornerRadius: 0, opacity: 1,
            lvglSymbol: macro,
          },
          {
            id: 'label1',
            name: 'normalLabel',
            type: 'TEXT',
            visible: true,
            x: 10, y: 60, width: 80, height: 20,
            fills: [], strokes: [], strokeWeight: 0, cornerRadius: 0, opacity: 1,
            characters: 'Hello "world"',
            fontSize: 20,
          },
        ],
      },
    ],
  }
}

describe('symbol emit', () => {
  it('symbol label emitted without quotes', () => {
    const { files } = generateProject([makeSymbolFrame('LV_SYMBOL_OK')], new Map())
    const cpp = [...files.entries()].find(([k]) => k.endsWith('iconContainer.cpp'))?.[1] ?? ''
    expect(cpp).toContain('lv_label_set_text(')
    expect(cpp).toContain('LV_SYMBOL_OK)')
    expect(cpp).not.toMatch(/lv_label_set_text\([^,]+, "LV_SYMBOL_OK"\)/)
  })

  it('normal label with special chars remains quoted and escaped', () => {
    const { files } = generateProject([makeSymbolFrame('LV_SYMBOL_OK')], new Map())
    const cpp = [...files.entries()].find(([k]) => k.endsWith('iconContainer.cpp'))?.[1] ?? ''
    expect(cpp).toContain('"Hello \\"world\\""')
  })
})

// ── symbols.ts data integrity ─────────────────────────────────────────────────

describe('LVGL_SYMBOLS data', () => {
  it('all symbols have non-empty macro, label, path', () => {
    for (const s of LVGL_SYMBOLS) {
      expect(s.macro.startsWith('LV_SYMBOL_')).toBe(true)
      expect(s.label.length).toBeGreaterThan(0)
      expect(s.path.length).toBeGreaterThan(0)
      expect(s.viewBox.length).toBeGreaterThan(0)
    }
  })

  it('symbolSvg produces valid SVG with fill attribute', () => {
    const svg = symbolSvg(LVGL_SYMBOLS[0], '#ff0000')
    expect(svg).toContain('fill="#ff0000"')
    expect(svg).toContain('<svg')
    expect(svg).toContain('</svg>')
  })

  it('default color is white', () => {
    const svg = symbolSvg(LVGL_SYMBOLS[0])
    expect(svg).toContain('fill="#ffffff"')
  })

  it('has at least 30 symbols', () => {
    expect(LVGL_SYMBOLS.length).toBeGreaterThanOrEqual(30)
  })
})
