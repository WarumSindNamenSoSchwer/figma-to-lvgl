import type { FigmaNodeSnapshot } from '../generator/ir'

// Scan snapshot for image hashes, export PNG bytes via Figma API.
// Returns Map<imageHash, Uint8Array (PNG)>
export async function exportImagePngs(
  snapshots: FigmaNodeSnapshot[]
): Promise<Map<string, Uint8Array>> {
  const result = new Map<string, Uint8Array>()
  const hashes = collectHashes(snapshots)

  for (const hash of hashes) {
    try {
      const img = figma.getImageByHash(hash)
      if (img) {
        const bytes = await img.getBytesAsync()
        result.set(hash, bytes)
      }
    } catch {
      // image not found — skip silently
    }
  }

  return result
}

function collectHashes(snapshots: FigmaNodeSnapshot[]): Set<string> {
  const out = new Set<string>()
  for (const node of snapshots) scanNode(node, out)
  return out
}

function scanNode(node: FigmaNodeSnapshot, out: Set<string>): void {
  for (const fill of node.fills ?? []) {
    if (fill.type === 'IMAGE' && fill.imageHash) out.add(fill.imageHash)
  }
  for (const child of node.children ?? []) scanNode(child, out)
}
