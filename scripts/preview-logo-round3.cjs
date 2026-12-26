const { runBrowser, newPage, loadStatic } = require('./browser.cjs');const fs=require('fs'),path=require('path');runBrowser(async()=>{try{
 const w=await newPage({ width: 1200, height: 3500 });
 if(process.env.WEB_URL)await w.goto(process.env.WEB_URL);else await loadStatic(w, path.join(__dirname,'../public/brand/round-3/index.html'));
 const result=await w.evaluate(`(async()=>{const images=[...document.querySelectorAll('.card img')];images.forEach(i=>i.loading='eager');const outcomes=await Promise.allSettled(images.map(i=>i.decode()));document.querySelector('.card').click();const dialogWorks=document.querySelector('dialog').open;document.querySelector('dialog').close();return {cards:images.length,loaded:images.filter(i=>i.naturalWidth>0).length,dialogWorks,failed:images.filter(i=>!i.naturalWidth).map(i=>i.src)};})()`);
 if(result.cards!==10||result.loaded!==10||!result.dialogWorks)throw Error(JSON.stringify(result));
 fs.writeFileSync(path.join(__dirname,'../shots/logo-round3-sheet.png'),await w.screenshot());
 console.log(JSON.stringify(result));
}catch(e){console.error(e.message);process.exitCode = 1;}});
