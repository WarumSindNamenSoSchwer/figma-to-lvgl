import type { Warning, WarningCode } from './ir'

export function warn(
  warnings: Warning[],
  code: WarningCode,
  message: string,
  nodeId?: string,
  nodeName?: string
): void {
  warnings.push({ code, message, nodeId, nodeName })
}
