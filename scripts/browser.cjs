// Development only. Each test gets an isolated browser context. The files in
// dist/ are fulfilled in memory; no local web server or external site is needed.
const { chromium } = require('playwright-core');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const origin = 'https://songscope.test';
let browser;

async function runBrowser(test) {
  try {
    browser = await chromium.launch();
    await test();
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await browser?.close();
  }
}

async function newPage({ width = 1280, height = 840, locale = 'en-US', desktop = false, touch = false } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, locale, hasTouch: touch, serviceWorkers: 'block' });
  const root = path.resolve(__dirname, desktop ? '../dist-desktop' : '../dist');
  const remote = [];
  page.remoteRequests = remote;
  await page.context().route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === origin && ['GET', 'HEAD'].includes(req.method())) {
      const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
      if (file.startsWith(root + path.sep) && fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
        return route.fulfill({ path: file });
      }
      return route.fulfill({ status: 404, body: 'No such local test asset' });
    }
    if (/^https?:/.test(url.protocol)) {
      remote.push({ url: url.href, method: req.method(), hasUpload: req.postDataBuffer() !== null });
      // Only explicitly requested live checks may retrieve site resources.
      const live = process.env.WEB_URL || process.env.TEST_URL;
      if (!live || url.origin !== new URL(live).origin || !['GET', 'HEAD'].includes(req.method())) return route.abort();
    }
    return route.continue();
  });
  await page.context().routeWebSocket('**/*', socket => {
    remote.push({ url: socket.url(), method: 'WS' });
    socket.close();
  });
  return page;
}

const loadApp = (page, url) => page.goto(url || origin + '/index.html');
const loadStatic = (page, file) => page.goto(pathToFileURL(file).href);
module.exports = { runBrowser, newPage, loadApp, loadStatic };
