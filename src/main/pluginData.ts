const WIDGET_KEY = 'lvgl.widget'
export const SYMBOL_KEY = 'lvgl.symbol'

export function getWidgetOverride(node: SceneNode): string {
  return node.getPluginData(WIDGET_KEY)
}

export function setWidgetOverride(node: SceneNode, value: string): void {
  node.setPluginData(WIDGET_KEY, value)
}

export function clearWidgetOverride(node: SceneNode): void {
  node.setPluginData(WIDGET_KEY, '')
}

export function getSymbol(node: SceneNode): string {
  return node.getPluginData(SYMBOL_KEY)
}

export function setSymbol(node: SceneNode, macro: string): void {
  node.setPluginData(SYMBOL_KEY, macro)
}

export function clearSymbol(node: SceneNode): void {
  node.setPluginData(SYMBOL_KEY, '')
}
