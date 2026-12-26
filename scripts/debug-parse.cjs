if (!process.env.SONG) throw new Error('Set SONG to an authorized local project');
const { runBrowser, newPage, loadApp } = require('./browser.cjs');
const fs = require("fs");
runBrowser(async () => {
  const win = await newPage();
  await loadApp(win);
  const b64 = fs.readFileSync(process.env.SONG).toString("base64");
  try {
    const r = await win.evaluate(`(async()=>{
      const bin=atob("${b64}"); const b=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);
      const s=await window.__s1.readSong("real.song",b.buffer);
      const parts=s.tracks.flatMap(t=>t.parts.map(p=>({t:t.name,cl:p.clipId,path:p.mediaPath,off:p.offset,len:p.length,notes:p.noteCount})));
      return {title:s.songTitle,tempo:s.tempo,warnings:s.warnings.slice(0,6),pool:s.mediaPool.size,parts:parts.slice(0,6),tot:parts.reduce((n,p)=>n+p.notes,0),ntracks:s.tracks.length};
    })()`);
    console.log("RESULT "+JSON.stringify(r));
  } catch(e) { console.error(e); process.exitCode = 1; }

});
