import { describe, it, expect } from 'vitest'
import { encodeRgb565 } from '../src/generator/image/encodeRgb565'

describe('encodeRgb565', () => {
  it('encodes black pixel as 0x00 0x00', () => {
    const rgba = [0, 0, 0, 255]
    const out = encodeRgb565(rgba, 1, 1)
    expect(out).toEqual([0x00, 0x00])
  })

  it('encodes white pixel as 0xFF 0xFF', () => {
    const rgba = [255, 255, 255, 255]
    const out = encodeRgb565(rgba, 1, 1)
    // R=31 G=63 B=31 → 0b11111_111111_11111 = 0xFFFF
    expect(out).toEqual([0xff, 0xff])
  })

  it('encodes pure red (255,0,0)', () => {
    const rgba = [255, 0, 0, 255]
    const out = encodeRgb565(rgba, 1, 1)
    // R5=31, G6=0, B5=0 → val=0xF800
    expect(out).toEqual([0x00, 0xf8])
  })

  it('encodes pure blue (0,0,255)', () => {
    const rgba = [0, 0, 255, 255]
    const out = encodeRgb565(rgba, 1, 1)
    // R5=0 G6=0 B5=31 → val=0x001F
    expect(out).toEqual([0x1f, 0x00])
  })

  it('MCSLogo brand color (decoded from 0x18,0x24 LE)', () => {
    // uint16 = (0x24 << 8) | 0x18 = 0x2418
    // R5 = 0x2418 >> 11 = 4, r = 4*8 = 32 (rounds from 33 due to bit loss)
    // G6 = (0x2418 >> 5) & 0x3F = 0x20 = 32, g = 32*4 = 128
    // B5 = 0x2418 & 0x1F = 0x18 = 24, b = 24*8 = 192
    const r = (4 * 255 / 31) | 0   // ~33
    const g = (32 * 255 / 63) | 0  // ~130
    const b = (24 * 255 / 31) | 0  // ~197
    const rgba = [r, g, b, 255]
    const out = encodeRgb565(rgba, 1, 1)
    // Encode back and verify same value
    const r5 = (r >> 3) & 0x1f
    const g6 = (g >> 2) & 0x3f
    const b5 = (b >> 3) & 0x1f
    const val = (r5 << 11) | (g6 << 5) | b5
    expect(out[0]).toBe(val & 0xff)
    expect(out[1]).toBe((val >> 8) & 0xff)
  })

  it('encodes 2×1 image correctly', () => {
    const rgba = [255, 0, 0, 255, 0, 0, 255, 255] // red, blue
    const out = encodeRgb565(rgba, 2, 1)
    expect(out).toHaveLength(4)
    expect(out[0]).toBe(0x00); expect(out[1]).toBe(0xf8) // red LE
    expect(out[2]).toBe(0x1f); expect(out[3]).toBe(0x00) // blue LE
  })
})
