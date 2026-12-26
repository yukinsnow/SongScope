// Product photography. Only the bundled example and in-memory test projects are used.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const JSZip = require('jszip');
const { Midi } = require('@tonejs/midi');
const { buildSync } = require('esbuild');
const { runBrowser, newPage, loadApp } = require('../browser.cjs');
const kontaktSong = require('../kontakt-song.cjs');
const root = path.resolve(__dirname, '../..');
const out = path.join(root, 'logs/showcase/shots');
fs.mkdirSync(out, { recursive: true });

// A visual fixture, not a copy of a user's project. No recordings, paths or plugin binaries.
async function study() {
  const lib = { exports: {} };
  const js = buildSync({ entryPoints: [path.join(root, 'src/lib/musicx.ts')], platform: 'node',
    write: false, bundle: true, format: 'cjs' }).outputFiles[0].text;
  new Function('module', 'exports', js)(lib, lib.exports);
  const zip = new JSZip(), tracks = [], clips = [];
  const score = [
    ['Piano', '61C7FF', [0, 16, 32, 48, 64], 'Keys'],
    ['Bass', '83E39E', [0, 8, 16, 24, 32, 40, 56, 64, 72], 'Bass'],
    ['Pluck', 'FFBA68', [4, 12, 20, 28, 36, 44, 60, 68, 76], 'Pluck'],
    ['Viola', 'C397FF', [0, 16, 32, 48, 64], 'Viola'],
    ['Cello', 'F27995', [0, 8, 16, 24, 32, 40, 48, 56, 64, 72], 'Cello'],
    ['Drums', '68E9D9', [0, 16, 32, 48, 64], 'Beat'],
    ['Pad', 'FA9295', [0, 16, 32, 48, 64], 'Pad'],
    ['Harp', '9CBEF9', [8, 16, 32, 48, 64], 'Harp'],
    ['Guitar', 'F7DD6C', [0, 16, 32, 48, 64], 'Guitar'],
  ];
  for (const [i, [name, color, starts, label]] of score.entries()) {
    const parts = [];
    for (const [j, start] of starts.entries()) {
      const id = `part-${i}-${j}`, length = [1,2,4,7].includes(i) ? 8 : 16;
      const events = [];
      for (let n = 0; n < length*2; n++) {
        const offset = (i+j+n) % 8, step = [0,3,7,10,12,15,10,7][offset];
        const add = (pitch, duration) => events.push({ pitch, start:n/2, length:duration, velocity:68+offset*5 });
        switch (i) {
          case 0: if (!(n%4)) { add(48+step,1.85); add(55+step,1.85); } add(67+step,.42); break;
          case 1: if (n%4!==1) add(36+(n%3?0:7)+(j%3)*2,.45); break;
          case 2: add(72+step,.35); break;
          case 3: if (!(n%2)) { add(55+step,.92); add(62+step,.92); } break;
          case 4: if (!(n%3)) add(36+step,1); break;
          case 5: add(42,.22); if (!(n%2)) add(n%4?38:36,.42); break;
          default: if (!(n%2)) [0,4,7].forEach(k=>add(48+k+step,.9));
        }
      }
      zip.file(`Performances/${id}.musicx`,lib.exports.encodeMusicx(events));
      clips.push(`<MusicClip mediaID="${id}"><Url x:id="dataPath" url="media:///Performances/${id}.musicx"/></MusicClip>`);
      parts.push(`<MusicPart clipID="${id}" name="${label} ${j+1}" start="${start}" length="${length}" timeFormat="2"/>`);
    }
    tracks.push(`<MediaTrack name="${name}" mediaType="Music" color="FF${color}" trackID="t${i}" timeFormat="2"><List x:id="Events">${parts.join('')}</List></MediaTrack>`);
  }
  zip.file('Song/song.xml', `<Song xmlns:x="x" name="Blue Hour"><Attributes x:id="Root"><Attributes x:id="timeContext">
    <TempoMap><TempoMapSegment start="0" tempo="0.5" curveType="0"/></TempoMap>
    <TimeSignatureMap><TimeSignatureMapSegment start="0" numerator="4" denominator="4"/></TimeSignatureMap>
    </Attributes><List x:id="Tracks">${tracks.join('')}</List></Attributes></Song>`);
  zip.file('Song/mediapool.xml', `<MediaPool xmlns:x="x">${clips.join('')}</MediaPool>`);
  return zip.generateAsync({type:'nodebuffer'});
}

