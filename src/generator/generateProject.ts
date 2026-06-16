import type { FigmaNodeSnapshot, IRImage, IRProject, Warning } from './ir'
import { NamingRegistry } from './naming'
import { walkProject, collectImageHashes } from './walk'
import { encodeRgb565 } from './image/encodeRgb565'
import { quantize } from './image/quantize'
import { encodeIndexed } from './image/encodeIndexed'
import { emitScreenH, emitScreenCpp } from './emit/emitScreen'
import { emitContainerH, emitContainerCpp, collectImageRefs } from './emit/emitContainer'
import { emitIcon } from './emit/emitIcon'

export interface DecodedImage {
  rgba: number[]
  w: number
  h: number
}

// Main entry point — pure TS, no Figma API.
// imageDecoded: Map<imageHash, decoded RGBA data>
// Returns a Map<filePath, fileContent> for the ZIP + collected warnings.
export function generateProject(
  frames: FigmaNodeSnapshot[],
  imageDecoded: Map<string, DecodedImage>,
  useIndexed = false
): { files: Map<string, string>; warnings: Warning[] } {
  const warnings: Warning[] = []
  const naming = new NamingRegistry()

  // Step 1: name and encode images
  const hashToName = collectImageHashes(frames)
  const imageMap = new Map<string, IRImage>()

  for (const [hash, nodeName] of hashToName) {
    const decoded = imageDecoded.get(hash)
    if (!decoded) continue

    const symbol = naming.allocImageSymbol(nodeName)

    let bytes: number[]
    let palette: number[] = []
    let format: IRImage['format'] = 'RGB565'

    if (useIndexed) {
      const q = quantize(decoded.rgba, decoded.w, decoded.h)
      if (q) {
        const enc = encodeIndexed(q, decoded.w)
        bytes = enc.bytes
        palette = enc.palette
        format = q.format
      } else {
        bytes = encodeRgb565(decoded.rgba, decoded.w, decoded.h)
      }
    } else {
      bytes = encodeRgb565(decoded.rgba, decoded.w, decoded.h)
    }

    imageMap.set(hash, { symbol, format, w: decoded.w, h: decoded.h, palette, bytes, hash })
  }

  // Step 2: walk the frame tree
  const { screens, warnings: walkWarnings } = walkProject(frames, imageMap, naming)
  warnings.push(...walkWarnings)

  // Step 3: emit all files
  const files = new Map<string, string>()

  for (const screen of screens) {
    files.set(`Screens/${screen.fileBase}.h`, emitScreenH(screen))
    files.set(`Screens/${screen.fileBase}.cpp`, emitScreenCpp(screen))

    // Collect all containers (flat: direct + nested)
    const allContainers = flattenContainers(screen.containers)
    for (const c of allContainers) {
      const imageRefs = collectImageRefs(c)
      files.set(`Container/${c.fileBase}.h`, emitContainerH(c, imageRefs))
      files.set(`Container/${c.fileBase}.cpp`, emitContainerCpp(c))
    }
  }

  for (const img of imageMap.values()) {
    files.set(`Icons/${img.symbol}.c`, emitIcon(img))
  }

  return { files, warnings }
}

function flattenContainers(
  containers: IRProject['screens'][0]['containers']
): IRProject['screens'][0]['containers'] {
  const result: typeof containers = []
  for (const c of containers) {
    result.push(c)
    result.push(...flattenContainers(c.children))
  }
  return result
}
