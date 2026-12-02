/**
 * Tiny element builder (text always goes through textContent, never innerHTML) and the page
 * theme probe: X's light or dark look, judged ONLY from the computed background colour of
 * document.body. No markup, storage, cookies, settings or identity are read; nothing is sent.
 */
(function () {
  const ns = (globalThis.__xmark = globalThis.__xmark || {});

  /**
   * @param {Document} doc
   * @param {string} tag
   * @param {Record<string, string>} [attrs]
   * @param {string} [text]
   */
  ns.el = function el(doc, tag, attrs = {}, text) {
    const node = doc.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    if (text !== undefined) node.textContent = text;
    return node;
  };

  ns.clear = function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  };

  // Computed colours: "rgb(r, g, b)", "rgba(r, g, b, a)" or the space form "rgb(r g b / a)".
  const RGB =
    /^rgba?\(\s*([\d.]+)(?:\s*,\s*|\s+)([\d.]+)(?:\s*,\s*|\s+)([\d.]+)\s*(?:[,/]\s*([\d.]+)(%?)\s*)?\)$/i;
  // Above this relative luminance black text contrasts better than white: (L + 0.05)^2 = 0.0525.
  const LIGHT_ABOVE = Math.sqrt(0.0525) - 0.05;

  const channel = (v) => {
    const c = Math.min(255, v) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };

  /**
   * 'light' or 'dark' for a CSS background colour string; null when it cannot be judged
   * (not an rgb() value, or fully transparent).
   * @param {unknown} value
   * @returns {'light' | 'dark' | null}
   */
  function classifyBackground(value) {
    const m = typeof value === 'string' ? RGB.exec(value.trim()) : null;
    if (!m) return null;
    const alpha = m[4] === undefined ? 1 : Number(m[4]) / (m[5] ? 100 : 1);
    if (!(alpha > 0)) return null;
    const lum = 0.2126 * channel(+m[1]) + 0.7152 * channel(+m[2]) + 0.0722 * channel(+m[3]);
    return lum > LIGHT_ABOVE ? 'light' : 'dark';
  }

  /**
   * X's look on this page from the body's rendered background: X Default (white) is light,
   * Dim and Lights out are dark. Unknown or unreadable gives 'dark' (the look before themes).
   * @param {Document} doc
   * @returns {'light' | 'dark'}
   */
  function pageTheme(doc) {
    try {
      const view = doc.defaultView ?? globalThis;
      return classifyBackground(view.getComputedStyle(doc.body).backgroundColor) ?? 'dark';
    } catch {
      return 'dark';
    }
  }

  ns.classifyBackground = classifyBackground;
  ns.pageTheme = pageTheme;
})();
