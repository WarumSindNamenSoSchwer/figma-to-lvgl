// Returns top-level frames from the current selection.
// If nothing useful selected, tries to use the current page's top-level frames.
export function getSelectedFrames(): FrameNode[] {
  const selected = figma.currentPage.selection

  const frames = selected.filter(
    (n): n is FrameNode => n.type === 'FRAME'
  )

  if (frames.length > 0) return frames

  // Fallback: all top-level frames on the current page
  return figma.currentPage.children.filter(
    (n): n is FrameNode => n.type === 'FRAME'
  )
}
