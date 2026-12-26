// Capture the current UI from a synthetic project. Real-project helpers below
// opt in separately and always write to ignored logs, never to tracked shots.
const fs = require('node:fs');
const path = require('node:path');
const { runBrowser, newPage, loadApp } = require('./browser.cjs');
const midiFixture = require('./midi-fixture.cjs');

async function capture({ mobile = false, file, plugins = false } = {}) {
  const out = path.resolve(__dirname, '../logs/shots');
  fs.mkdirSync(out, { recursive: true });
  const page = await newPage({ width: mobile ? 390 : 1280, height: mobile ? 844 : 840,
    touch: mobile, locale: 'zh-CN' });
  await loadApp(page);
  const source = file ? fs.readFileSync(file) : await midiFixture();
  await page.locator('input[type="file"]').setInputFiles({ name: 'local.song', mimeType: 'application/zip', buffer: source });
  await page.locator('.songInfo').waitFor();
  const prefix = mobile ? 'mobile-' : file ? 'real-' : '';
  const shot = async name => {
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    await page.screenshot({ path: path.join(out, `${prefix}${name}.png`) });
  };
  await shot('overview');
  await page.locator('.switch button').nth(1).click();
  if (plugins) {
    await page.keyboard.press('F3');
    await page.locator('.mixer').waitFor();
    await shot('plugins');
  }
  const clip = page.locator('.clip:not(.audioClip)').first();
  if (await clip.count()) {
    await clip.evaluate(el => { el.scrollIntoView({ block: 'center', inline: 'center' }); el.click(); });
    await page.keyboard.press('F2');
    await page.locator('.midiInspector').waitFor();
    await shot('midi');
  }
  await page.close();
}
if (require.main === module) runBrowser(() => capture({ plugins: true }));
module.exports = capture;
