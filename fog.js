import {zones} from './land.js'

// Mobile 23: fog-of-war exploration grids, one compact bitmask per zone.
export const FOG_CELL=3
export const REVEAL_RADIUS=11
export const fogZones={}
for(const key of ['yard','farm','hogback','brokenhills']){
 const z=zones[key]
 const cols=Math.ceil((z.x1-z.x0)/FOG_CELL),rows=Math.ceil((z.z1-z.z0)/FOG_CELL)
 fogZones[key]={key,x0:z.x0,z0:z.z0,cols,rows,bytes:Math.ceil(cols*rows/8)}
}
const cache=new WeakMap()
function toB64(bytes){let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s)}
function fromB64(str,len){
 const out=new Uint8Array(len)
 try{const s=atob(str);for(let i=0;i<Math.min(len,s.length);i++)out[i]=s.charCodeAt(i)}catch{}
 return out
}
function grids(s){
 let g=cache.get(s)
 const e=s.explored
 if(!g||g.src!==e){
  g={src:e,data:{}}
  for(const key of Object.keys(fogZones)){
   const fz=fogZones[key]
   g.data[key]=typeof e?.[key]==='string'?fromB64(e[key],fz.bytes):new Uint8Array(fz.bytes)
  }
  cache.set(s,g)
 }
 return g
}
// Backward compatible: old saves simply start with nothing explored (migrate()).
export function ensureExplored(s){
 if(!s)return
 if(!s.explored||typeof s.explored!=='object')s.explored={}
 const g=grids(s)
 for(const key of Object.keys(fogZones))if(typeof s.explored[key]!=='string')s.explored[key]=toB64(g.data[key])
 g.src=s.explored
}
const bit=(data,i)=>(data[i>>3]>>(i&7))&1
export function isRevealed(s,key,cx,cz){
 const fz=fogZones[key]
 if(cx<0||cz<0||cx>=fz.cols||cz>=fz.rows)return false
 return !!bit(grids(s).data[key],cz*fz.cols+cx)
}
export function revealAround(s,key,x,z,radius=REVEAL_RADIUS){
 if(!s||!fogZones[key])return 0
 ensureExplored(s)
 const fz=fogZones[key],data=grids(s).data[key]
 const c0=Math.max(0,Math.floor((x-radius-fz.x0)/FOG_CELL)),c1=Math.min(fz.cols-1,Math.floor((x+radius-fz.x0)/FOG_CELL))
 const r0=Math.max(0,Math.floor((z-radius-fz.z0)/FOG_CELL)),r1=Math.min(fz.rows-1,Math.floor((z+radius-fz.z0)/FOG_CELL))
 let changed=0
 for(let cz=r0;cz<=r1;cz++)for(let cx=c0;cx<=c1;cx++){
  const wx=fz.x0+(cx+.5)*FOG_CELL,wz=fz.z0+(cz+.5)*FOG_CELL
  if(Math.hypot(wx-x,wz-z)>radius)continue
  const i=cz*fz.cols+cx
  if(!bit(data,i)){data[i>>3]|=1<<(i&7);changed++}
 }
 if(changed)s.explored[key]=toB64(data)
 return changed
}
export function exploredPercent(s,key){
 if(!s||!fogZones[key])return 0
 ensureExplored(s)
 const fz=fogZones[key],data=grids(s).data[key]
 let n=0
 for(let i=0;i<fz.cols*fz.rows;i++)n+=bit(data,i)
 return Math.round(n/(fz.cols*fz.rows)*100)
}
// Paints unexplored cells as a desaturated grey mist over the map.
// project(x,z) -> [screenX, screenY]; scale = pixels per metre.
export function paintFog(ctx,s,keys,project,scale){
 if(!s)return
 ensureExplored(s)
 ctx.save()
 const size=FOG_CELL*scale+0.6
 for(const key of keys){
  const fz=fogZones[key],data=grids(s).data[key]
  for(let cz=0;cz<fz.rows;cz++)for(let cx=0;cx<fz.cols;cx++){
   if(bit(data,cz*fz.cols+cx))continue
   const [px,py]=project(fz.x0+cx*FOG_CELL,fz.z0+cz*FOG_CELL)
   if(px<-size||py<-size||px>ctx.canvas.width||py>ctx.canvas.height)continue
   // Slightly uneven mist so it reads as fog, not a flat panel.
   const n=((cx*7+cz*13)%5)/5
   ctx.fillStyle='rgba('+(112+n*10|0)+','+(114+n*10|0)+','+(116+n*10|0)+',0.9)'
   ctx.fillRect(px,py,size,size)
  }
 }
 ctx.restore()
}
