#!/usr/bin/env node
// Generates src/shared/symbols.ts from @fortawesome/free-solid-svg-icons.
// Run: npm run gen:symbols

import * as fas from '@fortawesome/free-solid-svg-icons'
import * as fab from '@fortawesome/free-brands-svg-icons'
import { writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = join(__dirname, '../src/shared/symbols.ts')

// LVGL v9.2.2 lv_symbol_def.h — all 60 FA-mapped symbols (BULLET U+2022 and DUMMY U+F8FF excluded)
const SYMBOLS = [
  // ── Action ─────────────────────────────────────────────────────────────────
  { macro: 'LV_SYMBOL_OK',          cp: 0xF00C, label: 'OK',           group: 'Action' },
  { macro: 'LV_SYMBOL_CLOSE',       cp: 0xF00D, label: 'Close',        group: 'Action' },
  { macro: 'LV_SYMBOL_PLUS',        cp: 0xF067, label: 'Plus',         group: 'Action' },
  { macro: 'LV_SYMBOL_MINUS',       cp: 0xF068, label: 'Minus',        group: 'Action' },
  { macro: 'LV_SYMBOL_EYE_OPEN',    cp: 0xF06E, label: 'Eye Open',     group: 'Action' },
  { macro: 'LV_SYMBOL_EYE_CLOSE',   cp: 0xF070, label: 'Eye Close',    group: 'Action' },
  { macro: 'LV_SYMBOL_EDIT',        cp: 0xF304, label: 'Edit',         group: 'Action' },
  { macro: 'LV_SYMBOL_TRASH',       cp: 0xF2ED, label: 'Trash',        group: 'Action' },
  { macro: 'LV_SYMBOL_COPY',        cp: 0xF0C5, label: 'Copy',         group: 'Action' },
  { macro: 'LV_SYMBOL_CUT',         cp: 0xF0C4, label: 'Cut',          group: 'Action' },
  { macro: 'LV_SYMBOL_PASTE',       cp: 0xF0EA, label: 'Paste',        group: 'Action' },
  { macro: 'LV_SYMBOL_SAVE',        cp: 0xF0C7, label: 'Save',         group: 'Action' },
  { macro: 'LV_SYMBOL_BACKSPACE',   cp: 0xF55A, label: 'Backspace',    group: 'Action' },
  // ── Nav ────────────────────────────────────────────────────────────────────
  { macro: 'LV_SYMBOL_LEFT',        cp: 0xF053, label: 'Left',         group: 'Nav' },
  { macro: 'LV_SYMBOL_RIGHT',       cp: 0xF054, label: 'Right',        group: 'Nav' },
  { macro: 'LV_SYMBOL_UP',          cp: 0xF077, label: 'Up',           group: 'Nav' },
  { macro: 'LV_SYMBOL_DOWN',        cp: 0xF078, label: 'Down',         group: 'Nav' },
  { macro: 'LV_SYMBOL_HOME',        cp: 0xF015, label: 'Home',         group: 'Nav' },
  { macro: 'LV_SYMBOL_BARS',        cp: 0xF0C9, label: 'Bars',         group: 'Nav' },
  // ── Media ──────────────────────────────────────────────────────────────────
  { macro: 'LV_SYMBOL_PLAY',        cp: 0xF04B, label: 'Play',         group: 'Media' },
  { macro: 'LV_SYMBOL_PAUSE',       cp: 0xF04C, label: 'Pause',        group: 'Media' },
  { macro: 'LV_SYMBOL_STOP',        cp: 0xF04D, label: 'Stop',         group: 'Media' },
  { macro: 'LV_SYMBOL_PREV',        cp: 0xF048, label: 'Prev',         group: 'Media' },
  { macro: 'LV_SYMBOL_NEXT',        cp: 0xF051, label: 'Next',         group: 'Media' },
  { macro: 'LV_SYMBOL_EJECT',       cp: 0xF052, label: 'Eject',        group: 'Media' },
  { macro: 'LV_SYMBOL_SHUFFLE',     cp: 0xF074, label: 'Shuffle',      group: 'Media' },
  { macro: 'LV_SYMBOL_LOOP',        cp: 0xF079, label: 'Loop',         group: 'Media' },
  { macro: 'LV_SYMBOL_AUDIO',       cp: 0xF001, label: 'Audio',        group: 'Media' },
  { macro: 'LV_SYMBOL_VIDEO',       cp: 0xF008, label: 'Video',        group: 'Media' },
  { macro: 'LV_SYMBOL_LIST',        cp: 0xF00B, label: 'List',         group: 'Media' },
  { macro: 'LV_SYMBOL_MUTE',        cp: 0xF026, label: 'Mute',         group: 'Media' },
  { macro: 'LV_SYMBOL_VOLUME_MID',  cp: 0xF027, label: 'Vol Mid',      group: 'Media' },
  { macro: 'LV_SYMBOL_VOLUME_MAX',  cp: 0xF028, label: 'Vol Max',      group: 'Media' },
  // ── Status ─────────────────────────────────────────────────────────────────
  { macro: 'LV_SYMBOL_WARNING',       cp: 0xF071, label: 'Warning',      group: 'Status' },
  { macro: 'LV_SYMBOL_BELL',          cp: 0xF0F3, label: 'Bell',         group: 'Status' },
  { macro: 'LV_SYMBOL_WIFI',          cp: 0xF1EB, label: 'WiFi',         group: 'Status' },
  { macro: 'LV_SYMBOL_BLUETOOTH',     cp: 0xF293, label: 'Bluetooth',    group: 'Status' },
  { macro: 'LV_SYMBOL_GPS',           cp: 0xF124, label: 'GPS',          group: 'Status' },
  { macro: 'LV_SYMBOL_CHARGE',        cp: 0xF0E7, label: 'Charge',       group: 'Status' },
  { macro: 'LV_SYMBOL_BATTERY_FULL',  cp: 0xF240, label: 'Battery Full', group: 'Status' },
  { macro: 'LV_SYMBOL_BATTERY_3',     cp: 0xF241, label: 'Battery 3',    group: 'Status' },
  { macro: 'LV_SYMBOL_BATTERY_2',     cp: 0xF242, label: 'Battery 2',    group: 'Status' },
  { macro: 'LV_SYMBOL_BATTERY_1',     cp: 0xF243, label: 'Battery 1',    group: 'Status' },
  { macro: 'LV_SYMBOL_BATTERY_EMPTY', cp: 0xF244, label: 'Battery Empty',group: 'Status' },
  { macro: 'LV_SYMBOL_USB',           cp: 0xF287, label: 'USB',          group: 'Status' },
  // ── System ─────────────────────────────────────────────────────────────────
  { macro: 'LV_SYMBOL_SETTINGS',    cp: 0xF013, label: 'Settings',     group: 'System' },
  { macro: 'LV_SYMBOL_POWER',       cp: 0xF011, label: 'Power',        group: 'System' },
  { macro: 'LV_SYMBOL_REFRESH',     cp: 0xF021, label: 'Refresh',      group: 'System' },
  { macro: 'LV_SYMBOL_DOWNLOAD',    cp: 0xF019, label: 'Download',     group: 'System' },
  { macro: 'LV_SYMBOL_UPLOAD',      cp: 0xF093, label: 'Upload',       group: 'System' },
  { macro: 'LV_SYMBOL_CALL',        cp: 0xF095, label: 'Call',         group: 'System' },
  { macro: 'LV_SYMBOL_KEYBOARD',    cp: 0xF11C, label: 'Keyboard',     group: 'System' },
  { macro: 'LV_SYMBOL_FILE',        cp: 0xF15B, label: 'File',         group: 'System' },
  { macro: 'LV_SYMBOL_DIRECTORY',   cp: 0xF07B, label: 'Directory',    group: 'System' },
  { macro: 'LV_SYMBOL_IMAGE',       cp: 0xF03E, label: 'Image',        group: 'System' },
  { macro: 'LV_SYMBOL_TINT',        cp: 0xF043, label: 'Tint',         group: 'System' },
  { macro: 'LV_SYMBOL_SD_CARD',     cp: 0xF7C2, label: 'SD Card',      group: 'System' },
  { macro: 'LV_SYMBOL_ENVELOPE',    cp: 0xF0E0, label: 'Envelope',     group: 'System' },
  { macro: 'LV_SYMBOL_DRIVE',       cp: 0xF01C, label: 'Drive',        group: 'System' },
  { macro: 'LV_SYMBOL_NEW_LINE',    cp: 0xF8A2, label: 'New Line',     group: 'System' },
]

// Helper: extract { viewBox, path } from any FA icon definition
function iconToEntry(def) {
  const [w, h, , , pd] = def.icon
  return { viewBox: `0 0 ${w} ${h}`, path: Array.isArray(pd) ? pd.join(' ') : pd }
}

// Manual overrides: icons missing from free-solid, codepoint-remapped in FA6, or brand icons.
const OVERRIDE_BY_MACRO = {
  // FA6 remapped plus to U+002B; use solid faPlus by name (same visual)
  LV_SYMBOL_PLUS: fas.faPlus ? iconToEntry(fas.faPlus) : null,
  // FA brand icons (not in free-solid)
  LV_SYMBOL_USB:       fab.faUsb       ? iconToEntry(fab.faUsb)       : null,
  LV_SYMBOL_BLUETOOTH: fab.faBluetooth ? iconToEntry(fab.faBluetooth) : null,
  // 0xF8A2 not present in all FA releases; path from LVGL FA5 reference (return/newline arrow)
  LV_SYMBOL_NEW_LINE: {
    viewBox: '0 0 512 512',
    path: 'M432 0c-44.2 0-80 35.8-80 80v208H145l55-55c9.4-9.4 9.4-24.6 0-33.9s-24.6-9.4-33.9 0L56 310c-9.4 9.4-9.4 24.6 0 33.9l110.1 110.1c9.4 9.4 24.6 9.4 33.9 0s9.4-24.6 0-33.9L145 365h207c13.3 0 24-10.7 24-24V80c0-17.7 14.3-32 32-32h80c8.8 0 16-7.2 16-16s-7.2-16-16-16H432z',
  },
}

// Build Unicode hex → icon definition map from FA package
const byUnicode = {}
for (const [, val] of Object.entries(fas)) {
  if (val && typeof val === 'object' && Array.isArray(val.icon) && typeof val.icon[3] === 'string') {
    byUnicode[val.icon[3]] = val
  }
}

// Resolve each symbol
const resolved = []
for (const sym of SYMBOLS) {
  if (OVERRIDE_BY_MACRO[sym.macro]) {
    resolved.push({ ...sym, ...OVERRIDE_BY_MACRO[sym.macro] })
    continue
  }
  const cpHex = sym.cp.toString(16)
  const def = byUnicode[cpHex]
  if (!def) {
    console.warn(`MISSING: ${sym.macro} (0x${cpHex.toUpperCase()}) — add to OVERRIDE_BY_MACRO`)
    continue
  }
  const [w, h, , , pathData] = def.icon
  resolved.push({
    macro: sym.macro,
    label: sym.label,
    group: sym.group,
    viewBox: `0 0 ${w} ${h}`,
    path: Array.isArray(pathData) ? pathData.join(' ') : pathData,
  })
}

// Emit TypeScript source
const lines = [
  '// AUTO-GENERATED by scripts/genSymbols.mjs — do not edit by hand.',
  '// Source: @fortawesome/free-solid-svg-icons (CC BY 4.0). See NOTICE.md.',
  '',
  'export interface LvglSymbol {',
  "  macro: string   // 'LV_SYMBOL_OK'",
  "  label: string   // 'OK'",
  "  group: string   // 'Action' | 'Media' | 'Nav' | 'Status' | 'System'",
  "  viewBox: string // '0 0 512 512'",
  "  path: string    // SVG path d attribute",
  '}',
  '',
  'export const LVGL_SYMBOLS: LvglSymbol[] = [',
]

let lastGroup = ''
for (const s of resolved) {
  if (s.group !== lastGroup) {
    const pad = '─'.repeat(Math.max(0, 70 - s.group.length))
    lines.push(`  // ── ${s.group} ${pad}`)
    lastGroup = s.group
  }
  lines.push('  {')
  lines.push(`    macro: ${JSON.stringify(s.macro)}, label: ${JSON.stringify(s.label)}, group: ${JSON.stringify(s.group)},`)
  lines.push(`    viewBox: ${JSON.stringify(s.viewBox)},`)
  lines.push(`    path: ${JSON.stringify(s.path)},`)
  lines.push('  },')
}

lines.push(']', '')
lines.push("export function symbolSvg(s: LvglSymbol, color = '#ffffff'): string {")
lines.push('  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${s.viewBox}" fill="${color}"><path d="${s.path}"/></svg>`')
lines.push('}', '')

writeFileSync(OUT, lines.join('\n'), 'utf8')
console.log(`Generated ${resolved.length} symbols → ${OUT}`)
if (resolved.length < 58) {
  console.error(`WARNING: only ${resolved.length} symbols (expected ~60). Check MISSING warnings above.`)
}
