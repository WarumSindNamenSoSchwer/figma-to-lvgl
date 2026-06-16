import type { IRImage } from '../ir'
import { hexDump } from './cppUtil'

export function emitIcon(img: IRImage): string {
  const sym = img.symbol
  const symUpper = sym.toUpperCase()
  const cfMap: Record<string, string> = {
    RGB565: 'LV_COLOR_FORMAT_RGB565',
    I1: 'LV_COLOR_FORMAT_I1',
    I2: 'LV_COLOR_FORMAT_I2',
    I4: 'LV_COLOR_FORMAT_I4',
  }
  const cf = cfMap[img.format] ?? 'LV_COLOR_FORMAT_RGB565'

  return `#ifdef __has_include
    #if __has_include("lvgl.h")
        #ifndef LV_LVGL_H_INCLUDE_SIMPLE
            #define LV_LVGL_H_INCLUDE_SIMPLE
        #endif
    #endif
#endif

#if defined(LV_LVGL_H_INCLUDE_SIMPLE)
    #include "lvgl.h"
#else
    #include "Lib/LVGL/lvgl.h"
#endif


#ifndef LV_ATTRIBUTE_MEM_ALIGN
#define LV_ATTRIBUTE_MEM_ALIGN
#endif

#ifndef LV_ATTRIBUTE_IMAGE_${symUpper}
#define LV_ATTRIBUTE_IMAGE_${symUpper}
#endif

const LV_ATTRIBUTE_MEM_ALIGN LV_ATTRIBUTE_LARGE_CONST LV_ATTRIBUTE_IMAGE_${symUpper} uint8_t ${sym}_map[] = {
${hexDump(img.bytes)}
};

const lv_image_dsc_t ${sym} = {
  .header.cf = ${cf},
  .header.magic = LV_IMAGE_HEADER_MAGIC,
  .header.w = ${img.w},
  .header.h = ${img.h},
  .data_size = sizeof(${sym}_map),
  .data = ${sym}_map,
};
`
}
