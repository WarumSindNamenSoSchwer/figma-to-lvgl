// Encode RGBA pixels to RGB565 little-endian pairs (matches MCSLogo.c format).
// Each pixel: uint16 = (R5 << 11) | (G6 << 5) | B5, stored LE (low byte first).

export function encodeRgb565(rgba: number[], w: number, h: number): number[] {
  const out: number[] = []
  for (let i = 0; i < w * h; i++) {
    const r = rgba[i * 4]
    const g = rgba[i * 4 + 1]
    const b = rgba[i * 4 + 2]
    // alpha is ignored — image must be pre-composited against background

    const r5 = (r >> 3) & 0x1f
    const g6 = (g >> 2) & 0x3f
    const b5 = (b >> 3) & 0x1f
    const val = (r5 << 11) | (g6 << 5) | b5

    out.push(val & 0xff)       // low byte
    out.push((val >> 8) & 0xff) // high byte
  }
  return out
}
