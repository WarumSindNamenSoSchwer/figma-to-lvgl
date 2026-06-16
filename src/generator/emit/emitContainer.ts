import type { IRContainer, IRWidget, FontPx } from '../ir'
import { colorMacro, opaConstant, sizeArg, emitZeroDecor, emitBgStyle, fileHeader } from './cppUtil'

// ── .h file ──────────────────────────────────────────────────────────────────

export function emitContainerH(c: IRContainer, imageRefs: Set<string>): string {
  const guard = `SRC_APPLICATION_UI_CONTAINER_${c.className.toUpperCase()}_H_`
  const childIncludes = c.children
    .map(ch => `#include "Container/${ch.fileBase}.h"`)
    .join('\n')
  const imageExterns = [...imageRefs]
    .map(sym => `extern const lv_image_dsc_t ${sym};`)
    .join('\n')

  const memberObjs = [
    ...c.widgets.map(w => `    lv_obj_t* ${w.varName} = nullptr;`),
    ...c.children.map(ch => `    ${ch.className}* ${toCamelInst(ch.className)} = nullptr;`),
  ].join('\n')

  return `${fileHeader(c.fileBase + '.h', 'Generated container')}
#ifndef ${guard}
#define ${guard}

#include "Inc/returnCode.h"
#include "lv_conf.h"
#include "lvgl.h"
#include "displayDataManager.h"
#include "Application/UI/uiContainer.h"
${childIncludes ? '\n' + childIncludes : ''}
${imageExterns ? '\n' + imageExterns : ''}
namespace UI {

class ${c.className} : public UI::UIContainer {
public:
    explicit ${c.className}(lv_obj_t* parent);
    ~${c.className}() override;
    RETURN create() override;
    RETURN update() override;

private:
${memberObjs || '    // no widget members'}
};

} // namespace UI

#endif /* ${guard} */
`
}

// ── .cpp file ─────────────────────────────────────────────────────────────────

export function emitContainerCpp(c: IRContainer): string {
  const dtorBody = [
    ...c.children.map(ch => `    if (${toCamelInst(ch.className)}) delete ${toCamelInst(ch.className)};`),
  ].join('\n')

  const createBody = emitCreateBody(c)
  const updateBody = emitUpdateBody(c)

  return `${fileHeader(c.fileBase + '.cpp', 'Generated container')}
#include "${c.fileBase}.h"

namespace UI {

${c.className}::${c.className}(lv_obj_t* parent) : UIContainer(parent) {
    create();
}

${c.className}::~${c.className}() {
${dtorBody || '    // nothing to delete'}
}

RETURN ${c.className}::create() {
${createBody}
    return RETURN::SUCCESS;
}

RETURN ${c.className}::update() {
${updateBody}
    return RETURN::SUCCESS;
}

} // namespace UI
`
}

// ── create() body ─────────────────────────────────────────────────────────────

function emitCreateBody(c: IRContainer): string {
  const lines: string[] = []
  const L = c.layout
  const S = c.style

  lines.push('    container = lv_obj_create(parent);')
  lines.push(`    lv_obj_set_size(container, ${sizeArg(L)});`)
  lines.push(`    lv_obj_set_pos(container, ${L.x}, ${L.y});`)
  lines.push(emitBgStyle('container', S))
  lines.push(emitZeroDecor('container'))

  if (L.flex) {
    const f = L.flex
    lines.push(`    lv_obj_set_flex_flow(container, ${f.flow});`)
    lines.push(`    lv_obj_set_flex_align(container, ${f.mainAlign}, ${f.crossAlign}, ${f.trackAlign});`)
    if (f.padLeft || f.padRight || f.padTop || f.padBottom) {
      if (f.padLeft) lines.push(`    lv_obj_set_style_pad_left(container, ${f.padLeft}, LV_PART_MAIN);`)
      if (f.padRight) lines.push(`    lv_obj_set_style_pad_right(container, ${f.padRight}, LV_PART_MAIN);`)
      if (f.padTop) lines.push(`    lv_obj_set_style_pad_top(container, ${f.padTop}, LV_PART_MAIN);`)
      if (f.padBottom) lines.push(`    lv_obj_set_style_pad_bottom(container, ${f.padBottom}, LV_PART_MAIN);`)
      if (f.gap) lines.push(`    lv_obj_set_style_pad_column(container, ${f.gap}, LV_PART_MAIN);`)
    }
  }

  lines.push('')

  // Collect fonts used
  const usedFonts = new Set<FontPx>()
  for (const w of c.widgets) {
    const f = w.font ?? w.captionFont
    if (f && f !== 36) usedFonts.add(f) // 36 is default, no need for style
  }

  for (const f of [...usedFonts].sort()) {
    lines.push(`    static lv_style_t font${f};`)
    lines.push(`    lv_style_init(&font${f});`)
    lines.push(`    lv_style_set_text_font(&font${f}, &lv_font_montserrat_${f});`)
    lines.push('')
  }

  // Widgets
  for (const w of c.widgets) {
    lines.push(emitWidget(w))
    lines.push('')
  }

  // Nested containers
  for (const ch of c.children) {
    const inst = toCamelInst(ch.className)
    lines.push(`    ${inst} = new ${ch.className}(container);`)
  }

  return lines.join('\n')
}

