const { runBrowser, newPage } = require('./browser.cjs');const fs=require('fs'),path=require('path');process.env.WEB_URL ||= 'https://songscope.response.run';
runBrowser(async()=>{try{
 const base=process.env.WEB_URL;
 const w=await newPage({ width: 1080, height: 760 });
 await w.goto(base);
 const title=await w.evaluate('document.title');
 if(!title.includes('SongScope'))throw Error('Unexpected title');
 const b64=fs.readFileSync(path.join(__dirname,'../fixtures/smoke.song')).toString('base64');
 const parsed=await w.evaluate(`(async()=>{const b=Uint8Array.from(atob('${b64}'),c=>c.charCodeAt(0));const dt=new DataTransfer();dt.items.add(new File([b],'smoke.song'));document.querySelector('.landing').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt}));for(let i=0;i<80&&!document.querySelector('.app');i++)await new Promise(r=>setTimeout(r,100));return {loaded:!!document.querySelector('.app'),title:document.querySelector('.headerTitle')?.textContent};})()`);
 if(!parsed.loaded)throw Error('Web file parsing failed');
 await w.goto(base+'/icons?verify='+Date.now());
 const icons=await w.evaluate(`(()=>{document.querySelector('[data-choice="E"]').click();return {choices:document.querySelectorAll('.option').length,selected:document.querySelector('.option.selected')?.dataset.choice};})()`);
 if(icons.choices!==3||icons.selected!=='E')throw Error('Icon selection failed');
 fs.writeFileSync(path.join(__dirname,'../shots/cloudflare-icons.png'),await w.screenshot());
 console.log(JSON.stringify({url:base,title,parsed,icons}));
 }catch(e){console.error(e.message);process.exitCode = 1;}});
