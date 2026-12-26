// Offline test of the built app and real worker. The synthetic .song stays in memory.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const kontaktSong = require('./kontakt-song.cjs');
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('no-proxy-server');
app.on('window-all-closed', () => {});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const root = path.resolve(__dirname, '..');
const js = (win, code) => win.webContents.executeJavaScript(code);
async function wait(win, expr) {
  for (let i = 0; i < 220; i++) { if (await js(win, expr)) return; await sleep(45); }
  throw Error('Timed out: ' + expr + '\n' + await js(win, 'document.body.innerText.slice(0,500)'));
}
async function test(locale, width, bytes) {
  const zh = locale === 'zh-CN';
  const win = new BrowserWindow({ width, height: width === 390 ? 844 : 920, show: true,
    webPreferences: { partition: `rack-${locale}-${width}-${Date.now()}` } });
  const remote = [];
  win.webContents.session.webRequest.onBeforeRequest((d, cb) => {
    const network = /^(https?|wss?):/.test(d.url); if (network) remote.push(d.method); cb({ cancel: network });
  });
  await win.loadURL('about:blank'); win.webContents.debugger.attach('1.3');
  await win.webContents.debugger.sendCommand('Page.enable');
  await win.webContents.debugger.sendCommand('Page.addScriptToEvaluateOnNewDocument', {
    source: `Object.defineProperty(navigator,'languages',{get:()=>['${locale}']});Object.defineProperty(navigator,'language',{get:()=>'${locale}'});` });
  await win.loadFile(path.join(root, 'dist/index.html'));
  await wait(win, '!!window.__s1');
  const run = code => js(win, code);
  const model = await run(`(async()=>{
    window.bytes=Uint8Array.from(atob('${bytes.toString('base64')}'),c=>c.charCodeAt(0));
    const s=await window.__s1.readSong('routing.song',window.bytes.buffer);
    const first=s.tracks[0].plugins[0];
    const racks=s.unassignedKontakt;
    return {shared:first===s.tracks[1].plugins[0], names:first?.presetNames, preset:first?.preset,
      tracks:s.tracks.length, catalogue:s.plugins.filter(p=>p.name==='Kontakt 8').length,
      unassigned:racks.map(p=>[p.name,p.kontaktSlots?.[0].programs[0].name??null,!!p.presetEmpty]),
      leaked:s.tracks.some(t=>t.plugins.some(p=>racks.includes(p))),
      t:Object.fromEntries(s.tracks.map(t=>[t.name,{route:t.kontaktRoute,empty:t.plugins[0]?.presetEmpty,slots:t.plugins[0]?.kontaktSlots?.length}]))};
  })()`);
  assert.equal(model.shared, true); assert.equal(model.preset, null);
  assert.deepEqual(model.names, ['Concert Piano', 'Concert Piano', 'Viola', 'Pizzicato', 'Room']);
  assert.equal(model.tracks,20); assert.equal(model.catalogue,1); assert.equal(model.leaked,false);
  assert.deepEqual(model.unassigned,[['Kontakt 8','Library Harp',false],['Kontakt 8',null,true]]);
  const t = model.t;
  for (const [id, channel, matches] of [['Piano A', 1, [0, 9]], ['Piano B', 4, [3, 9]], ['Strings', 18, [7, 9]],
    ['No channel', null, []], ['Flute', 3, [6]], ['No match', 4, []], ['Omni', null, [8]],
    ['Conflict', null, []], ['Bad port', null, []], ['Bad channel', null, []], ['Bad index', null, []]]) {
    assert.deepEqual(t[id].route, { source: 'destination', channel, matches, incomplete: false }, id);
  }
  for (const id of ['Name only', 'Missing target', 'Double']) assert.equal(t[id].slots, undefined, id);
  for (const id of ['Unknown','Damaged']) { assert.equal(t[id].route.incomplete,true); assert.deepEqual(t[id].route.matches, []); }
  assert.equal(t.Archive.route.source, 'archive'); assert.equal(t['Return only'].route.source,'rack');
  assert.equal(t.Empty.empty,true); assert.equal(t.Empty.route,undefined);
  await run(`window.dropFixture=()=>{const dt=new DataTransfer();dt.items.add(new File([window.bytes],'routing.song'));
    document.querySelector('.landing,.app').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt}));};
    window.press=(key)=>window.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key}));
    window.channel=id=>[...document.querySelectorAll('.channel')].find(el=>el.querySelector('.channelTop strong').textContent===id);
    window.openRack=id=>window.channel(id).querySelector('.rackBadge button').click();
    window.closeRack=()=>document.querySelector('.rackTitleBar button').click();
    window.setMidi=value=>{const s=document.querySelector('.rackControls select');s.value=value;s.dispatchEvent(new Event('change',{bubbles:true}));};
    window.dropFixture();`);
  const show = async () => {
    await wait(win, "!!document.querySelector('.songInfo')&&!document.querySelector('.busy')");
    await run("press('F3')"); await wait(win,"!!document.querySelector('.channel .rackBadge')");
  };
  const open = async id => { await run(`openRack('${id}')`); await wait(win, "!!document.querySelector('.rackDialog[open]')"); };
  const close = async () => { await run('closeRack()'); await wait(win, "!document.querySelector('.rackDialog')"); };
  const overflow = async () => assert.equal(await run(`[document.documentElement,...document.querySelectorAll('.rackDialog,.rackBody,.rackList,.rackSlot')].every(el=>el.scrollWidth<=el.clientWidth+1)`),true, 'no horizontal overflow');
  await wait(win, "!!document.querySelector('.unassignedRacks .rackBadge')");
  const overview = await run("document.querySelector('.unassignedRacks').innerText");
  assert.match(overview,zh ? /未关联轨道\s*2/ : /Unassigned racks\s*2/i);
  assert.match(overview,/Kontakt 8 · #1/); assert.match(overview,/Kontakt 8 · #2/);
  assert.match(overview,zh ? /未加载音源/ : /No instrument loaded/);
  assert.doesNotMatch(overview,/Presets|vstpreset|Concert Piano/);
  assert.equal(await run("document.querySelectorAll('.unassignedRacks button').length"),1);
  assert.ok(await run("[...document.querySelectorAll('.overviewPlugins,.unassignedRacks')].every(el=>el.scrollWidth<=el.clientWidth+1)"));
  await run("document.querySelector('.unassignedRacks button').click()"); await wait(win,"!!document.querySelector('.rackDialog[open]')");
  const unlinked = await run("document.querySelector('.rackDialog').innerText");
  for (const value of ['Library Harp','PC 24','MIDI Omni',zh ? '未找到指向它的轨道' : 'no linked track']) assert.ok(unlinked.includes(value),value);
  assert.equal(await run("!!document.querySelector('.rackControls select,.rackMatched')"),false);
  await run("press('F3')"); assert.equal(await run("!!document.querySelector('.channel')"),false);
  await overflow(); await close(); await show();
  assert.equal(await run(`channel('Piano A').textContent.includes('Viola')`), false);
  assert.equal(await run(`channel('Empty').textContent.includes('${zh?'未加载音源':'No instrument loaded'}')`),true);
  await open('Piano A');
  assert.equal(await run("document.querySelectorAll('.rackSlot').length"),2);
  await run("press('F3')"); assert.equal(await run("!!document.querySelector('.channel')"),true);
  assert.match(await run("document.querySelector('.rackList').innerText"),/-6\.0 dB/);
  await run("document.querySelector('.rackControls button').click()"); await wait(win,"document.querySelectorAll('.rackSlot').length===4");
  const text = await run("document.querySelector('.rackDialog').innerText");
  for (const value of ['PC 5', 'PC 9', 'MIDI B2', 'MIDI Omni', '+3.5 dB', '−∞ dB', 'L50', 'R25', zh ? '输出索引 2' : 'Output index 2']) assert.ok(text.includes(value), value);
  if (!zh) assert.doesNotMatch(text,/[\u4e00-\u9fff]/);
  assert.equal(await run("document.querySelectorAll('.rackMatched').length"),2); await overflow();
  await sleep(130);fs.mkdirSync(path.join(root, 'logs'), { recursive: true });
  fs.writeFileSync(path.join(root, `logs/kontakt-rack-${locale}-${width}.png`),(await win.capturePage()).toPNG());
  await close(); await open('No channel');
  assert.equal(await run("document.querySelectorAll('.rackMatched').length"),0);
  await run("setMidi('18')"); await wait(win, "document.querySelectorAll('.rackMatched').length===2");
  assert.doesNotMatch(await run("document.querySelector('.rackList').innerText"), /Concert Piano/);
  await close();
  assert.match(await run("channel('No channel').innerText"),zh?/手动筛选/:/Manual filter/);
  assert.doesNotMatch(await run("channel('Piano B').innerText"),/Manual filter|手动筛选/);
  await run("press('F3');document.querySelector('.toolbar .switch button:nth-child(2)').click()");
  await wait(win, "!!document.querySelector('.lane .trackHeader')");
  assert.match(await run("document.getElementById('track-No channel').querySelector('.trackHeader').innerText"),zh?/手动筛选/:/Manual filter/);
  await run("press('F3')"); await wait(win, "!!document.querySelector('.channel .rackBadge')"); await open('No channel');
  assert.equal(await run("document.querySelector('.rackControls select').value"),'18');
  await run("setMidi('')"); await wait(win, "document.querySelectorAll('.rackMatched').length===0"); await close();
  await open('No match'); assert.equal(await run("document.querySelectorAll('.rackMatched').length"),0);
  assert.match(await run("document.querySelector('.rackHint').innerText"),zh?/没有匹配/:/Nothing matches/);await close();
  for (const id of ['Archive','Unknown','Damaged']) { await open(id);assert.equal(await run("!!document.querySelector('.rackControls select')"),false);await close(); }
  await open('Wide');await overflow();
  assert.equal(await run("document.querySelectorAll('.rackProgram').length"),3);
  await run("document.querySelector('.morePrograms').click()");await wait(win, "document.querySelectorAll('.rackProgram').length===128");await overflow();
  win.webContents.sendInputEvent({type:'keyDown',keyCode:'Escape'});win.webContents.sendInputEvent({type:'keyUp',keyCode:'Escape'});
  await wait(win, "!document.querySelector('.rackDialog')");
  await open('Piano B'); await run("setMidi('2')"); await close();
  await run('dropFixture()'); await show();
  assert.doesNotMatch(await run("channel('Piano B').innerText"),/Manual filter|手动筛选/);
  assert.deepEqual(remote, []);
  win.destroy(); console.log(`PASS: ${locale} ${width}, 20 tracks, 2 unassigned, worker, routes, filtering, match/unknown, keyboard, offline, no overflow`);
}
app.whenReady().then(async () => {
  try {
    const fixture = await kontaktSong();
    for (const locale of ['zh-CN', 'en-US']) for (const width of [390, 1280]) await test(locale, width, fixture);
    app.quit();
  } catch (err) { console.error(err.stack || err); app.exit(1); }
});
