import {zones} from './land.js'

// Mobile 23/27: Fog-of-war exploration grid + 4 hidden Secret Areas with gold star markers.
const CELL=10
const REVEAL_R=22

export const SECRETS=[
 {id:'watchman',zone:'yard',name:'Old Watchman’s Alcove',x:34,z:162,reward:'Watchman’s Whetstone (+10% melee dmg) & 8 copper'},
 {id:'seacove',zone:'farm',name:'Smuggler’s Sea-Cove',x:-116,z:-98,reward:'Smuggler’s Tide-Steel Shortblade & Sea-Glass Locket'},
 {id:'splitrock',zone:'hogback',name:'Split-Rock Smuggler’s Hollow',x:-22,z:332,reward:'Padded Jerkin, 10 copper & 2 apples'},
 {id:'tollhouse',zone:'brokenhills',name:'Old Tollhouse Ruin Hollow',x:24,z:534,reward:'Old Tollhouse Signet & 18 copper',needsKey:true}
]

function gridInfo(key){
 const z=zones[key]
 const cols=Math.ceil((z.x1-z.x0)/CELL),rows=Math.ceil((z.z1-z.z0)/CELL)
 return {z,cols,rows,total:cols*rows}
}

export function ensureExplored(s){
 s.explored??={}
 s.secrets??=[]
 for(const key of Object.keys(zones)){
  const {total}=gridInfo(key)
  if(typeof s.explored[key]!=='string'||s.explored[key].length!==total){
   s.explored[key]='0'.repeat(total)
  }
 }
 return s.explored
}

export function revealAround(s,key,x,z,radius=REVEAL_R){
 if(!zones[key])return false
 ensureExplored(s)
 const {z:zb,cols,rows}=gridInfo(key)
 const str=s.explored[key]
 const arr=str.split('')
 const c0=Math.max(0,Math.floor((x-radius-zb.x0)/CELL))
 const c1=Math.min(cols-1,Math.floor((x+radius-zb.x0)/CELL))
 const r0=Math.max(0,Math.floor((z-radius-zb.z0)/CELL))
 const r1=Math.min(rows-1,Math.floor((z+radius-zb.z0)/CELL))
 const r2=radius*radius
 let changed=false
 for(let r=r0;r<=r1;r++){
  const cz=zb.z0+(r+.5)*CELL
  for(let c=c0;c<=c1;c++){
   const idx=r*cols+c
   if(arr[idx]==='1')continue
   const cx=zb.x0+(c+.5)*CELL
   if((cx-x)*(cx-x)+(cz-z)*(cz-z)<=r2){arr[idx]='1';changed=true}
  }
 }
 if(changed)s.explored[key]=arr.join('')
 return changed
}

export function exploredPercent(s,key){
 if(!zones[key])return 0
 ensureExplored(s)
 const str=s.explored[key]
 let seen=0
 for(let i=0;i<str.length;i++)if(str.charCodeAt(i)===49)seen++
 return Math.round((seen/str.length)*100)
}

export function secretCount(s){
 return (s?.secrets||[]).length
}

function drawStar(ctx,cx,cy,r){
 ctx.beginPath()
 for(let i=0;i<10;i++){
  const a=-Math.PI/2+i*Math.PI/5,rad=i%2?r*.44:r
  const px=cx+Math.cos(a)*rad,py=cy+Math.sin(a)*rad
  if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)
 }
 ctx.closePath();ctx.fill();ctx.stroke()
}
export {drawStar}

// Is the fog cell containing world (x,z) revealed?
export function isRevealed(s,key,x,z){
 if(!zones[key])return false
 ensureExplored(s)
 const {z:zb,cols,rows}=gridInfo(key)
 const c=Math.max(0,Math.min(cols-1,Math.floor((x-zb.x0)/CELL)))
 const r=Math.max(0,Math.min(rows-1,Math.floor((z-zb.z0)/CELL)))
 return s.explored[key].charCodeAt(r*cols+c)===49
}

