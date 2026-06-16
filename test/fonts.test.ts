import { describe, it, expect } from 'vitest'
import { snapFont } from '../src/generator/fonts'
import type { Warning } from '../src/generator/ir'

describe('snapFont', () => {
  it('snaps 20 → 20 exactly, no warning', () => {
    const warnings: Warning[] = []
    expect(snapFont(20, warnings)).toBe(20)
    expect(warnings).toHaveLength(0)
  })

  it('snaps 36 → 36 exactly', () => {
    const warnings: Warning[] = []
    expect(snapFont(36, warnings)).toBe(36)
    expect(warnings).toHaveLength(0)
  })

  it('snaps 48 → 48 exactly', () => {
    const warnings: Warning[] = []
    expect(snapFont(48, warnings)).toBe(48)
    expect(warnings).toHaveLength(0)
  })

  it('snaps 24 → 20 (delta 4, no warning)', () => {
    const warnings: Warning[] = []
    expect(snapFont(24, warnings)).toBe(20)
    expect(warnings).toHaveLength(0)
  })

  it('snaps 28 → 32 (closest)', () => {
    const warnings: Warning[] = []
    expect(snapFont(28, warnings)).toBe(32)
    expect(warnings).toHaveLength(0)
  })

  it('tie broken toward larger font (26 is equidistant 20 vs 32)', () => {
    const warnings: Warning[] = []
    expect(snapFont(26, warnings)).toBe(32) // delta 6 each; tie → bigger
    expect(warnings).toHaveLength(0)
  })

  it('warns when delta > 6', () => {
    const warnings: Warning[] = []
    const result = snapFont(12, warnings) // nearest is 20, delta = 8
    expect(result).toBe(20)
    expect(warnings).toHaveLength(1)
    expect(warnings[0].code).toBe('FONT_SNAP')
  })

  it('snaps 55 → 48 with warning (delta 7)', () => {
    const warnings: Warning[] = []
    expect(snapFont(55, warnings)).toBe(48)
    expect(warnings[0].code).toBe('FONT_SNAP')
  })
})
