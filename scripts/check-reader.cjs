// Explicit, local-only inspection. Do not write screenshots of user projects into Git.
const { runBrowser, newPage, loadApp } = require('./browser.cjs');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
if (!process.env.SONG) throw new Error('Set SONG to an authorized local project');
const root = path.resolve(__dirname, '../logs/reader');
fs.mkdirSync(root, { recursive: true });
const sample = fs.readFileSync(process.env.SONG);

runBrowser(async () => {
  for (const width of [1280, 390]) {
    const page = await newPage({ width, height: 844, touch: width < 600, locale: 'zh-CN' });
    await loadApp(page);
    const screenshot = name => page.screenshot({ path: path.join(root, `reader-${width}-${name}.png`) });
    await page.locator('input[type="file"]').setInputFiles({ name: 'local.song', mimeType: 'application/zip', buffer: sample });
    await page.locator('.songInfo').waitFor();
    await screenshot('overview');
    await page.locator('.switch button').nth(1).click();
    await page.locator('.arrangement').waitFor();
    await screenshot('arrangement');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (width === 1280) {
      const result = await page.evaluate(async base64 => {
        const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
        const song = await window.__s1.readSong('local.song', bytes.buffer);
        const refs = song.tracks.flatMap(track => track.parts.map(part => ({ track, part })));
        const midi = window.__s1.exportPartsToMidi(refs, { arrange: true, tempo: song.tempo,
          tempoMap: song.tempoMap, meterMap: song.meterMap });
        const back = window.__s1.midiNotesFromBytes(midi.buffer.slice(midi.byteOffset, midi.byteOffset + midi.byteLength));
        return { tracks: song.tracks.length, clips: refs.length, notes: back.notes.length, bytes: midi.length };
      }, sample.toString('base64'));
      console.log('MIDI round trip:', result);
      await page.keyboard.press('F3');
      await page.locator('.channel').first().waitFor();
      const channels = await page.locator('.channel').evaluateAll(els => els.map(el => el.querySelector('strong').innerText));
      const target = channels.find(name => name.includes('Piano')) || channels.at(-1);
      const track = page.locator('.lane .trackHeader').filter({ has: page.getByText(target, { exact: true }) }).first();
      for (let i = 0; i < 2; i++) {
        await track.click();
        await page.locator('.channel.selected').waitFor();
        const visible = await page.locator('.channel.selected').evaluate(el => {
          const box = el.getBoundingClientRect(), parent = el.parentElement.getBoundingClientRect();
          return box.left >= parent.left - 1 && box.right <= parent.right + 1;
        });
        assert.ok(visible, 'selected channel is visible');
        if (!i) {
          await page.keyboard.press('F3');
          await page.keyboard.press('F3');
        }
      }
      await screenshot('linked');
    }
    assert.deepEqual(page.remoteRequests, []);
    await page.close();
  }
});