// Mobile 28: soft-edged fog of war. Explored cells are painted into an offscreen mask,
// blurred so the shroud feathers like cloud instead of showing hard square tiles, and
// the mask punches the shroud away. No grid lines are ever drawn.
let maskCanvas=null,shroudCanvas=null,softStamp=null,shroudTile=null
function getSoftStamp(){
 if(softStamp)return softStamp
 softStamp=document.createElement('canvas');softStamp.width=64;softStamp.height=64
 const g=softStamp.getContext('2d')
 const rg=g.createRadialGradient(32,32,6,32,32,32)
 rg.addColorStop(0,'rgba(255,255,255,1)')
 rg.addColorStop(0.55,'rgba(255,255,255,0.92)')
 rg.addColorStop(0.82,'rgba(255,255,255,0.35)')
 rg.addColorStop(1,'rgba(255,255,255,0)')
 g.fillStyle=rg;g.fillRect(0,0,64,64)
 return softStamp
}
function getShroudTile(){
 if(shroudTile)return shroudTile
 shroudTile=document.createElement('canvas');shroudTile.width=256;shroudTile.height=256
 const f=shroudTile.getContext('2d')
 f.fillStyle='#1c232b';f.fillRect(0,0,256,256)
 let seed=7
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let i=0;i<28;i++){
  const x=rnd()*256,y=rnd()*256,r=22+rnd()*42
  const g=f.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,i%2?'rgba(58,70,82,.34)':'rgba(14,18,23,.34)')
  g.addColorStop(1,'rgba(28,35,43,0)')
  f.fillStyle=g;f.beginPath();f.arc(x,y,r,0,Math.PI*2);f.fill()
 }
 return shroudTile
}
export function paintFog(ctx,s,zoneList,toCanvas,scale=1){
 ensureExplored(s)
 const cv=ctx.canvas
 const W=cv.width,H=cv.height
 if(!W||!H)return
 if(!maskCanvas)maskCanvas=document.createElement('canvas')
 if(maskCanvas.width!==W||maskCanvas.height!==H){maskCanvas.width=W;maskCanvas.height=H}
 const m=maskCanvas.getContext('2d')
 m.setTransform(1,0,0,1,0,0)
 m.clearRect(0,0,W,H)
 const tf=ctx.getTransform()
 m.setTransform(tf)
 const stamp=getSoftStamp()
 for(const key of zoneList){
  const {z:zb,cols,rows}=gridInfo(key)
  const str=s.explored[key]
  for(let r=0;r<rows;r++){
   const wz0=zb.z0+r*CELL,wz1=Math.min(zb.z1,wz0+CELL)
   for(let c=0;c<cols;c++){
    if(str.charCodeAt(r*cols+c)!==49)continue
    const wx0=zb.x0+c*CELL,wx1=Math.min(zb.x1,wx0+CELL)
    const [x0,y0]=toCanvas(wx0,wz0),[x1,y1]=toCanvas(wx1,wz1)
    const rx=Math.min(x0,x1),ry=Math.min(y0,y1),rw=Math.abs(x1-x0),rh=Math.abs(y1-y0)
    const sw=rw*2.1,sh=rh*2.1
    m.drawImage(stamp,rx+rw/2-sw/2,ry+rh/2-sh/2,sw,sh)
   }
  }
 }
 if(!shroudCanvas)shroudCanvas=document.createElement('canvas')
 if(shroudCanvas.width!==W||shroudCanvas.height!==H){shroudCanvas.width=W;shroudCanvas.height=H}
 const f=shroudCanvas.getContext('2d')
 f.setTransform(1,0,0,1,0,0)
 f.globalCompositeOperation='source-over'
 const pat=f.createPattern(getShroudTile(),'repeat')
 f.fillStyle=pat||'#1c232b'
 f.fillRect(0,0,W,H)
 f.globalCompositeOperation='destination-out'
 f.drawImage(maskCanvas,0,0)
 ctx.save()
 ctx.setTransform(1,0,0,1,0,0)
 ctx.drawImage(shroudCanvas,0,0)
 ctx.restore()

 // Gold star markers for discovered Secret Areas
 const found=s.secrets||[]
 ctx.save()
 for(const sec of SECRETS){
  if(!zoneList.includes(sec.zone)||!found.includes(sec.id))continue
  const [sx,sy]=toCanvas(sec.x,sec.z)
  ctx.fillStyle='#ffd24a';ctx.strokeStyle='#3d2410';ctx.lineWidth=1.6
  ctx.shadowColor='#ffd24a';ctx.shadowBlur=8
  drawStar(ctx,sx,sy,Math.max(7,8.5*Math.min(1.4,scale)))
  ctx.shadowBlur=0
 }
 ctx.restore()
}

