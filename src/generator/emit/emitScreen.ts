import type { IRScreen, IRContainer } from '../ir'
import { colorMacro, fileHeader } from './cppUtil'

// ── .h file ──────────────────────────────────────────────────────────────────

export function emitScreenH(s: IRScreen): string {
  const guard = `SRC_APPLICATION_UI_SCREENS_${s.className.toUpperCase()}_H_`

  const containerIncludes = s.containers
    .map(c => `#include "Container/${c.fileBase}.h"`)
    .join('\n')

  const memberDecls = s.containers
    .map(c => `    ${c.className}* ${toCamelInst(c.className)} = nullptr;`)
    .join('\n')

  return `${fileHeader(s.fileBase + '.h', 'Generated screen')}
#ifndef ${guard}
#define ${guard}

#include "Inc/returnCode.h"
#include "lv_conf.h"
#include "lvgl.h"
#include "displayDataManager.h"
#include "Application/UI/screen.h"
${containerIncludes ? '\n' + containerIncludes : ''}
namespace UI {

class ${s.className} : public UI::Screen {
public:
    ${s.className}() = default;
    ~${s.className}();
    RETURN create() override;
    RETURN update() override;

private:
${memberDecls || '    // no containers'}
};

} // namespace UI

#endif /* ${guard} */
`
}

// ── .cpp file ─────────────────────────────────────────────────────────────────

export function emitScreenCpp(s: IRScreen): string {
  const dtorLines = s.containers
    .map(c => `    if (${toCamelInst(c.className)}) delete ${toCamelInst(c.className)};`)
    .join('\n')

  const createLines = s.containers
    .map(c => `    ${toCamelInst(c.className)} = new ${c.className}(screenObj);`)
    .join('\n')

  const updateLines = s.containers
    .map(c => `    if (${toCamelInst(c.className)}) ${toCamelInst(c.className)}->update();`)
    .join('\n')

  return `${fileHeader(s.fileBase + '.cpp', 'Generated screen')}
#include "${s.fileBase}.h"

namespace UI {

${s.className}::~${s.className}() {
${dtorLines || '    // no containers to delete'}
}

RETURN ${s.className}::create() {
    screenObj = lv_obj_create(nullptr);
    if (!screenObj) return RETURN::FAIL;

    lv_obj_set_style_bg_color(screenObj, ${colorMacro(s.bgColor)}, LV_PART_MAIN | LV_STATE_DEFAULT);
    lv_obj_set_style_bg_opa(screenObj, LV_OPA_COVER, LV_PART_MAIN | LV_STATE_DEFAULT);

${createLines || '    // no containers'}

    return RETURN::SUCCESS;
}

RETURN ${s.className}::update() {
${updateLines || '    // nothing to update'}
    return RETURN::SUCCESS;
}

} // namespace UI
`
}

function toCamelInst(className: string): string {
  return className.charAt(0).toLowerCase() + className.slice(1)
}