function emitWidget(w: IRWidget): string {
  const lines: string[] = []
  const i = '    '

  switch (w.kind) {
    case 'label': {
      const dynComment = w.dynamic ? ' // TODO: bind to dataManager' : ''
      lines.push(`${i}${w.varName} = lv_label_create(container);`)
      // Symbol macros must NOT be quoted; regular strings must be quoted + escaped
      const textArg = w.textIsSymbol ? (w.text ?? '') : `"${escapeStr(w.text ?? '')}"`
      lines.push(`${i}lv_label_set_text(${w.varName}, ${textArg});${dynComment}`)
      lines.push(`${i}lv_obj_set_pos(${w.varName}, ${w.layout.x}, ${w.layout.y});`)
      if (w.textColor) {
        lines.push(
          `${i}lv_obj_set_style_text_color(${w.varName}, ${colorMacro(w.textColor)}, LV_PART_MAIN | LV_STATE_DEFAULT);`
        )
      }
      if (w.font && w.font !== 36) {
        lines.push(`${i}lv_obj_add_style(${w.varName}, &font${w.font}, 0);`)
      }
      break
    }
    case 'image': {
      lines.push(`${i}${w.varName} = lv_image_create(container);`)
      if (w.imageRef) {
        lines.push(`${i}lv_image_set_src(${w.varName}, &${w.imageRef});`)
      }
      lines.push(`${i}lv_obj_set_pos(${w.varName}, ${w.layout.x}, ${w.layout.y});`)
      break
    }
    case 'button': {
      lines.push(`${i}${w.varName} = lv_button_create(container);`)
      lines.push(`${i}lv_obj_set_size(${w.varName}, ${sizeArg(w.layout)});`)
      lines.push(`${i}lv_obj_set_pos(${w.varName}, ${w.layout.x}, ${w.layout.y});`)
      const lblVar = w.varName + 'Label'
      lines.push(`${i}lv_obj_t* ${lblVar} = lv_label_create(${w.varName});`)
      lines.push(`${i}lv_label_set_text(${lblVar}, "${escapeStr(w.caption ?? '')}");`)
      lines.push(`${i}lv_obj_center(${lblVar});`)
      if (w.captionColor) {
        lines.push(
          `${i}lv_obj_set_style_text_color(${lblVar}, ${colorMacro(w.captionColor)}, LV_PART_MAIN | LV_STATE_DEFAULT);`
        )
      }
      if (w.captionFont && w.captionFont !== 36) {
        lines.push(`${i}lv_obj_add_style(${lblVar}, &font${w.captionFont}, 0);`)
      }
      break
    }
    case 'line': {
      const ptsVar = w.varName + 'Pts'
      const pts = (w.linePoints ?? [{ x: 0, y: 0 }, { x: 0, y: 0 }])
        .map(p => `{${p.x}, ${p.y}}`)
        .join(', ')
      lines.push(`${i}static lv_point_precise_t ${ptsVar}[] = { ${pts} };`)
      lines.push(`${i}${w.varName} = lv_line_create(container);`)
      lines.push(`${i}lv_line_set_points(${w.varName}, ${ptsVar}, ${(w.linePoints ?? []).length});`)
      lines.push(`${i}lv_obj_set_pos(${w.varName}, ${w.layout.x}, ${w.layout.y});`)
      if (w.lineColor) {
        lines.push(
          `${i}lv_obj_set_style_line_color(${w.varName}, ${colorMacro(w.lineColor)}, LV_PART_MAIN | LV_STATE_DEFAULT);`
        )
      }
      if (w.lineWidth) {
        lines.push(
          `${i}lv_obj_set_style_line_width(${w.varName}, ${w.lineWidth}, LV_PART_MAIN | LV_STATE_DEFAULT);`
        )
      }
      break
    }
    case 'obj': {
      lines.push(`${i}${w.varName} = lv_obj_create(container);`)
      lines.push(`${i}lv_obj_set_size(${w.varName}, ${sizeArg(w.layout)});`)
      lines.push(`${i}lv_obj_set_pos(${w.varName}, ${w.layout.x}, ${w.layout.y});`)
      lines.push(emitBgStyle(w.varName, w.style, i))
      lines.push(emitZeroDecor(w.varName, i))
      break
    }
  }

  return lines.join('\n')
}

// ── update() body ─────────────────────────────────────────────────────────────

function emitUpdateBody(c: IRContainer): string {
  if (!c.hasDynamic && c.children.length === 0) return '    // static — nothing to update'

  const lines: string[] = []

  for (const member of c.dynamicMembers) {
    lines.push(`    // TODO: bind to dataManager`)
    lines.push(`    // lv_label_set_text(${member}, dataManager.get${toPascalCase(member)}());`)
  }

  for (const ch of c.children) {
    const inst = toCamelInst(ch.className)
    lines.push(`    if (${inst}) ${inst}->update();`)
  }

  return lines.join('\n')
}

// ── helpers ───────────────────────────────────────────────────────────────────

function toCamelInst(className: string): string {
  return className.charAt(0).toLowerCase() + className.slice(1)
}

function toPascalCase(s: string): string {
  return s.replace(/^(.)/, c => c.toUpperCase())
}

function escapeStr(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')
}

// Collect all image refs used in a container (recursive)
export function collectImageRefs(c: IRContainer): Set<string> {
  const refs = new Set<string>()
  for (const w of c.widgets) {
    if (w.imageRef) refs.add(w.imageRef)
  }
  for (const ch of c.children) {
    for (const ref of collectImageRefs(ch)) refs.add(ref)
  }
  return refs
}
