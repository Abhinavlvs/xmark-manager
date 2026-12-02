/**
 * Options composition root: gets the browser API only through the platform adapter.
 */

import { createDom } from '../ui/dom.js';
import { getBrowserApi } from '../platform/browser-api.js';
import { createPrivateAwareClient } from '../platform/private-client.js';
import { createOptionsApp } from './app.js';
import { createDownload } from '../ui/download.js';
import { LINKS } from './links.js';
import { safeOpenTarget } from '../ui/saved/view-model.js';
import { applyTheme } from '../ui/theme.js';

const browserApi = getBrowserApi();
const dom = createDom(document);

const permissions = {
  contains: (origins) => browserApi.permissions.contains({ origins }),
  // Must be called synchronously from a click handler (user gesture).
  request: (origins) => browserApi.permissions.request({ origins }),
};

function openUrl(url) {
  const target = safeOpenTarget(url);
  if (target) Promise.resolve(browserApi.tabs.create({ url: target })).catch(() => {});
}

const { client } = await createPrivateAwareClient(browserApi);
// The app reads the stored theme on start (header toggle and Appearance share it); until then
// theme.css follows the device, which is also the default, so System never flashes.
const app = createOptionsApp(dom, {
  client,
  win: window,
  permissions,
  version: browserApi.runtime.getManifest().version,
  links: LINKS,
  now: () => new Date(),
  createDownload: createDownload({ dom, urlApi: URL }),
  openUrl,
  applyTheme: (theme) => applyTheme(document.documentElement, theme),
});
document.getElementById('root').appendChild(app.element);
app.start();
