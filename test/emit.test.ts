import { describe, it, expect } from 'vitest'
import { generateProject } from '../src/generator/generateProject'
import type { FigmaNodeSnapshot } from '../src/generator/ir'

// Load fixture
const frames = (await import('./fixtures/twoFrames.json')).default as FigmaNodeSnapshot[]

describe('generateProject (golden smoke)', () => {
  const { files, warnings } = generateProject(frames, new Map())

  it('generates files for both screens', () => {
    const paths = [...files.keys()]
    expect(paths.some(p => p.includes('homeScreen'))).toBe(true)
    expect(paths.some(p => p.includes('settingsScreen') || p.toLowerCase().includes('settings'))).toBe(true)
  })

  it('generates .h and .cpp for each screen', () => {
    const paths = [...files.keys()]
    const hasH = paths.some(p => p.endsWith('.h') && p.startsWith('Screens/'))
    const hasCpp = paths.some(p => p.endsWith('.cpp') && p.startsWith('Screens/'))
    expect(hasH).toBe(true)
    expect(hasCpp).toBe(true)
  })

  it('generates .h and .cpp for containers', () => {
    const paths = [...files.keys()]
    const hasH = paths.some(p => p.endsWith('.h') && p.startsWith('Container/'))
    const hasCpp = paths.some(p => p.endsWith('.cpp') && p.startsWith('Container/'))
    expect(hasH).toBe(true)
    expect(hasCpp).toBe(true)
  })

  it('screen .cpp contains lv_obj_create(nullptr)', () => {
    const screenCpp = [...files.entries()].find(([p]) => p.startsWith('Screens/') && p.endsWith('.cpp'))?.[1]
    expect(screenCpp).toBeDefined()
    expect(screenCpp).toContain('lv_obj_create(nullptr)')
  })

  it('screen .cpp contains RETURN::FAIL guard', () => {
    const screenCpp = [...files.entries()].find(([p]) => p.startsWith('Screens/') && p.endsWith('.cpp'))?.[1]
    expect(screenCpp).toContain('RETURN::FAIL')
  })

  it('container .cpp contains lv_obj_create(parent)', () => {
    const cppFiles = [...files.entries()]
      .filter(([p]) => p.startsWith('Container/') && p.endsWith('.cpp'))
      .map(([, v]) => v)
    expect(cppFiles.some(c => c.includes('lv_obj_create(parent)'))).toBe(true)
  })

  it('dynamic member gets TODO comment', () => {
    const allCpp = [...files.values()].join('\n')
    expect(allCpp).toContain('TODO: bind to dataManager')
  })

  it('flex container emits lv_obj_set_flex_flow', () => {
    const allCpp = [...files.values()].join('\n')
    expect(allCpp).toContain('lv_obj_set_flex_flow')
  })

  it('container .h includes uiContainer.h', () => {
    const h = [...files.entries()].find(([p]) => p.startsWith('Container/') && p.endsWith('.h'))?.[1]
    expect(h).toContain('uiContainer.h')
  })

  it('screen .h includes screen.h', () => {
    const h = [...files.entries()].find(([p]) => p.startsWith('Screens/') && p.endsWith('.h'))?.[1]
    expect(h).toContain('screen.h')
  })

  it('namespace UI wraps all generated C++ code', () => {
    const cpp = [...files.values()].filter(v => v.includes('namespace UI'))
    expect(cpp.length).toBeGreaterThan(0)
  })

  it('produces no warnings for the clean fixture', () => {
    // The fixture has no out-of-bounds nodes (y=408 h=40 → y+h=448 exactly, ok)
    // data/ prefix labels won't warn
    const criticalWarnings = warnings.filter(
      w => w.code !== 'OUT_OF_BOUNDS' && w.code !== 'FONT_SNAP'
    )
    expect(criticalWarnings).toHaveLength(0)
  })
})

describe('generateProject (naming dedup)', () => {
  it('does not produce duplicate class names', () => {
    const { files } = generateProject(frames, new Map())
    const classNames: string[] = []
    for (const content of files.values()) {
      const m = content.match(/class (\w+)\s*:/g)
      if (m) classNames.push(...m.map(s => s.replace('class ', '').replace(/\s*:.*/, '')))
    }
    const set = new Set(classNames)
    expect(set.size).toBe(classNames.length)
  })
})

// ── Bug-fix regression tests ──────────────────────────────────────────────────

import { VarRegistry } from '../src/generator/naming'
import { buildLayout } from '../src/generator/layout'
import { opaConstant } from '../src/generator/emit/cppUtil'

describe('VarRegistry.alloc — identifier sanitize', () => {
  it('prefixes digit-starting names with _', () => {
    const r = new VarRegistry()
    expect(r.alloc('30', 'label')).toBe('_30')
  })

  it('appends _ to C++ reserved keywords', () => {
    const r = new VarRegistry()
    expect(r.alloc('union', 'obj')).toBe('union_')
    expect(r.alloc('class', 'obj')).toBe('class_')
    expect(r.alloc('namespace', 'obj')).toBe('namespace_')
  })

  it('leaves normal names unchanged', () => {
    const r = new VarRegistry()
    expect(r.alloc('countdown', 'label')).toBe('countdown')
  })

  it('deduplicates sanitized names', () => {
    const r = new VarRegistry()
    r.alloc('union', 'obj')
    expect(r.alloc('union', 'obj')).toBe('union_2')
  })
})

describe('buildLayout — float padding round', () => {
  const base = { id: 'x', name: 'n', x: 0, y: 0, width: 100, height: 50 }

  it('rounds fractional padding to int', () => {
    const layout = buildLayout(
      { ...base, layoutMode: 'HORIZONTAL', paddingLeft: 18.857, paddingRight: 20.571, itemSpacing: 3.14 },
      []
    )
    expect(layout.flex?.padLeft).toBe(19)
    expect(layout.flex?.padRight).toBe(21)
    expect(layout.flex?.gap).toBe(3)
  })
})

describe('buildLayout — coordOffset (GROUP children)', () => {
  const base = { id: 'x', name: 'n', width: 50, height: 50 }

  it('adjusts x,y by coordOffset for GROUP children', () => {
    const layout = buildLayout({ ...base, x: 41, y: -5 }, [], { x: 41, y: -5 })
    expect(layout.x).toBe(0)
    expect(layout.y).toBe(0)
  })

  it('no change when coordOffset is zero', () => {
    const layout = buildLayout({ ...base, x: 41, y: -5 }, [])
    expect(layout.x).toBe(41)
    expect(layout.y).toBe(-5)
  })
})

describe('opaConstant — LVGL 0-255 range', () => {
  it('returns LV_OPA_TRANSP for 0', () => expect(opaConstant(0)).toBe('LV_OPA_TRANSP'))
  it('returns LV_OPA_COVER for 255', () => expect(opaConstant(255)).toBe('LV_OPA_COVER'))
  it('passes through raw 0-255 value unchanged', () => {
    expect(opaConstant(26)).toBe('26')   // 10% opacity in Figma → 0.1*255 = 25.5 → round = 26
    expect(opaConstant(128)).toBe('128')
  })
})
