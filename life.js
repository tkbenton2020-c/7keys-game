import {move,dist,spots} from './land.js'
import {state,face} from './combat.js'
export const rig={yaw:0,zoom:1}
export const folk=[]
function roam(model,h,x,z,u,v,name){
 folk.push({model,h,x,z,name,dir:0,path:[{x,z},{x:u,z:v}],to:1,wait:0})
}
roam('aaron',1.88,-3,155,-6,152,'Aaron')
roam('mel_villager',1.79,-40,-52,-37,-51,'Mel')
roam('eddie',1.9,-45,-51,-47,-47,'Ed')
roam('leslie',1.74,-34,-53,-33,-45,'Leslie')
roam('cow',1.62,-28,-46,-13,-47)
roam('cow',1.56,72,-113,81,-111)
roam('murphy',2.1,66,-115,80,-116)
// Mobile 35: coop chickens rendered via 1-draw-call InstancedMesh in farm/approach.js
for(let [x,z] of [[0,132],[14,61],[-61,-70],[93,29],[-110,5],[-97,-146],[63,-83]])roam('hawk_meshy',.72,x,z,x+14,z-12)
export function wander(dt,p){
 for(const a of folk){
  a.moving=false
  if(dist(p,a)>55)continue
  if(a.name&&dist(a,p)<2.8){a.dir=face(a,p);continue}
  if((a.wait-=dt)>0)continue
  const b=a.path[a.to],bird=a.model==='hawk_meshy'
  if(dist(a,b)<.22){a.to=1-a.to;a.wait=bird?0:2+Math.random()*5;continue}
  a.moving=true;a.dir=face(a,b)
  const v=dt*(bird?4:a.name?1.02:.83)
  a.x+=Math.sin(a.dir)*v;a.z+=Math.cos(a.dir)*v
 }
 for(let n of [5,14,17,20]){
  const {x,z}=folk[n===5||n===20?1:2]
  spots[n]={x,z}
 }
}
export function packs(s){
 const base=[[-12,128],[24,54],[-20,-26],[-68,-74],[12,-107],[62,-74],[95,53],[-84,12],[-98,-145],[113,-118],[104,-36],[20,192],[31,-148]].map(([x,z],id)=>{
  const wolf=id%3!==2,max=Math.round((wolf?105:120)*[.7,1,1.35,1.75][s.level])
  return {...state(),wolf,id,x,z,home:{x,z},max,hp:s.cleared.includes(id)?0:max,side:1}
 })
 // Timberfang Alpha guarding Pour Farm's Smuggler's Sea-Cove secret area
 const aMax=Math.round(210*[.7,1,1.35,1.75][s.level])
 base.push({...state(),wolf:true,alpha:true,id:13,x:-110,z:-95,home:{x:-110,z:-95},max:aMax,hp:s.cleared.includes(13)?0:aMax,side:1})
 return base
}
export function patrol(pack,p,dt,t){
 for(let a of pack){
  if(a.hp<=0)continue
  let d=dist(p,a)
  if(a.wake&&d>17){Object.assign(a,state(),a.home,{wake:false,hp:a.max})}
  if(d>38||a.wake)continue
  let b={x:a.home.x+2*Math.sin(t*.55),z:a.home.z+3*Math.cos(t*.55)}
  a.dir=face(a,b);a.moving=true
  move(a,Math.sin(a.dir)*dt,Math.cos(a.dir)*dt)
 }
}