// ===== Mobile 28: handcrafted parchment / topographic adventure map =====
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function roundRect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}

// Crisp label: cream text on a dark translucent pill with a gold rim.
export function mapLabel(c,text,x,y,size=12,color='#fff6df'){
 c.save()
 c.font='bold '+size+'px Georgia'
 const w=c.measureText(text).width+10,h=size+7
 c.fillStyle='rgba(18,22,28,.82)'
 roundRect(c,x-w/2,y-h/2,w,h,h/2);c.fill()
 c.strokeStyle='rgba(214,176,104,.75)';c.lineWidth=1;c.stroke()
 c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
 c.fillText(text,x,y+.5)
 c.restore()
 return w
}

function parchment(c,W,H){
 const g=c.createLinearGradient(0,0,W,H)
 g.addColorStop(0,'#e9d3a3');g.addColorStop(.5,'#e2c894');g.addColorStop(1,'#d3b57e')
 c.fillStyle=g;c.fillRect(0,0,W,H)
 const r=rng(99)
 for(let i=0;i<260;i++){
  const x=r()*W,y=r()*H,rad=6+r()*30
  const gg=c.createRadialGradient(x,y,0,x,y,rad)
  gg.addColorStop(0,i%3?'rgba(150,110,60,.07)':'rgba(255,245,215,.10)')
  gg.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=gg;c.beginPath();c.arc(x,y,rad,0,7);c.fill()
 }
}

function treeIcon(c,x,y,s,col){
 c.fillStyle=col;c.beginPath();c.moveTo(x,y-s);c.lineTo(x+s*.62,y+s*.55);c.lineTo(x-s*.62,y+s*.55);c.closePath();c.fill()
 c.fillStyle='#5a3a20';c.fillRect(x-s*.1,y+s*.5,s*.2,s*.35)
}

