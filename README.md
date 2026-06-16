# Figma → LVGL

Generate LVGL v9.2 C++ UI code from Figma frames. Design your embedded UI in Figma, export ready-to-compile code.

## Features

- **Frame → C++ codegen** — select any Figma frame and get `.cpp` / `.h` / `.c` files
- **LVGL Symbol Icons** — drag FontAwesome icons onto frames; plugin maps them to `LV_SYMBOL_*` macros
- **Widget Override** — force any node to a specific LVGL widget type (label, button, image, ...)
- **Warnings panel** — unsupported nodes and potential issues flagged before export
- **ZIP export** — download all generated files in one click

## Install

**Figma Community:** *link pending review — will be added after approval*

**Manual / Development:**

```bash
git clone https://github.com/WarumSindNamenSoSchwer/figma-to-lvgl
cd figma-to-lvgl
npm install
npm run build
```

Figma Desktop: **Plugins → Development → Import plugin from manifest...** → select `manifest.json`.

## Usage

1. Select one or more Figma frames in the canvas
2. Open the plugin (right-click → Plugins → Figma → LVGL)
3. **Generate tab**: preview generated files, then Copy or Download ZIP
4. **Icons tab**: drag a symbol icon onto a frame to insert it as `lv_label` with the matching `LV_SYMBOL_*` macro
5. **Override tab**: force any node to a specific LVGL widget type

Drop the exported files into your firmware project's LVGL UI directory and compile.

### Example: Simplicity Studio

| File pattern | Target path |
|---|---|
| `Screens/*.{h,cpp}` | `Src/Application/UI/Screens/` |
| `Container/*.{h,cpp}` | `Src/Application/UI/Container/` |
| `Icons/*.c` | `Src/Application/UI/Icons/` |

No `.cproject` edits needed if those folders are already in the build tree.

## Development

```bash
npm run watch        # incremental rebuild on save
npm test             # vitest — 63 tests
npm run typecheck    # tsc --noEmit
npm run gen:symbols  # regenerate LV_SYMBOL mappings from FontAwesome
```

`src/generator/` has zero Figma imports and is fully testable offline with vitest. The Figma boundary is `src/main/extract.ts` which converts live Figma nodes into plain `FigmaNodeSnapshot` objects.

## Publish to Figma Community

The plugin listing is submitted through Figma Desktop — there is no CLI path.

1. Open Figma Desktop, load the plugin locally (Import from manifest, if not already loaded)
2. **Plugins → Development → figma-lvgl → right-click → Publish...**
3. Fill in the dialog:
   - **Name**: Figma → LVGL
   - **Icon**: export `assets/icon.svg` as PNG (128×128) and upload
   - **Cover art**: export `assets/cover.svg` as PNG (1920×960) and upload
   - **Tagline**: Generate LVGL v9.2 C++ UI code from Figma frames
   - **Tags**: lvgl, embedded, c++, code-generation, ui, esp32
   - **Support contact**: mcsinfomail@gmail.com
4. **Submit for review** — Figma reviews within days to ~2 weeks
5. After approval: replace the placeholder link in this README with the Community listing URL

Manifest note: `networkAccess.allowedDomains` is set to `["none"]`, so the plugin makes no network requests. This simplifies the review.

## License

Code: [MIT](LICENSE)

Icons: FontAwesome Solid and Brands icons are used as dev dependencies for LVGL symbol matching only — not redistributed in any build output. See [NOTICE.md](NOTICE.md) for full attribution (CC BY 4.0).
