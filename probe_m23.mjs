import http from 'http';
import fs from 'fs';
import path from 'path';
import pw from '/usr/local/lib/pnpm/5/node_modules/playwright-core/index.js';
const { chromium } = pw;
const ROOT = '/workspace/7keys-m23';
const MIME = {'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
const notFound=[];
const server = http.createServer((req,res)=>{const rel=decodeURIComponent((req.url||'/').split('?')[0]).replace(/^\/+/,'')||'index.html';const full=path.join(ROOT,rel);if(!full.startsWith(ROOT)||!fs.existsSync(full)||fs.statSync(full).isDirectory()){notFound.push(rel);res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':MIME[path.extname(full)]||'application/octet-stream'});fs.createReadStream(full).pipe(res)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const BASE='http://127.0.0.1:'+server.address().port;
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx = await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true});
const page = await ctx.newPage();
const errs=[];
const sleep=ms=>page.waitForTimeout(ms);
page.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
page.on('pageerror',e=>errs.push('pageerror '+e.message));
await page.goto(BASE+'/');
await page.waitForFunction(()=>window.__7k,null,{timeout:30000});
await page.evaluate(()=>{localStorage.clear();document.getElementById('newgame').click()});await sleep(150);
await page.evaluate(()=>document.getElementById('begin').click());
await page.waitForFunction(()=>window.__7k.playing&&!document.getElementById('hud').hidden,null,{timeout:40000});await sleep(800);
for(let k=0;k<3;k++){await page.evaluate(()=>{const b=document.querySelector('#card button');if(b&&!document.getElementById('veil').hidden)b.click()});await sleep(200)}
console.log('started');

async function jump(id){
  await page.evaluate(()=>{document.getElementById('pause').click()});
  await sleep(200);
  await page.evaluate(()=>{[...document.querySelectorAll('#card button')].find(b=>b.textContent.trim()==='Scene Jump').click()});
  await sleep(200);
  await page.evaluate(id=>{document.querySelector('[data-jump="'+id+'"]').click()},id);
  await page.waitForFunction(()=>window.__7k.playing&&document.getElementById('passage').hidden&&document.getElementById('veil').hidden,null,{timeout:30000});
  await sleep(800);
}
async function walk(key,dx,dz,ms){
  await page.keyboard.down(key);
  const t0=Date.now(); const trace=[];
  while(Date.now()-t0<ms){await sleep(250);trace.push(await page.evaluate(()=>{const k=__7k;return [k.world?.key,+(k.p?.x??0).toFixed(1),+(k.p?.z??0).toFixed(1),document.getElementById('place').textContent]}))}
  await page.keyboard.up(key);
  return trace;
}
const st=()=>page.evaluate(()=>{const k=__7k;return {key:k.world?.key,x:+k.p.x.toFixed(2),z:+k.p.z.toFixed(2),place:document.getElementById('place').textContent,step:k.s.step,stage:k.s.chapter1?.stage,atFarm:k.s.chapter1?.atFarm,open:k.perimeterState.hogbackOpen,yaw:k.rig.yaw}});



const tp=(x,z)=>page.evaluate(([x,z])=>{Object.assign(__7k.p,{x,z})},[x,z]);
const st2=()=>page.evaluate(()=>{const k=__7k;return [k.world?.key,k.p.x.toFixed(1),k.p.z.toFixed(1),document.getElementById('place').textContent,'open='+k.perimeterState.hogbackOpen,'atFarm='+k.s.chapter1?.atFarm,'veil='+!document.getElementById('veil').hidden].join(' ')});









await page.setViewportSize({width:844,height:390});
await jump('explore-yard');
for (const k of ['KeyS','KeyD','KeyS','KeyA']) { await page.keyboard.down(k); await sleep(k==='KeyD'?1500:4500); await page.keyboard.up(k); }
await sleep(3000);
console.log(await page.evaluate(()=>__7k.exploredPercent(__7k.s,'yard')));
await page.evaluate(()=>document.getElementById('journal').click()); await sleep(800);
await page.screenshot({path:'/workspace/7keys-m23/screenshots/probe_fog_all.png'});
await page.evaluate(()=>[...document.querySelectorAll('#card button')].find(b=>b.textContent.trim()==='Me')?.click()); await sleep(600);
await page.screenshot({path:'/workspace/7keys-m23/screenshots/probe_fog_me.png'});
console.log(errs, notFound);
await browser.close(); server.close();