// Paints the terrain base for one zone (revealed or not; fog is laid on afterwards).
function zoneTerrain(c,key,X,Y,scale){
 const z=zones[key]
 const [x0,y0]=[X(z.x0),Y(z.z0)],[x1,y1]=[X(z.x1),Y(z.z1)]
 const L=Math.min(x0,x1),T=Math.min(y0,y1),Wp=Math.abs(x1-x0),Hp=Math.abs(y1-y0)
 c.save()
 c.beginPath();c.rect(L,T,Wp,Hp);c.clip()
 if(key==='farm'||key==='yard'){
  // meadows
  const g=c.createLinearGradient(L,T,L+Wp,T+Hp)
  g.addColorStop(0,'#8fb35f');g.addColorStop(1,'#6f9a4c')
  c.fillStyle=g;c.fillRect(L,T,Wp,Hp)
  const r=rng(key==='farm'?11:23)
  for(let i=0;i<70;i++){
   const x=L+r()*Wp,y=T+r()*Hp,rad=(6+r()*16)*Math.max(.5,scale*2)
   c.fillStyle=i%2?'rgba(60,110,50,.18)':'rgba(200,215,120,.16)'
   c.beginPath();c.ellipse(x,y,rad,rad*.6,r()*3,0,7);c.fill()
  }
  if(key==='farm'){
   // western ocean + sandy beach
   const coast=(zz)=>-128+3*Math.sin(zz*.045)
   c.beginPath();c.moveTo(X(-260),Y(z.z0-20))
   for(let zz=z.z0-20;zz<=z.z1+20;zz+=4)c.lineTo(X(coast(zz)-7),Y(zz))
   c.lineTo(X(-260),Y(z.z1+20));c.closePath()
   c.fillStyle='#e6cf95';c.fill()
   c.beginPath();c.moveTo(X(-260),Y(z.z0-20))
   for(let zz=z.z0-20;zz<=z.z1+20;zz+=4)c.lineTo(X(coast(zz)-11),Y(zz))
   c.lineTo(X(-260),Y(z.z1+20));c.closePath()
   const sea=c.createLinearGradient(X(-138),0,X(-175),0)
   sea.addColorStop(0,'#2f7f96');sea.addColorStop(1,'#14455e')
   c.fillStyle=sea;c.fill()
   c.strokeStyle='rgba(230,248,250,.55)';c.lineWidth=1.2
   for(let k=0;k<3;k++){
    c.beginPath()
    for(let zz=z.z0-20;zz<=z.z1+20;zz+=4){const xx=X(coast(zz)-13-k*5);if(zz===z.z0-20)c.moveTo(xx,Y(zz));else c.lineTo(xx+Math.sin(zz*.2+k)*1.5,Y(zz))}
    c.stroke()
   }
  }
  // forest clusters
  const rr=rng(key==='farm'?5:8)
  for(let i=0;i<46;i++){
   const wx=z.x0+rr()*(z.x1-z.x0),wz=z.z0+rr()*(z.z1-z.z0)
   if(wx<-124)continue
   if(Math.abs(wx)<40&&Math.abs(wz+(key==='farm'?30:-150))<34)continue
   treeIcon(c,X(wx),Y(wz),Math.max(3.5,4.2*scale*1.6),rr()>.5?'#3f7038':'#4d8140')
  }
 }else{
  // rocky canyon: Hogback Road & Broken Hills
  const base=key==='hogback'?'#bda37a':'#b7845e'
  c.fillStyle=base;c.fillRect(L,T,Wp,Hp)
  const r=rng(key==='hogback'?31:37)
  for(let i=0;i<80;i++){
   const x=L+r()*Wp,y=T+r()*Hp,rad=4+r()*14
   c.fillStyle=i%2?'rgba(90,60,40,.16)':'rgba(240,220,180,.14)'
   c.beginPath();c.ellipse(x,y,rad*1.3,rad*.7,r()*3,0,7);c.fill()
  }
  // cliff ridges along both flanks
  for(const side of [-1,1]){
   const edge=side<0?z.x0:z.x1
   for(let zz=z.z0;zz<z.z1;zz+=7){
    const wx=edge-side*(3+r()*7)
    const x=X(wx),y=Y(zz+r()*3),s=Math.max(4,5*scale*1.4)
    c.fillStyle=key==='hogback'?'#7d6a52':'#7e4a36'
    c.beginPath();c.moveTo(x-s,y+s*.6);c.lineTo(x-s*.2,y-s*.8);c.lineTo(x+s*.5,y-s*.2);c.lineTo(x+s,y+s*.6);c.closePath();c.fill()
    c.fillStyle='rgba(255,240,210,.25)'
    c.beginPath();c.moveTo(x-s*.2,y-s*.8);c.lineTo(x+s*.5,y-s*.2);c.lineTo(x+s*.1,y+s*.1);c.closePath();c.fill()
   }
  }
  if(key==='hogback'){
   // west ravine near the hanging wagon
   c.fillStyle='rgba(70,80,70,.35)'
   c.beginPath();c.ellipse(X(-24),Y(356),Math.abs(X(-14)-X(-24)),Math.abs(Y(374)-Y(356)),0,0,7);c.fill()
  }
 }
 c.restore()
 // zone boundary: inked outline
 c.save();c.strokeStyle='rgba(70,45,22,.75)';c.lineWidth=2;c.strokeRect(L,T,Wp,Hp);c.restore()
}

