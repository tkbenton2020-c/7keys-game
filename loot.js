import {dist,modelList,blocks,obstacle,free} from './land.js'
export const caches=[]
function register(o,wall){
 const cache={x:o.x,z:o.z,id:caches.length,wall:wall||obstacle(o.x,o.z,1.3,1)}
 o.cache=cache;caches.push(cache)
 return cache
}
for(const o of modelList)if(o.name==='barrel_crate_cluster')register(o,blocks.find(b=>b.x===o.x&&b.z===o.z))
for(const [x,z] of [[3,158],[-3,145],[-9,129],[-17,100],[23,74],[30,37],[-3,2],[64,73],[115,33],[105,-61],[-93,-94],[57,-115],[115,-124],[125,-149],[-99,-149],[-106,-171],[-116,8],[44,-19],[36,-105],[-32,-140],[-47,-77]]){
 if(!free(x,z,1))continue
 const o={name:'barrel_crate_cluster',x,z,w:1.85,yaw:x*.37}
 register(o,obstacle(x,z,1.68,1.5));modelList.push(o)
}
// Mobile 37: deterministic breakable caches for Hogback Road & Broken Hills
for(const [x,z,w] of [
 [-5.2,272,1.4],[1.8,275.5,1.1],[-4.6,277.2,.95],[-5.5,313,.9],
 [-1.8,351.8,.9],[-3.4,358.8,1.1],[6.2,403.5,1.0],[7.5,428,1.0],
 [6.8,532,1.1],[-9.2,531,1.2],[-7.8,546,1.3]
]){
 caches.push({x,z,id:caches.length,wall:obstacle(x,z,w,w)})
}
export function findCache(x,z){
 return caches.find(a=>Math.abs(a.x-x)<.25&&Math.abs(a.z-z)<.25)||null
}
const refillMs=10*60*1000
export function refresh(s,p,now=Date.now()){
 for(const a of caches){
  if(a.wall.enabled||s.refills[a.id]>now)continue
  // Delay the solid obstacle if the player is standing in its footprint.
  if(p&&Math.abs(p.x-a.x)<a.wall.w+.55&&Math.abs(p.z-a.z)<a.wall.d+.55)continue
  a.wall.enabled=true
  delete s.refills[a.id]
 }
}
export function restore(s){
 s.broken??=[]
 // Version 7 awarded one coin per unique cache and recorded no timestamps.
 s.cacheCoins??=s.broken.length
 s.smashes??=s.broken.length
 s.refills??={}
 for(const a of caches)a.wall.enabled=false
 refresh(s,s.pos)
}
export function nearby(p){
 return caches.filter(a=>a.wall.enabled&&dist(a,p)<3.05).sort((a,b)=>dist(a,p)-dist(b,p))[0]
}
export function smash(s,p){
 const a=nearby(p)
 if(!a)return
 const d=dist(a,p)
 if(d>1.85&&Math.cos(Math.atan2(a.x-p.x,a.z-p.z)-p.dir)<.1)return
 a.wall.enabled=false
 s.refills[a.id]=Date.now()+refillMs
 if(!s.broken.includes(a.id))s.broken.push(a.id)
 const coins=1+Math.floor(Math.random()*4)
 s.cacheCoins+=coins
 s.smashes++
 let reward='+'+coins+' copper'
 if(s.smashes%4===0){
  s.apples=(s.apples||0)+1
  reward+=' · Apple'
 }else if(Math.random()<.3){
  s.bandages=(s.bandages||0)+1
  reward+=' · Bandage'
 }
 return {x:a.x,z:a.z,reward}
}
