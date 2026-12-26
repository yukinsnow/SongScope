// Built frontend contract tests. This fake IPC endpoint does not replace native tests.
const { runBrowser, newPage, loadApp } = require('./browser.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const JSZip = require('jszip');
const { Midi } = require('@tonejs/midi');
const midiFixture = require('./midi-fixture.cjs');

function verifyMidi(bytes) {
  const midi = new Midi(bytes);
  assert.deepEqual(midi.tracks.flatMap(t => t.notes.map(n => n.midi)), [60, 67]);
}

runBrowser(async () => {
  const sample = await midiFixture();
  const page = await newPage({ desktop: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(base64 => {
    window.isTauri = true;
    window.saves = [];
    window.credits = [];
    window.outcome = 'cancel';
    window.swAttempts = [];
    navigator.serviceWorker.register = async url => { window.swAttempts.push(url); };
    window.__TAURI_INTERNALS__ = { async invoke(cmd, args, options) {
      if (cmd === 'open_credit') { window.credits.push(args.url); return; }
      if (cmd === 'open_song') {
        if (window.outcome === 'cancel') return new ArrayBuffer(0);
        if (window.outcome === 'error') throw 'read-failed';
        const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
        const name = new TextEncoder().encode('钢琴 1.song');
        const packet = new Uint8Array(4 + name.length + bytes.length);
        new DataView(packet.buffer).setUint32(0, name.length, true);
        packet.set(name, 4); packet.set(bytes, 4 + name.length);
        return packet.buffer;
      }
      if (cmd === 'save_export') {
        if (!(args instanceof Uint8Array)) throw Error('raw bytes required');
        if (window.outcome === 'cancel') return false;
        if (window.outcome === 'error') throw 'already-exists';
        const name = decodeURIComponent(options.headers['x-songscope-name']);
        window.saves.push({ name, bytes: [...args] });
        return true;
      }
      throw Error('Unexpected IPC: ' + cmd);
    } };
  }, sample.toString('base64'));
  await loadApp(page);
  await page.waitForSelector('.welcome');
  assert.deepEqual(await page.evaluate(() => [window.s1?.isDesktop, typeof window.__s1,
    !!document.querySelector('link[rel="manifest"]'), window.swAttempts]), [true, 'undefined', false, []]);
  await page.locator('footer a').first().click();
  assert.deepEqual(await page.evaluate(() => window.credits), ['https://github.com/yukinsnow']);
  const open = page.locator('.welcomeActions .primary');
  await open.click();
  await page.waitForSelector('.welcomeActions .primary:enabled');
  assert.equal(await page.locator('.status,.busy').count(), 0);
  await page.evaluate(() => { window.outcome = 'error'; });
  await open.click();
  await page.getByText(/Cannot open the project/).waitFor();
  await page.evaluate(() => { window.outcome = 'ok'; });
  assert.equal(await page.evaluate(async () => (await window.s1.openSong()).name), '钢琴 1.song');
  await open.click();
  await page.locator('.songInfo h1').waitFor();
  assert.equal(await page.locator('.songInfo h1').innerText(), 'Piano test');
  await page.locator('.switch button').nth(1).click();
  const exportAll = page.locator('.exportBar button').last();
  await exportAll.click();
  await page.waitForFunction(() => window.saves.length === 1);
  const midi = await page.evaluate(() => window.saves[0]);
  assert.match(midi.name, /\.mid$/);
  verifyMidi(Buffer.from(midi.bytes));
  await page.evaluate(() => { window.outcome = 'cancel'; });
  await exportAll.click();
  await page.waitForSelector('.exportBar button:last-child:enabled');
  await page.evaluate(() => { window.outcome = 'error'; });
  await exportAll.click();
  await page.getByText(/file already exists/i).waitFor();
  assert.equal(await page.evaluate(() => window.saves.length), 1);
  await page.evaluate(() => { window.outcome = 'ok'; });
  await page.locator('.switch button').first().click();
  await page.locator('.compatibilityToggle').click();
  await page.locator('.compatibilityDownload:enabled').click();
  await page.waitForFunction(() => window.saves.length === 2);
  const copy = await page.evaluate(() => window.saves[1]);
  assert.match(copy.name, /\.song$/);
  const zip = await JSZip.loadAsync(Buffer.from(copy.bytes));
  assert.ok(zip.file('Performances/notes.musicx'));
  assert.deepEqual(errors, []);
  assert.deepEqual(page.remoteRequests, []);
  await page.close();

  const web = await newPage({ width: 390, height: 844 });
  await loadApp(web);
  assert.deepEqual(await web.evaluate(() => [typeof window.s1, !!document.querySelector('link[rel="manifest"]')]), ['undefined', true]);
  await web.locator('input[type="file"]').setInputFiles({ name: 'web.song', mimeType: 'application/zip', buffer: sample });
  await web.locator('.switch button').nth(1).click();
  const save = web.locator('.exportBar button').last();
  const [download] = await Promise.all([web.waitForEvent('download'), save.click()]);
  verifyMidi(fs.readFileSync(await download.path()));
  await web.evaluate(() => {
    navigator.canShare = ({ files }) => files[0] instanceof File;
    navigator.share = async ({ files }) => { window.shared = [...new Uint8Array(await files[0].arrayBuffer())]; };
  });
  await save.click();
  await web.waitForFunction(() => window.shared);
  verifyMidi(Buffer.from(await web.evaluate(() => window.shared)));
  // The legacy smoke project's artwork is only an incomplete PNG header.
  await web.locator('input[type="file"]').setInputFiles('fixtures/smoke.song');
  await web.locator('.songInfo h1').filter({ hasText: 'Smoke Test' }).waitFor();
  await web.locator('.noArtwork').waitFor();
  assert.deepEqual(web.remoteRequests, []);
  console.log('PASS: desktop IPC contract, isolated builds, cancel/errors, MIDI + compatibility copy, web download + mobile share');
});
