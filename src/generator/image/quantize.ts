import type { ImageFormat } from '../ir'

export interface QuantizeResult {
  format: ImageFormat
  palette: Array<{ r: number; g: number; b: number; a: number }>
  indices: number[] // one index per pixel
}

// Quantize RGBA pixel data. Returns palette + indices when ≤16 unique colors,
// falls back to RGB565 for images with more colors.
export function quantize(
  rgba: number[],
  w: number,
  h: number
): QuantizeResult | null {
  const seen = new Map<number, number>() // packed RGBA key → palette index

  for (let i = 0; i < w * h; i++) {
    const r = rgba[i * 4]
    const g = rgba[i * 4 + 1]
    const b = rgba[i * 4 + 2]
    const a = rgba[i * 4 + 3]
    const key = (r << 24) | (g << 16) | (b << 8) | a
    if (!seen.has(key)) {
      if (seen.size >= 16) return null // too many colors → RGB565 fallback
      seen.set(key, seen.size)
    }
  }

  // Build ordered palette
  const palette: Array<{ r: number; g: number; b: number; a: number }> = []
  for (const [key] of seen) {
    palette.push({
      r: (key >>> 24) & 0xff,
      g: (key >>> 16) & 0xff,
      b: (key >>> 8) & 0xff,
      a: key & 0xff,
    })
  }

  // Build indices
  const indices: number[] = []
  for (let i = 0; i < w * h; i++) {
    const r = rgba[i * 4]
    const g = rgba[i * 4 + 1]
    const b = rgba[i * 4 + 2]
    const a = rgba[i * 4 + 3]
    const key = (r << 24) | (g << 16) | (b << 8) | a
    indices.push(seen.get(key)!)
  }

  const count = palette.length
  const format: ImageFormat =
    count <= 2 ? 'I1' : count <= 4 ? 'I2' : 'I4'

  return { format, palette, indices }
}