function roadPath(c,pts,X,Y,scale){
 c.save();c.lineJoin=c.lineCap='round'
 for(const [w,col] of [[9,'rgba(92,62,30,.55)'],[6.5,'#d9b77a'],[3.2,'#ead0a0']]){
  c.strokeStyle=col;c.lineWidth=Math.max(1.5,w*Math.min(1.3,Math.max(.6,scale*1.2)))
  c.beginPath();pts.forEach(([x,z],i)=>{const [u,v]=[X(x),Y(z)];i?c.lineTo(u,v):c.moveTo(u,v)});c.stroke()
 }
 c.restore()
}

const ROADPTS={
 hogback:[[0,242],[0,260],[-2,274],[2,294],[2.4,309.2],[-5,344],[-6.5,356],[9,400],[12,440]],
 brokenhills:[[0,472],[0,490],[-2,506],[0,544],[2,566],[4,592],[4,620]]
}

function landmarkIcon(c,kind,x,y,s){
 c.save();c.translate(x,y)
 c.lineWidth=1.2;c.strokeStyle='#3a2412'
 if(kind==='house'||kind==='barn'){
  c.fillStyle=kind==='barn'?'#8e3b2a':'#f1dfb4';c.fillRect(-s*.7,-s*.2,s*1.4,s*.9);c.strokeRect(-s*.7,-s*.2,s*1.4,s*.9)
  c.fillStyle=kind==='barn'?'#5a2a1c':'#9e4432';c.beginPath();c.moveTo(-s*.9,-s*.2);c.lineTo(0,-s);c.lineTo(s*.9,-s*.2);c.closePath();c.fill();c.stroke()
 }else if(kind==='mill'){
  c.fillStyle='#cfc3a8';c.beginPath();c.moveTo(-s*.45,s*.7);c.lineTo(-s*.25,-s*.4);c.lineTo(s*.25,-s*.4);c.lineTo(s*.45,s*.7);c.closePath();c.fill();c.stroke()
  c.strokeStyle='#4a3520';c.beginPath();c.moveTo(-s*.9,-s*.9);c.lineTo(s*.9,s*.1);c.moveTo(s*.9,-s*.9);c.lineTo(-s*.9,s*.1);c.stroke()
 }else if(kind==='tower'){
  c.fillStyle='#9a8c78';c.fillRect(-s*.45,-s*.6,s*.9,s*1.3);c.strokeRect(-s*.45,-s*.6,s*.9,s*1.3)
  c.fillStyle='#5b4632';c.beginPath();c.moveTo(-s*.6,-s*.6);c.lineTo(0,-s*1.15);c.lineTo(s*.6,-s*.6);c.closePath();c.fill()
 }else if(kind==='camp'){
  c.fillStyle='#a8764a';c.beginPath();c.moveTo(-s*.9,s*.6);c.lineTo(0,-s*.8);c.lineTo(s*.9,s*.6);c.closePath();c.fill();c.stroke()
  c.fillStyle='#4a2c18';c.beginPath();c.moveTo(-s*.3,s*.6);c.lineTo(0,-s*.05);c.lineTo(s*.3,s*.6);c.closePath();c.fill()
 }else if(kind==='well'){
  c.fillStyle='#8d8a80';c.beginPath();c.arc(0,0,s*.55,0,7);c.fill();c.stroke()
  c.fillStyle='#2c4a5a';c.beginPath();c.arc(0,0,s*.3,0,7);c.fill()
 }
 c.restore()
}

