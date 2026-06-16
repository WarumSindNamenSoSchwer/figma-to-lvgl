// IR types — plain data, no Figma API references.
// FigmaNodeSnapshot is also defined here so main/ can import it without pulling in Figma globals.

export type WidgetKind = 'label' | 'image' | 'button' | 'line' | 'obj';
export type FontPx = 20 | 32 | 36 | 48;
export type ImageFormat = 'I1' | 'I2' | 'I4' | 'RGB565';

export interface IRColor {
  r: number; // 0-255
  g: number;
  b: number;
}

export interface IRFlex {
  flow: 'LV_FLEX_FLOW_ROW' | 'LV_FLEX_FLOW_COLUMN';
  mainAlign: string;
  crossAlign: string;
  trackAlign: string;
  gap: number;
  padLeft: number;
  padRight: number;
  padTop: number;
  padBottom: number;
}

export interface IRLayout {
  x: number;
  y: number;
  w: number;
  h: number;
  usePct: boolean; // w >= 360 → LV_PCT(100)
  flex?: IRFlex;
}

export interface IRStyle {
  bgColor: IRColor;
  bgOpa: number; // 0-255
  borderWidth: number;
  radius: number;
  opa: number;
}

export interface IRWidget {
  kind: WidgetKind;
  varName: string;
  layout: IRLayout;
  style: IRStyle;
  dynamic?: boolean;
  // label / button caption
  text?: string;
  textIsSymbol?: boolean; // true → emit macro unquoted (LV_SYMBOL_OK vs "string")
  font?: FontPx;
  textColor?: IRColor;
  // image
  imageRef?: string; // lv_image_dsc_t symbol name
  // line
  linePoints?: Array<{ x: number; y: number }>;
  lineColor?: IRColor;
  lineWidth?: number;
  // button
  caption?: string;
  captionFont?: FontPx;
  captionColor?: IRColor;
}

export interface IRContainer {
  className: string;   // e.g. "StatusContainer"
  fileBase: string;    // e.g. "statusContainer"
  layout: IRLayout;
  style: IRStyle;
  widgets: IRWidget[];
  children: IRContainer[];
  hasDynamic: boolean;
  dynamicMembers: string[];
}

export interface IRScreen {
  className: string;   // e.g. "HomeScreen"
  fileBase: string;    // e.g. "homeScreen"
  bgColor: IRColor;
  containers: IRContainer[];
}

export interface IRImage {
  symbol: string;     // C symbol name, e.g. "IconFoo"
  format: ImageFormat;
  w: number;
  h: number;
  palette: number[];  // ARGB8888 entries as bytes [B,G,R,A, B,G,R,A, ...]
  bytes: number[];    // pixel data
  hash: string;       // Figma imageHash (for dedup)
}

export type WarningCode =
  | 'OUT_OF_BOUNDS'
  | 'FONT_SNAP'
  | 'UNMAPPABLE_WIDGET'
  | 'GRADIENT_FLATTENED'
  | 'LAYOUT_APPROX';

export interface Warning {
  code: WarningCode;
  message: string;
  nodeId?: string;
  nodeName?: string;
}

export interface IRProject {
  screens: IRScreen[];
  images: Map<string, IRImage>;
  warnings: Warning[];
}

// ── Snapshot types (plain serializable, no Figma API refs) ───────────────────

export interface FigmaColor {
  r: number; // 0-1
  g: number;
  b: number;
  a: number;
}

export interface FigmaGradientStop {
  color: FigmaColor;
  position: number;
}

export interface FigmaFill {
  type: 'SOLID' | 'IMAGE' | 'GRADIENT_LINEAR' | 'GRADIENT_RADIAL' | 'GRADIENT_ANGULAR' | 'NONE';
  color?: FigmaColor;
  imageHash?: string;
  gradientStops?: FigmaGradientStop[];
  opacity?: number;
  visible?: boolean;
}

export interface FigmaStroke {
  type: string;
  color: FigmaColor;
  opacity?: number;
}

export interface FigmaNodeSnapshot {
  id: string;
  name: string;
  type: string;
  visible: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  fills: FigmaFill[];
  strokes: FigmaStroke[];
  strokeWeight: number;
  cornerRadius: number;
  opacity: number;
  // TEXT
  characters?: string;
  fontSize?: number;
  textFillColor?: { r: number; g: number; b: number };
  // layout
  layoutMode?: string;
  primaryAxisAlignItems?: string;
  counterAxisAlignItems?: string;
  itemSpacing?: number;
  paddingLeft?: number;
  paddingRight?: number;
  paddingTop?: number;
  paddingBottom?: number;
  // tree
  children?: FigmaNodeSnapshot[];
  // overrides from pluginData
  lvglWidget?: string;
  lvglSymbol?: string; // e.g. "LV_SYMBOL_OK" — tags node as LVGL built-in symbol icon
}
