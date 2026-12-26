const { runBrowser, newPage, loadApp } = require('./browser.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const kontaktSong = require('./kontakt-song.cjs');
const previews = path.resolve(__dirname, '../logs/theme');
fs.mkdirSync(previews, { recursive: true });

async function checkWidth(page, label) {
  const bad = await page.evaluate(() => [document.documentElement,
    ...document.querySelectorAll('header,.toolbar,.welcome,.arrangeTools,.exportBar,.pianoControls,.inspectMeta')]
    .filter(el => el.scrollWidth > el.clientWidth + 1)
    .map(el => `${el.className || el.tagName}: ${el.scrollWidth}/${el.clientWidth}`));
  assert.deepEqual(bad, [], label);
}
async function checkDemo(locale, width, height) {
  const page = await newPage({ locale, width, height, touch: width <= 768 });
  const label = `${locale}-${width}`;
  await loadApp(page);
  await page.locator('.demoOpen').waitFor();
  await checkWidth(page, label + ' home');
  await page.locator('.demoOpen').click();
  await page.locator('.switch button').nth(1).click();
  await checkWidth(page, label + ' arrangement');
  const row = page.locator('.lane').filter({ has: page.locator('strong', { hasText: /^Piano$/ }) }).first();
  const clip = row.locator('.clip').nth(1);
  await clip.evaluate(button => button.click());
  await page.keyboard.press('F2');
  await page.locator('.pianoNote').first().waitFor({ state: 'attached' });
  const palette = await page.evaluate(async () => {
    const q = selector => document.querySelector(selector);
    const style = selector => getComputedStyle(q(selector));
    const scroll = q('.timelineScroll');
    scroll.scrollLeft = innerWidth <= 590 ? 2148 : 1640;
    scroll.scrollTop = q('.lane.selected').offsetTop - q('.ruler').offsetHeight;
    await document.fonts.ready;
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    return {
      edge: style('.lane.selected .trackHeader').borderLeftColor,
      preview: style('.clip.picked svg').fill, piano: style('.pianoNote').backgroundColor,
      count: document.querySelectorAll('.pianoNote').length,
      inset: innerWidth - q('.toolbar > button').getBoundingClientRect().right,
      toolbar: q('.toolbar').offsetHeight, roll: q('.pianoRollViewport').clientHeight,
      timeline: scroll.clientHeight, bar: style('header').backgroundColor,
    };
  });
  assert.equal(palette.edge, 'rgb(162, 240, 28)', 'saved track swatch is not replaced');
  assert.equal(palette.piano, palette.preview, 'same adjusted foreground on clips and notes');
  assert.notEqual(palette.preview, 'none');
  assert.equal(palette.count, 152);
  assert.ok(palette.inset >= 4, 'F3 is fully inside the viewport');
  assert.equal(palette.bar, 'rgb(27, 29, 32)');
  assert.ok(palette.toolbar < 65 && palette.roll > 85 && palette.timeline > 34, `${label}: ${JSON.stringify(palette)}`);
  await checkWidth(page, label + ' piano');
  await page.screenshot({ path: path.join(previews, `piano-${label}.png`) });
  await page.keyboard.press('F3');
  await page.locator('.channel').first().waitFor();
  await checkWidth(page, label + ' channels');
  assert.equal(await page.locator('.midiInspector').count(), 0);
  await page.locator('.panelResizeHandle').press('End');
  await page.locator('.panelResizeHandle').press('Home');
  await page.locator('.arrangeTools').waitFor();
  await page.locator('.exportBar').waitFor();
  assert.deepEqual(page.remoteRequests, []);
  console.log(label, palette.count, 'notes; toolbar, roll, timeline:', palette.toolbar, palette.roll, palette.timeline);
  await page.close();
}
async function checkFallback() {
  const page = await newPage();
  await loadApp(page);
  await page.locator('input[type="file"]').setInputFiles({ name: 'palette.song', mimeType: 'application/zip', buffer: await kontaktSong() });
  await page.locator('.trackName').first().waitFor();
  const swatches = () => page.locator('.trackName').evaluateAll(els => els.map(el => getComputedStyle(el).borderLeftColor));
  const all = await swatches();
  assert.equal(all.length, 20);
  assert.equal(new Set(all).size, 10);
  assert.deepEqual(all.slice(0, 10), all.slice(10));
  await page.locator('.overviewTracks input').fill('Piano B');
  await page.waitForFunction(() => document.querySelectorAll('.trackName').length === 1);
  assert.deepEqual(await swatches(), [all[1]], 'search does not recolor a track');
  await page.locator('.trackName').first().click();
  assert.equal(await page.locator('.lane .trackHeader').first().evaluate(el => getComputedStyle(el).borderLeftColor), all[1]);
  assert.deepEqual(page.remoteRequests, []);
  await page.close();
}
runBrowser(async () => {
  for (const locale of ['zh-CN', 'en-US']) {
    for (const [width, height] of [[320, 640], [375, 812], [390, 844], [768, 1024], [960, 620], [1280, 920]]) {
      await checkDemo(locale, width, height);
    }
  }
  await checkFallback();
  console.log('PASS: Slate theme, bilingual responsive layout, original and fallback track colors');
});
