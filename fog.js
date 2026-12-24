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

export function paintFog(ctx,s,zoneList,toCanvas,scale=1){
 ensureExplored(s)
 ctx.save()
 ctx.fillStyle='rgba(36, 40, 44, 0.72)'
 for(const key of zoneList){
  const {z:zb,cols,rows}=gridInfo(key)
  const str=s.explored[key]
  for(let r=0;r<rows;r++){
   const wz0=zb.z0+r*CELL,wz1=Math.min(zb.z1,wz0+CELL)
   for(let c=0;c<cols;c++){
    if(str.charCodeAt(r*cols+c)===49)continue
    const wx0=zb.x0+c*CELL,wx1=Math.min(zb.x1,wx0+CELL)
    const [x0,y0]=toCanvas(wx0,wz0),[x1,y1]=toCanvas(wx1,wz1)
    const rx=Math.min(x0,x1),ry=Math.min(y0,y1),rw=Math.abs(x1-x0)+.8,rh=Math.abs(y1-y0)+.8
    ctx.fillRect(rx,ry,rw,rh)
   }
  }
 }
 // Draw gold star markers for discovered Secret Areas in these zones
 const found=s.secrets||[]
 for(const sec of SECRETS){
  if(!zoneList.includes(sec.zone)||!found.includes(sec.id))continue
  const [sx,sy]=toCanvas(sec.x,sec.z)
  ctx.fillStyle='#ffd95c';ctx.strokeStyle='#3d2410';ctx.lineWidth=1.6
  drawStar(ctx,sx,sy,Math.max(6,7.5*Math.min(1.4,scale)))
 }
 ctx.restore()
}
