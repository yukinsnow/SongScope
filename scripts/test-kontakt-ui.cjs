const { runBrowser, newPage, loadApp } = require('./browser.cjs');const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const song=process.env.SONG;if(!song)throw Error('Set SONG to a local comparison project');
runBrowser(async()=>{try{
 for(const locale of ['zh-CN','en-US']){
  const win=await newPage({ width: 390, height: 844, locale });

  await loadApp(win);
  const remote = win.remoteRequests;
  const b64=fs.readFileSync(song).toString('base64');
  const model=await win.evaluate(`(async()=>{window.__kontaktBytes=Uint8Array.from(atob('${b64}'),c=>c.charCodeAt(0));const song=await window.__s1.readSong('comparison.song',window.__kontaktBytes.buffer);return {parts:song.tracks.reduce((n,t)=>n+t.parts.length,0),plugins:song.tracks.flatMap(t=>t.plugins.filter(p=>p.format==='instrument'&&/Kontakt/.test(p.name)).map(p=>({track:t.name,names:p.presetNames,encrypted:p.presetEncrypted,empty:p.presetEmpty,source:p.presetSource,note:p.presetNote})))}})()`);
  assert.equal(model.parts,34);assert.equal(model.plugins.length,6);assert.equal(model.plugins.filter(p=>p.encrypted).length,3);assert.equal(model.plugins.filter(p=>p.empty).length,1);
  assert.deepEqual(model.plugins.flatMap(p=>p.names),['YellowRiver GuZheng2.0','Cello']);
  const label=locale==='zh-CN'?'加密音源无法读取':'Encrypted instrument cannot be read';
  for(const p of model.plugins.filter(p=>p.encrypted))assert.equal(p.note,label);
  await win.evaluate(`(()=>{const dt=new DataTransfer();dt.items.add(new File([window.__kontaktBytes],'comparison.song'));document.querySelector('.landing').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt}));})()`);
  let loaded=false;for(let n=0;n<160;n++){await new Promise(r=>setTimeout(r,50));loaded=await win.evaluate("!!document.querySelector('.toolbar')");if(loaded)break;}assert(loaded,'project renders');
  await win.evaluate("(()=>{const b=[...document.querySelectorAll('.toolbar button')].find(x=>x.textContent.includes('F3'));if(b.getAttribute('aria-expanded')!=='true')b.click();})()");
  await new Promise(r=>setTimeout(r,100));
  const ui=await win.evaluate(`({badges:[...document.querySelectorAll('.presetBadge')].map(e=>e.textContent),page:document.documentElement.scrollWidth,viewport:innerWidth})`);
  assert.equal(ui.badges.filter(t=>t.includes(label)).length,3);assert.equal(ui.badges.filter(t=>t.includes(locale==='zh-CN'?'未加载音源':'No instrument loaded')).length,1);assert(ui.badges.some(t=>t.includes('YellowRiver GuZheng2.0')));assert(ui.badges.some(t=>t.includes('Cello')));assert(!ui.badges.some(t=>t.includes('New (default)')));assert(ui.page<=ui.viewport+1);
  // Local builds must never contact a network while opening project data.
  assert.deepEqual(remote,[]);
  fs.mkdirSync('logs/kontakt-comparison',{recursive:true});fs.writeFileSync(`logs/kontakt-comparison/ui-${locale}.png`,await win.screenshot());
  console.log(JSON.stringify({locale,model,ui,networkRequests:remote.length}));await win.close();
 }

}catch(e){console.error(e.stack||e);process.exitCode = 1}});
