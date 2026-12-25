// North is negative Z. All distances are metres.
export const sites=[
 [0,39],[0,39],[0,39],[0,39],[5,18],[-10,-13],[-24,-24],[15,-29],[22,-24],[27,-16],
 [30,8],[10,-5],[-24,-24],[15,-29],[-14,-10],[-22,-39],[0,0],[-14,-10],[31,-38],[-28,-43],[-10,-13],[5.25,52.75]].map(([x,z])=>[x*4,z*4])
export const routes=[
 [[0,50],[0,40],[0,36],[-3,32],[-5,26],[5,18],[7,9],[0,0],[-10,-13],[-24,-24],[-24,-38],[-28,-43]],
 [[5,18],[17,19],[30,8],[25,-2],[10,-5],[-10,-13]],
 [[0,0],[-14,6],[-29,1],[-31,-14],[-24,-24]],
 [[10,-5],[16,-16],[15,-29],[8,-37],[-8,-36],[-24,-38]],
 [[-24,-24],[-6,-22],[4,-26],[15,-29],[22,-24],[27,-16],[25,-2]],
 [[15,-29],[29,-30],[31,-38]],[[0,40],[6,50]]].map(route=>route.map(([x,z])=>[x*4,z*4]))
export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const homes=[{x:-40,z:-59,w:9,d:6.8,rotY:0},{x:60,z:-123,w:10,d:8,rotY:0},{x:124,z:-159,w:10,d:8,rotY:0}]
export function height(x,z){
 if(z>=460){
  // Broken Hills: rugged red-brown valley floor rising into boulder ridges on both flanks
  const floor=.42*Math.sin((z-472)*.055)+.32*Math.sin(x*.13+z*.03)
  const rim=Math.max(0,Math.abs(x)-18)*.13
  const h=floor+rim
  // Level plateau for Charli's Sawmill Gatehouse (-12.6, 594) so stone plinth, steps & plank floor sit 100% flush
  const gr=Math.max(Math.abs(x-(-12.6)),Math.abs(z-594))
  if(gr<13)return h*clamp((gr-8.5)/4.5,0,1)+0.22*(1-clamp((gr-8.5)/4.5,0,1))
  return h
 }
 if(z>=240){
  // Expanded Hogback Road winding pass with a real west ravine rim near the hanging wagon (z:340..374)
  const base=.45*Math.sin((z-240)*.052)+.36*Math.sin(x*.14+z*.032)+Math.max(0,Math.abs(x)-17)*.11
  const ravZ=Math.max(0,1-Math.abs(z-356)/22)
  const ravDrop=x<-11.5?Math.min(5.2,(-11.5-x)*.48)*ravZ:0
  return base-ravDrop
 }
 let h=2.3*Math.sin(x*.038)*Math.cos(z*.037)+.49*Math.cos(z*.08+x*.04)
 // Blend into a fixed beach profile before the sea plane begins.
 const beach=clamp((-x-118)/14,0,1)
 h=h*(1-beach)+beach*(-1.62+(x+142)*.16)
 for(const o of homes){const r=Math.max(Math.abs(x-o.x),Math.abs(z-o.z))
 if(r<14)return h*clamp((r-8)/6,0,1)}
 return h
}
export const spots=sites.map(([x,z])=>({x,z}))
export const blocks=[]
export function obstacle(x,z,w,d=w){const b={x,z,w:w/2,d:d/2,enabled:true};blocks.push(b);return b}
// Mobile 23: enclosed zone perimeters with single marked road gates.
// Each zone is a rectangle; every edge is solid EXCEPT inside its gate opening(s).
export const zones={
 farm:{key:'farm',name:'Pour Farm',x0:-138,x1:154,z0:-198,z1:96,gates:[
  {id:'farmSouth',edge:'z1',x:-10,half:4.4,to:'yard',label:'Militia Grounds',style:'fence'}]},
 yard:{key:'yard',name:'Militia Grounds',x0:-138,x1:154,z0:96,z1:215,gates:[
  {id:'yardNorth',edge:'z0',x:-10,half:4.4,to:'farm',label:'Pour Farm',style:'fence'},
  {id:'yardSouth',edge:'z1',x:21,half:4.2,to:'hogback',label:'Hogback Road',style:'stone'}]},
 hogback:{key:'hogback',name:'Hogback Road',x0:-34,x1:34,z0:242,z1:440,gates:[
  {id:'roadNorth',edge:'z0',x:0,half:4.4,to:'yard',label:'Militia Grounds',style:'stone'},
  {id:'roadSouth',edge:'z1',x:12,half:4.4,to:'brokenhills',label:'Broken Hills',style:'stone'}]},
 brokenhills:{key:'brokenhills',name:'Broken Hills',x0:-38,x1:38,z0:472,z1:620,gates:[
  {id:'bhNorth',edge:'z0',x:0,half:4.4,to:'hogback',label:'Hogback Road',style:'stone'},
  {id:'bhSouth',edge:'z1',x:4,half:4.4,to:null,label:'Sawmill Creek',style:'stone'}]}
}
export const zoneOf=z=>z>=460?'brokenhills':z>=240?'hogback':z>=96?'yard':'farm'
// Gate locks: Hogback opens once Mel's coop & fox beat is done; Broken Hills opens once the Hogback warrior is freed.
export const perimeterState={hogbackOpen:false,brokenHillsOpen:false}
const GATE_DEPTH=1.7
function inGateSpan(g,x,r){return Math.abs(x-g.x)<g.half-r*.35}
export function gateAt(zoneKey,x,z){
 const zn=zones[zoneKey]
 for(const g of zn.gates){
  if(!inGateSpan(g,x,.46))continue
  if(Math.abs(z-zn[g.edge])<GATE_DEPTH+1.2)return g
 }
 return null
}
function gateOpen(zn,g,x,r){
 if(!g.to||!inGateSpan(g,x,r))return false
 if((zn.key==='yard'&&g.to==='hogback')||(zn.key==='hogback'&&g.to==='yard'))return perimeterState.hogbackOpen
 if((zn.key==='hogback'&&g.to==='brokenhills')||(zn.key==='brokenhills'&&g.to==='hogback'))return perimeterState.brokenHillsOpen
 return true
}
function insideZone(zn,x,z,r){
 if(x<zn.x0+r||x>zn.x1-r)return false
 if(z<zn.z0+r){
  const g=zn.gates.find(g=>g.edge==='z0')
  if(!(g&&gateOpen(zn,g,x,r)&&z>=zn.z0-GATE_DEPTH))return false
 }
 if(z>zn.z1-r){
  const g=zn.gates.find(g=>g.edge==='z1')
  if(!(g&&gateOpen(zn,g,x,r)&&z<=zn.z1+GATE_DEPTH))return false
 }
 return true
}
export function free(x,z,r=.46){
 const zn=zones[zoneOf(z)]
 let ok=insideZone(zn,x,z,r)
 // Shared farm/yard line at z=96: a point just past the line is inside the gate corridor of the zone being left.
 if(!ok&&(zn.key==='farm'||zn.key==='yard')&&Math.abs(z-96)<GATE_DEPTH){
  const other=zones[zn.key==='farm'?'yard':'farm']
  ok=insideZone(other,x,z,r)&&Math.abs(x-(-10))<4.4-r*.35
 }
 if(!ok)return false
 for(const b of blocks)if(b.enabled&&Math.abs(x-b.x)<r+b.w&&Math.abs(z-b.z)<r+b.d)return false
 return true
}
export function move(p,dx,dz,r=.46){
 const n=Math.ceil(Math.hypot(dx,dz)/.22)||1
 for(let i=0;i<n;i++){
 if(free(p.x+dx/n,p.z,r))p.x+=dx/n
 if(free(p.x,p.z+dz/n,r))p.z+=dz/n
 }
}
export function road(x,z){
 let best=Infinity
 for(const route of routes)for(let i=1;i<route.length;i++){
 const [a,b]=route[i-1],[c,d]=route[i],u=c-a,v=d-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v),0,1)
 best=Math.min(best,(x-a-u*t)**2+(z-b-v*t)**2)
 }
 return Math.sqrt(best)
}
export function region(x,z){
 x/=4;z/=4
 if(x<-28)return 'Whispering shore'
 if(z>31)return 'Militia yard'
 if(z>0)return x>20?'East woodlot':'Hogback Road'
 if(z<-33)return x>16?'Old tool shed':x<-12?'Ash grove':'North pasture'
 return x<-18?'Stone well':x>10?'East barn':'Pour Farm'
}
export const modelList=[]
function add(name,x,z,w,yaw=0,d=0,tag=''){
 modelList.push({name,x,z,w,yaw,tag})
 if(d)obstacle(x,z,w*.84,d)
}
add('stone_wishing_well',-96,-98,3.1,0,2)
add('supply_cart',108,-66,3.5,.5,1.8)
add('tree_stump_logs',120,30,3,0,1.8)
add('barrel_crate_cluster',-6,156,2,0,1.4)
add('supply_cart',7,155,4,-.6,2)
add('q_hay',88,-97,2.1,0,1,'hay')
add('q_hay',89,-98,1.8)
add('storage_chest',-112,-173,1.4,0,0,'box')
for(let [x,z] of [[5,18],[0,0],[6,50],[-29,1],[25,-2],[-24,-38],[10,-5]])add('wooden_signpost',x*4+1.4,z*4,2)
for(let [x,z] of [[-4,151],[4,151],[18,73],[-44,-54],[56,-117],[120,-153],[-94,-96],[-39,-49],[2,2]])add('lantern_post',x,z,3)
for(let i=-3;i<=3;i++){
 if(i)add('timber_fence',3*i,149,3,0,.4)
 if(i)add('timber_fence',40+3*i,-21,3,0,.4)
 for(let x of [-10,10]){add('timber_fence',x,159+i*3,3,Math.PI/2);obstacle(x,159+i*3,.4,3)}
}
add('timber_fence',40,-21,3,0,0,'rail')
for(let i=0;i<8;i++){
 add('timber_fence',-31+i*3,-50,3,0,.36)
 add('timber_fence',70+i*3,-106,3,0,.36)
}
for(const [x,z] of [[-17,110],[-90,-102],[112,30],[54,-126],[74,-108],[-52,-55],[-128,1],[12,80],[100,-8]]){
 add('supply_cart',x,z,3.4,.7,1.8);add('barrel_crate_cluster',x-2,z-1,1.75,1,1)
}
let seed=43
export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export const crops=[]
for(let i=0;i<2200;i++){
 let x=rand()*315-146,z=rand()*420-202
 if(road(x,z)<4||Math.hypot(x,z-159)<14||!free(x,z,2)||spots.some(o=>Math.hypot(o.x-x,o.z-z)<10)||homes.some(o=>Math.hypot(o.x-x,o.z-z)<13))continue
 if(x>-35&&x<38&&z>-50&&z< -23||x>65&&x<96&&z>-119&&z<-100)continue
 const tree=rand()>.16
 add(tree?(rand()<.55?'q_pine_1':rand()<.48?'q_oak_3':'q_autumn_1'):'mossy_boulder',x,z,tree?6+rand()*6:1.4+rand()*2,rand()*6)
 obstacle(x,z,tree?.75:1.6)
}
for(let i=0;i<250;i++){
 let x=rand()*325-145,z=rand()*440-210
 if(x>156||z< -200||z>216)add('q_pine_1',x,z,7+rand()*7,rand()*6)
}
add('q_hay',-21,-40,2)
add('q_hay',76,-111,2)
add('barrel_crate_cluster',-120,5,1.6)
add('supply_cart',70,80,3.3)
add('q_hay',-35,-148,1.8)

