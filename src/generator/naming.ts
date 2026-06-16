// C++17 reserved keywords that can't be used as variable names
const CPP_KEYWORDS = new Set([
  'alignas', 'alignof', 'and', 'and_eq', 'asm', 'auto', 'bitand', 'bitor',
  'bool', 'break', 'case', 'catch', 'char', 'char8_t', 'char16_t', 'char32_t',
  'class', 'compl', 'concept', 'const', 'consteval', 'constexpr', 'constinit',
  'const_cast', 'continue', 'co_await', 'co_return', 'co_yield', 'decltype',
  'default', 'delete', 'do', 'double', 'dynamic_cast', 'else', 'enum',
  'explicit', 'export', 'extern', 'false', 'float', 'for', 'friend', 'goto',
  'if', 'inline', 'int', 'long', 'mutable', 'namespace', 'new', 'noexcept',
  'not', 'not_eq', 'nullptr', 'operator', 'or', 'or_eq', 'private',
  'protected', 'public', 'register', 'reinterpret_cast', 'requires', 'return',
  'short', 'signed', 'sizeof', 'static', 'static_assert', 'static_cast',
  'struct', 'switch', 'template', 'this', 'thread_local', 'throw', 'true',
  'try', 'typedef', 'typeid', 'typename', 'union', 'unsigned', 'using',
  'virtual', 'void', 'volatile', 'wchar_t', 'while', 'xor', 'xor_eq',
])

function sanitizeIdent(s: string): string {
  if (/^[0-9]/.test(s)) s = '_' + s
  if (CPP_KEYWORDS.has(s)) s = s + '_'
  return s
}

export function toPascalCase(s: string): string {
  if (!s) return 'Unnamed'
  return s
    .replace(/[^a-zA-Z0-9]+(.?)/g, (_: string, c: string) => (c ? c.toUpperCase() : ''))
    .replace(/^(.)/, (c: string) => c.toUpperCase())
}

export function toCamelCase(s: string): string {
  const p = toPascalCase(s)
  return p.charAt(0).toLowerCase() + p.slice(1)
}

export function lcFirst(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1)
}

export function stripNamePrefix(name: string): string {
  const prefixes = ['btn/', 'label/', 'img/', 'line/', 'obj/', 'data/', 'container/']
  const lower = name.toLowerCase()
  for (const p of prefixes) {
    if (lower.startsWith(p)) return name.slice(p.length)
  }
  return name
}

function stripClassSuffix(name: string, suffix: string): string {
  const re = new RegExp(suffix + '$', 'i')
  return name.replace(re, '')
}

export class NamingRegistry {
  private usedClassNames = new Set<string>()
  private usedImageSymbols = new Set<string>()

  allocClass(rawName: string, suffix: 'Screen' | 'Container'): string {
    const stripped = suffix === 'Screen'
      ? stripClassSuffix(rawName, 'Screen')
      : stripClassSuffix(rawName, 'Container')
    const base = toPascalCase(stripNamePrefix(stripped)) || 'Unnamed'
    return this.dedupClass(base + suffix)
  }

  allocImageSymbol(nodeName: string): string {
    const base = 'Icon' + toPascalCase(stripNamePrefix(nodeName))
    if (!this.usedImageSymbols.has(base)) {
      this.usedImageSymbols.add(base)
      return base
    }
    let i = 2
    while (this.usedImageSymbols.has(base + i)) i++
    const name = base + i
    this.usedImageSymbols.add(name)
    return name
  }

  private dedupClass(candidate: string): string {
    if (!this.usedClassNames.has(candidate)) {
      this.usedClassNames.add(candidate)
      return candidate
    }
    let i = 2
    while (this.usedClassNames.has(candidate + i)) i++
    const name = candidate + i
    this.usedClassNames.add(name)
    return name
  }
}

export class VarRegistry {
  private used = new Map<string, number>()

  alloc(rawName: string, fallback: string): string {
    const raw = toCamelCase(stripNamePrefix(rawName)) || toCamelCase(fallback)
    const cleaned = sanitizeIdent(raw)
    const count = (this.used.get(cleaned) ?? 0) + 1
    this.used.set(cleaned, count)
    return count === 1 ? cleaned : cleaned + count
  }
}