const settle = p => p.evaluate(async () => {
  await Promise.all([document.fonts.ready,...[...document.images].map(img => img.decode())]);
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
});
async function scene(lang, width, height, action) {
  const page = await newPage({ width, height, locale:lang==='zh'?'zh-CN':'en-US', touch:width<600 });
  const cdp = await page.context().newCDPSession(page);
  const scale = width < 600 ? 3 : 2;
  await cdp.send('Emulation.setDeviceMetricsOverride', {width,height,deviceScaleFactor:scale,mobile:false});
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  await loadApp(page);
  const shoot = async (name,selector) => {
    await page.mouse.move(1,1); await settle(page);
    const box = selector ? await page.locator(selector).boundingBox() : {x:0,y:0,width,height};
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
    const clip = {x:Math.floor(box.x),y:Math.floor(box.y),width:Math.ceil(box.width),height:Math.ceil(box.height+box.y%1),scale:1};
    const {data}=await cdp.send('Page.captureScreenshot',{format:'png',clip,captureBeyondViewport:true});
    const png=Buffer.from(data,'base64');
    assert.equal(png.readUInt32BE(16),clip.width*scale);
    fs.writeFileSync(path.join(out,`${lang}-${name}.png`),png);
    console.log(lang,name,png.readUInt32BE(16),png.readUInt32BE(20));
  };
  await action(page,shoot);
  assert.deepEqual(errors,[]); assert.deepEqual(page.remoteRequests,[]);
  await page.close();
}
async function loadFile(p,name,buffer) {
  await p.locator('input[type="file"]').setInputFiles({name,mimeType:'application/zip',buffer});
  await p.locator('.songInfo').waitFor();
}
async function arrange(p,zoom,height) {
  await p.locator('.switch button').last().click();
  await p.locator('.lane').first().waitFor();
  await p.locator('.arrangeZoom input').evaluateAll((inputs,values)=>{
    const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
    inputs.forEach((input,i)=>{set.call(input,values[i]);input.dispatchEvent(new Event('input',{bubbles:true}));});
  },[zoom,height]);
  await settle(p);
}
async function photograph(lang,fixture,rack) {
  await scene(lang,414,896,async(p,shot)=>{
    await p.locator('.demoOpen').click(); await p.locator('.songStats').waitFor();
    console.log('stats',await p.locator('.songStats').boundingBox());
    await shot('overview');
  });
  await scene(lang,342,815,async(p,shot)=>{
    await p.locator('.demoOpen').click(); await p.locator('.songInfo').waitFor();
    await p.keyboard.press('F3'); await p.locator('.channel').nth(7).locator('.channelTop').evaluate(b=>b.click());
    for (let n=0;n<6;n++) await p.locator('.panelResizeHandle').press('Shift+ArrowUp');
    await p.waitForTimeout(450);
    await p.evaluate(()=>{const list=document.querySelector('.channelScroll');list.scrollLeft=list.children[7].offsetLeft-8;});
    await settle(p);
    const strips = await p.locator('.channel').evaluateAll(a=>a.slice(7,9).map(c=>{
      const r=c.getBoundingClientRect();
      return [r.x,r.right,r.top,r.bottom,c.clientHeight,c.scrollHeight];
    }));
    console.log('strips',strips);
    for(const [x,right,,,client,scroll] of strips) assert.ok(x>=0&&right<=342&&client>=scroll-1);
    console.log('inserts',await p.locator('.channel').nth(7).locator('.pluginGroup').nth(1).boundingBox());
    await shot('mixer');
  });
  await scene(lang,564,940,async(p,shot)=>{
    await loadFile(p,'Chamber.song',rack);await p.keyboard.press('F3');
    await p.locator('.channel').nth(2).locator('.rackBadge button').click();
    assert.equal(await p.locator('.rackMatched').count(),2);
    assert.equal(await p.locator('.rackSlot').count(),2);
    assert.match(await p.locator('.rackList').innerText(),/Pizzicato/);
    console.log('strings',await p.locator('.rackDialog').boundingBox());
    assert.equal(await p.locator('.rackList').evaluate(e=>e.scrollHeight===e.clientHeight),true);
    await shot('rack','.rackDialog');
    await p.locator('.rackControls button').click();
    assert.equal(await p.locator('.rackSlot').count(),4);
  });
  await scene(lang,390,844,async(p,shot)=>{
    await p.locator('.demoOpen').click();await arrange(p,6,72);
    await p.locator('.lane').nth(7).locator('.clip').nth(1).evaluate(b=>b.click());
    await p.keyboard.press('F2');await p.locator('.pianoNote').first().waitFor({state:'attached'});
    await settle(p);
    assert.equal(await p.locator('.pianoNote').count(),152);
    await p.evaluate(()=>{
      const q=s=>document.querySelector(s);const el=q('.timelineScroll');el.scrollLeft=2148;el.scrollTop=q('.lane.selected').offsetTop-28;
      const box=q('.pianoRollViewport').getBoundingClientRect();const notes=[...document.querySelectorAll('.pianoNote')].filter(n=>{
        const r=n.getBoundingClientRect();return r.left>115&&r.left<320&&r.top>box.top+45&&r.bottom<box.bottom-25;});
      notes[Math.floor(notes.length/2)].click();
    });
    await p.locator('.noteDetails b').waitFor(); console.log('note:',await p.locator('.noteDetails').textContent());
    await shot('roll');
  });
  await scene(lang,414,834,async(p,shot)=>{
    await loadFile(p,'Blue Hour.song',fixture);await arrange(p,10,64);
    await p.locator('.lane').first().locator('.clip').nth(1).evaluate(b=>b.click());
    await p.locator('.timelineScroll').evaluate(el=>{el.scrollTop=50;el.scrollLeft=86;});
    await shot('cover');
  });
  await scene(lang,414,773,async(p,shot)=>{
    await loadFile(p,'Blue Hour.song',fixture);await arrange(p,10,68);
    for(const [i,j] of [[5,1],[6,1]])await p.locator('.lane').nth(i).locator('.clip').nth(j).evaluate(b=>b.click());
    await p.locator('.timelineScroll').evaluate(el=>{el.scrollLeft=158;el.scrollTop=150;});
    console.log('two selections',await p.locator('.clip.picked').evaluateAll(clips=>clips.map(el=>{const r=el.getBoundingClientRect();return [el.textContent,r.x,r.y,r.width,r.height]})));
    await shot('export');
    const [dl]=await Promise.all([p.waitForEvent('download'),p.locator('.exportBar button').first().click()]);
    const file=new Midi(fs.readFileSync(await dl.path()));
    assert.equal(file.tracks.flatMap(t=>t.notes).length,96);
    assert.equal(file.tracks.filter(t=>t.notes.length).length,2);
    console.log('PASS: two selected clips download as MIDI, 96 notes');
  });
  await scene(lang,1056,880,async(p,shot)=>{
    await loadFile(p,'Blue Hour.song',fixture);await arrange(p,13,56);
    await p.locator('.lane').first().locator('.clip').nth(1).evaluate(b=>b.click());
    await p.keyboard.press('F2');await p.locator('.pianoNote').first().waitFor({state:'attached'});
    await p.locator('.panelResizeHandle').press('Shift+ArrowDown');
    await p.locator('.panelResizeHandle').press('Shift+ArrowDown');
    await p.locator('.timelineScroll').evaluate(el=>{el.scrollTop=50;});
    await p.locator('.pianoNote').nth(23).evaluate(b=>b.click());await shot('wide');
  });
}
runBrowser(async()=>{
  const fixture=await study(),rack=await kontaktSong();
  for(const lang of ['zh','en'])await photograph(lang,fixture,rack);
});
