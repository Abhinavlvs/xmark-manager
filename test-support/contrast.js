/**
 * WCAG 2 contrast helpers for colour tokens: parse `#rrggbb` and `rgb()/rgba()`, flatten
 * translucent colours over an opaque one, and compute relative luminance and contrast ratio.
 * Not under tests/.
 */

/** @returns {{r: number, g: number, b: number, a: number}} */
export function parseColor(text) {
  const s = String(text).trim().toLowerCase();
  const hex = /^#([0-9a-f]{6})$/.exec(s);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
  }
  const fn = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(s);
  if (fn) return { r: +fn[1], g: +fn[2], b: +fn[3], a: fn[4] === undefined ? 1 : +fn[4] };
  throw new Error(`not a colour: ${text}`);
}

/** `top` (possibly translucent, or with an extra `alpha` such as CSS opacity) over opaque `under`. */
export function over(top, under, alpha = 1) {
  const t = typeof top === 'string' ? parseColor(top) : top;
  const u = typeof under === 'string' ? parseColor(under) : under;
  const a = t.a * alpha;
  const mix = (x, y) => x * a + y * (1 - a);
  return { r: mix(t.r, u.r), g: mix(t.g, u.g), b: mix(t.b, u.b), a: 1 };
}

const channel = (v) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

export function luminance(color) {
  const c = typeof color === 'string' ? parseColor(color) : color;
  return 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b);
}

export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
