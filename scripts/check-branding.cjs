const { runBrowser, newPage } = require('./browser.cjs');const fs=require('fs'),path=require('path');process.env.WEB_URL ||= 'https://songscope.response.run';
runBrowser(async()=>{try{
 const w=await newPage({ width: 390, height: 844 });
 await w.goto(process.env.WEB_URL);
 const result=await w.evaluate(`(async()=>{const logo=document.querySelector('.heroLogo img');await logo.decode();const manifest=await (await fetch('./manifest.webmanifest')).json();return {title:document.title,logo:logo.getAttribute('src'),width:document.documentElement.scrollWidth,viewport:innerWidth,shortName:manifest.short_name,oldName:document.title.includes('曲镜')||document.body.innerText.includes('曲镜')};})()`);
 if(result.oldName||result.shortName!=='SongScope'||result.width>result.viewport||!result.logo.includes('songscope-logo.png'))throw Error(JSON.stringify(result));
 fs.writeFileSync(path.join(__dirname,'../shots/songscope-selected-mobile.png'),await w.screenshot());
 console.log(JSON.stringify(result));
 }catch(e){console.error(e.message);process.exitCode = 1;}});
