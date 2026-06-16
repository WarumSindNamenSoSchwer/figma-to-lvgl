// Encode quantized image data to LVGL indexed format (I1/I2/I4).
//
// Layout in the _map[] array:
//   palette: 2^bpp * 4 bytes each, in [B, G, R, A] order (LVGL BGRA little-endian)
//   pixels:  row-major, MSB-first packed indices, stride = ceil(w * bpp / 8)
//
// Requires LV_DRAW_SW_SUPPORT_ARGB8888 in lv_conf.h (Phase-0 gate).

import type { ImageFormat } from '../ir'

interface QuantizeResult {
  format: ImageFormat
  palette: Array<{ r: number; g: number; b: number; a: number }>
  indices: number[]
}

export interface IndexedResult {
  format: ImageFormat
  palette: number[]  // flat [B,G,R,A, B,G,R,A, ...]
  bytes: number[]    // pixel data (palette entries + pixel bytes concatenated)
}

export function encodeIndexed(q: QuantizeResult, w: number): IndexedResult {
  const bpp = q.format === 'I1' ? 1 : q.format === 'I2' ? 2 : 4
  const paletteCount = 1 << bpp

  // Palette entries in BGRA order (LVGL ARGB8888 = B G R A in memory)
  const palBytes: number[] = []
  for (let i = 0; i < paletteCount; i++) {
    const c = i < q.palette.length
      ? q.palette[i]
      : { r: 0, g: 0, b: 0, a: 0 }
    palBytes.push(c.b, c.g, c.r, c.a)
  }

  // Pixel data: MSB-first packed, stride = ceil(w * bpp / 8)
  const stride = Math.ceil((w * bpp) / 8)
  const pixBytes: number[] = []
  const h = Math.floor(q.indices.length / w)

  for (let row = 0; row < h; row++) {
    let byte = 0
    let bitsUsed = 0
    let col = 0

    while (col < w) {
      const idx = q.indices[row * w + col]
      byte = (byte << bpp) | (idx & ((1 << bpp) - 1))
      bitsUsed += bpp
      col++

      if (bitsUsed === 8) {
        pixBytes.push(byte)
        byte = 0
        bitsUsed = 0
      }
    }

    // Pad remaining bits in last byte of row
    if (bitsUsed > 0) {
      byte = byte << (8 - bitsUsed)
      pixBytes.push(byte)
    }

    // Pad row to stride
    while (pixBytes.length % stride !== 0) {
      pixBytes.push(0)
    }
  }

  return {
    format: q.format,
    palette: palBytes,
    bytes: [...palBytes, ...pixBytes],
  }
}
