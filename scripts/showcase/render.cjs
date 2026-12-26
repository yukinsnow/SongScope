const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {runBrowser,newPage}=require('../browser.cjs');
const root=path.resolve(__dirname,'../..');
const names=['cover','piano','overview','mixer','kontakt','export'];
const here=pathToFileURL(path.join(__dirname,'poster.html'));
const social=path.join(root,'logs/showcase/bilibili');
const gallery=path.join(root,'docs/images');
fs.mkdirSync(social,{recursive:true});fs.mkdirSync(gallery,{recursive:true});
runBrowser(async()=>{
  async function series(width,height,format,lang,numbers) {
    const page=await newPage({width,height,locale:lang==='zh'?'zh-CN':'en-US'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    for(const n of numbers){
      const u=new URL(here);u.search=new URLSearchParams({lang,n,format}).toString();
      await page.goto(u.href);
      const spec=await page.evaluate(()=>window.ready);
      const file=format==='portrait'?`${lang}-${n}-${names[n-1]}.png`:format==='wide'?`cover-${width}x${height}.png`:`0${n}-${names[n-1]}.png`;
      const {caption,header,frame,type}=spec;
      assert.ok(caption[0]>0 && caption[2]<width && caption[3]<height, `caption: ${file}`);
      assert.ok(type[0]>=90 && type[1]>=32, `text too small: ${file}`);
      if (format==='wide') assert.ok(header[2]<frame[0], `title: ${file}`);
      else {
        const gap=n%2===0?header[1]-frame[3]:frame[1]-caption[3];
        assert.ok(gap>=48 && frame[0]>0 && frame[2]<width, `framing: ${file}`);
      }
      console.log(file,JSON.stringify(spec));
      await page.screenshot({path:path.join(format==='portrait'?gallery:social,file)});
      assert.deepEqual(errors,[]);assert.deepEqual(page.remoteRequests,[]);
    }
    await page.close();
  }
  for(const locale of ['zh','en'])await series(1242,1656,'portrait',locale,[1,2,3,4,5,6]);
  await series(1440,1440,'square','zh',[1,2,3,4,5,6]);
  for(const [w,h] of [[1920,1080],[1600,1000],[1600,1200]])await series(w,h,'wide','zh',[1]);
});
