/**
 * Styles injected into each shadow root, so nothing leaks into or out of X's page.
 * Two palettes, chosen per element by `data-theme` ('light' or 'dark') from X's own page
 * background (dom-util.js `pageTheme`). The extension's Appearance setting never applies here.
 * PALETTES is the only place in this file with colour values (tests/ui/no-hardcoded-colours.test.js).
 */
(function () {
  const ns = (globalThis.__xmark = globalThis.__xmark || {});

  const PALETTES = {
    // X "Lights out" (also used on Dim): the look the extension has always had on X.
    dark: {
      page: '#000000',
      text: '#e7e9ea',
      muted: '#71767b',
      border: '#2f3336',
      outline: '#536471',
      icon: '#71767b',
      'icon-active': '#1d9bf0',
      'icon-soft': 'rgba(29, 155, 240, 0.1)',
      focus: '#1d9bf0',
      fill: '#1a6fb5',
      'fill-hover': '#175f9b',
      'on-fill': '#ffffff',
      'disabled-bg': '#202327',
      'disabled-text': '#8b9196',
      danger: '#f4212e',
      success: '#00ba7c',
      glow: 'rgba(255, 255, 255, 0.2)',
    },
    // X "Default" (white): the icon grey and borders X uses there.
    light: {
      page: '#ffffff',
      text: '#0f1419',
      muted: '#536471',
      border: '#cfd9de',
      outline: '#cfd9de',
      icon: '#536471',
      'icon-active': '#1d9bf0',
      'icon-soft': 'rgba(29, 155, 240, 0.1)',
      focus: '#1468b0',
      fill: '#1468b0',
      'fill-hover': '#115a99',
      'on-fill': '#ffffff',
      'disabled-bg': '#eff3f4',
      'disabled-text': '#536471',
      danger: '#c4161f',
      success: '#00784f',
      glow: 'rgba(101, 119, 134, 0.3)',
    },
  };

  const vars = (palette) =>
    Object.entries(palette)
      .map(([name, value]) => `--xm-${name}: ${value};`)
      .join(' ');
  /** Dark is the default; `data-theme="light"` on the element switches it. */
  const themed = (selector) =>
    `${selector} { ${vars(PALETTES.dark)} }\n${selector}[data-theme="light"] { ${vars(PALETTES.light)} }`;

  ns.palettes = PALETTES;

  ns.styles = `
:host { display: inline-flex; align-items: center; position: relative; margin-left: 4px; }
* { box-sizing: border-box; }
${themed('.xm-btn')}
.xm-btn { position: relative; width: 40px; height: 34px; padding: 0; border: 0; border-radius: 9999px; background: transparent;
  color: var(--xm-icon); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
.xm-btn:hover, .xm-btn[aria-expanded="true"], .xm-btn[data-saved="true"] { color: var(--xm-icon-active); }
.xm-btn:hover { background: var(--xm-icon-soft); }
.xm-btn:focus-visible { outline: 2px solid var(--xm-focus); outline-offset: 0; }
.xm-btn .xm-mark { width: 24px; height: 15px; display: block; }
.xm-btn .xm-badge { position: absolute; right: 1px; bottom: 1px; width: 12px; height: 12px; display: block;
  border-radius: 9999px; box-shadow: 0 0 0 1.5px var(--xm-page); }
.xm-badge-dot { fill: var(--xm-icon-active); }
.xm-badge-tick { fill: none; stroke: var(--xm-on-fill); }
@media (prefers-reduced-motion: reduce) { .xm-btn { transition: none; } }
`;

  // The panel lives in its own host and root, so it carries its own copy of the base rules.
  ns.panelStyles = `
* { box-sizing: border-box; }
${themed('.xm-panel')}
.xm-panel { position: static; width: 100%; max-height: calc(100vh - 16px); overflow: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px;
  background: var(--xm-page); color: var(--xm-text); border: 1px solid var(--xm-border); border-radius: 16px;
  box-shadow: 0 0 15px var(--xm-glow); font: 400 15px/1.33 -apple-system, BlinkMacSystemFont,
  'Segoe UI', Roboto, Helvetica, Arial, sans-serif; text-align: left; animation: xm-fade 120ms ease-out; }
@keyframes xm-fade { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .xm-panel { animation: none; } .xm-primary { transition: none; } }
.xm-close { align-self: flex-end; height: 36px; padding: 0 16px; background: transparent; color: var(--xm-text);
  border: 1px solid var(--xm-outline); border-radius: 9999px; font: inherit; font-weight: 700; cursor: pointer; }
.xm-close:focus-visible { outline: 2px solid var(--xm-focus); outline-offset: 1px; }
.xm-title { margin: 0; font-size: 17px; font-weight: 700; }
.xm-field { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--xm-muted); }
.xm-field select, .xm-field input, .xm-field textarea { width: 100%; padding: 8px 10px; background: var(--xm-page);
  color: var(--xm-text); border: 1px solid var(--xm-border); border-radius: 8px; font: inherit; }
.xm-panel[data-theme="light"] { color-scheme: light; }
.xm-panel:not([data-theme="light"]) { color-scheme: dark; }
.xm-hint { margin: -6px 0 0; font-size: 13px; color: var(--xm-muted); }
.xm-hint:empty { display: none; }
.xm-field textarea { min-height: 72px; resize: vertical; }
.xm-field select:focus-visible, .xm-field input:focus-visible, .xm-field textarea:focus-visible,
.xm-primary:focus-visible { outline: 2px solid var(--xm-focus); outline-offset: 1px; border-color: var(--xm-focus); }
.xm-field ::placeholder { color: var(--xm-muted); opacity: 1; }
.xm-actions { display: flex; justify-content: flex-end; }
.xm-primary { min-width: 84px; height: 36px; padding: 0 18px; border: 0; border-radius: 9999px;
  background: var(--xm-fill); color: var(--xm-on-fill); font-family: inherit; font-size: 15px; font-weight: 700; line-height: 1; cursor: pointer; }
.xm-primary:hover:not(:disabled) { background: var(--xm-fill-hover); }
.xm-primary:disabled { background: var(--xm-disabled-bg); color: var(--xm-disabled-text); cursor: default; }
.xm-alert { margin: 0; color: var(--xm-danger); font-size: 13px; }
.xm-saved { margin: 0; display: flex; align-items: center; gap: 8px; color: var(--xm-success); font-weight: 700; }
.xm-saved svg { width: 20px; height: 20px; }
`;
})();