// Solid props are registered once, independently of streamed graphics.
obstacle(-21,-52,4.4,4.4) // Pour Farm stone windmill base
export const barrels=[[21,171],[22,171],[23,171],[24,171],[-36,-54],[-37,-54],[65,-118],[66,-118],[-91,-97]]
for(const [x,z] of barrels)obstacle(x,z,1.02)
for(const o of modelList){
 if(o.name==='lantern_post'||o.name==='wooden_signpost')obstacle(o.x,o.z,.34)
 if(o.name==='barrel_crate_cluster'){
  const b=blocks.find(b=>b.x===o.x&&b.z===o.z)
  if(b){b.w=Math.max(b.w,o.w*.45);b.d=Math.max(b.d,o.w*.39)}
 }
}
export function safePosition(pos){
 if(!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.z))return
 const zn=zones[zoneOf(pos.z)]
 const x=clamp(pos.x,zn.x0+1,zn.x1-1),z=clamp(pos.z,zn.z0+.8,zn.z1-.8)
 if(free(x,z))return {x,z}
 for(let r=.25;r<=10;r+=.25)for(let j=0;j<32;j++){
  const u=x+r*Math.sin(j*Math.PI/16),v=z+r*Math.cos(j*Math.PI/16)
  if(free(u,v))return {x:u,z:v}
 }
}