const LANDMARKS={
 farm:[{kind:'house',x:-40,z:-59,name:'Pour Farmhouse'},{kind:'barn',x:60,z:-123,name:'East Barn'},{kind:'mill',x:-21,z:-52,name:'Stone Windmill'},{kind:'well',x:-96,z:-98,name:'Stone Well'}],
 yard:[{kind:'tower',x:-33,z:140,name:'Watchtower'},{kind:'camp',x:23,z:171,name:'East Camp'}],
 hogback:[{kind:'camp',x:-6.5,z:356,name:''}],
 brokenhills:[{kind:'camp',x:0,z:544,name:''},{kind:'tower',x:-2,z:506,name:''}]
}

export function playerArrow(c,x,y,yaw,size=11){
 c.save();c.translate(x,y);c.rotate(-yaw)
 c.beginPath();c.arc(0,0,size*1.35,0,7);c.fillStyle='rgba(60,220,255,.22)';c.fill()
 c.beginPath();c.moveTo(0,-size*1.25);c.lineTo(size*.8,size*.8);c.lineTo(0,size*.4);c.lineTo(-size*.8,size*.8);c.closePath()
 c.fillStyle='#33dcff';c.fill();c.strokeStyle='#06222c';c.lineWidth=2;c.stroke()
 c.strokeStyle='#ffffff';c.lineWidth=1;c.stroke()
 c.restore()
}

export function objectiveRing(c,x,y,t=0){
 const pulse=1+.18*Math.sin(t/260)
 c.save()
 c.strokeStyle='rgba(40,22,6,.8)';c.lineWidth=5;c.beginPath();c.arc(x,y,13*pulse,0,7);c.stroke()
 c.strokeStyle='#ffd23f';c.lineWidth=3;c.beginPath();c.arc(x,y,13*pulse,0,7);c.stroke()
 c.restore()
}

export function gateDot(c,x,y){
 c.save()
 c.fillStyle='#06281a';c.beginPath();c.arc(x,y,6.5,0,7);c.fill()
 c.fillStyle='#2fe08a';c.beginPath();c.arc(x,y,4.5,0,7);c.fill()
 c.strokeStyle='#eafff4';c.lineWidth=1.2;c.stroke()
 c.restore()
}

export function mapCompass(c,x,y){
 c.save();c.translate(x,y)
 c.fillStyle='rgba(18,22,28,.75)';c.beginPath();c.arc(0,0,14,0,7);c.fill()
 c.strokeStyle='#d6b068';c.lineWidth=1;c.stroke()
 c.fillStyle='#f6d58e';c.beginPath();c.moveTo(0,-10);c.lineTo(4,3);c.lineTo(-4,3);c.closePath();c.fill()
 c.fillStyle='#fff6df';c.font='bold 8px Georgia';c.textAlign='center';c.fillText('N',0,12)
 c.restore()
}

// Draw parchment + terrain + roads for a list of zones. Returns nothing.
export function paintTerrainBase(c,W,H,zoneKeys,X,Y,scale,s){
 parchment(c,W,H)
 for(const key of zoneKeys)zoneTerrain(c,key,X,Y,scale)
 if(zoneKeys.includes('farm')||zoneKeys.includes('yard')){
  for(const r of ROUTES)roadPath(c,r,X,Y,scale)
 }
 for(const key of zoneKeys)if(ROADPTS[key])roadPath(c,ROADPTS[key],X,Y,scale)
 for(const key of zoneKeys)for(const lm of LANDMARKS[key]||[]){
  if(s&&!isRevealed(s,key,lm.x,lm.z))continue
  landmarkIcon(c,lm.kind,X(lm.x),Y(lm.z),Math.max(6,7*Math.min(1.5,scale*1.5)))
 }
}
let revealedFn=null
export function setRevealedLookup(fn){revealedFn=fn}
function isRevealedSafe(c,key,lm){return revealedFn?revealedFn(key,lm.x,lm.z):true}
import {routes as ROUTES} from './land.js'
