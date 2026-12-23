import {height,clamp} from './land.js'
const durations={Dig:2.35,Open:1.9,Fill:1.26,Douse:1.56,Pour:1.56,Repair:1.5,Pry:1.23,Bind:1.13,Feed:1.15}
export function sequence(p,kind,target){
 const length=durations[kind]||1.04
 const {x,z}=target
 p.swing=p.dash=p.stagger=0;p.moving=false
 if(Math.hypot(x-p.x,z-p.z)>.1)p.dir=Math.atan2(x-p.x,z-p.z)
 return {x,z,kind,length,t:0}
}
const sat=t=>clamp(t,0,1)
export function pose(p){
 const {x,z,t,kind}=p.perform
 const dig=kind==='Dig',water=kind==='Douse'||kind==='Pour',fill=kind==='Fill'
 const open=kind==='Open',build=kind==='Pry'||kind==='Repair'
 const cycle=dig||build?Math.min(1.999,t*2.5)%1:t
 const lift=Math.sin(Math.PI*cycle),swing=Math.sin(Math.PI*sat((cycle-.13)/.87))
 const rise=sat((t-.21)*3),tip=sat((t-.24)*3.5)
 const y=height(p.x,p.z),floor=height(x,z)
 let h=water?1+rise*.65:fill?.96-.82*lift:dig?1.32-.65*swing:build?1.25-.65*swing:.42+lift*.9
 const angle=water?tip*2:fill?.35*lift:dig?-.76+swing*1.6:build?-.7+swing*2:0
 const reach=water?.42+.67*tip:fill?.56+.7*lift:dig?.73+swing*.29:.82
 const start={x:p.x+Math.sin(p.dir)*reach,z:p.z+Math.cos(p.dir)*reach}
 if(['Collect','Take','Rescue','Gather'].includes(kind)){
  const f=sat(t*1.8)
  start.x=x+(start.x-x)*f;start.z=z+(start.z-z)*f
  h=.18+f*1.04
 }
 return {x,z,t,kind,dig,water,fill,open,build,cycle,lift,swing,y,floor,h,angle,start}
}
// Ballistic droplets and clods use the same world-space projection in both renderers.
export function particles(ctx,p,project){
 const {x,z,t,water,fill,dig,build,open,start,kind}=pose(p)
 const source={x:p.x+Math.sin(p.dir),z:p.z+Math.cos(p.dir)}
 const count=water?78:36
 for(let i=0;i<count;i++){
  const b=(i*.618034)%1,az=i*2.4
  let u=(t-.28-b*.33)/.34
  if(dig||build)u=(t-(i%2?.56:.16)-b*.09)/.27
  if(open)u=(t-.22-b*.55)/.32
  if(fill)u=(t-.39-b*.18)/.31
  if(u<0||u>=1)continue
  let at={x,z},h=.1+4*u*(1-u)*(.35+b),r=u*(.4+b)
  if(water){
   at.x=source.x+(x-source.x)*u;at.z=source.z+(z-source.z)*u
   h=1.6*(1-u)+4*u*(1-u)*(1+b*.4);r=.09+.59*u*u
  }else if(open){h=.8+2.2*u;r=.28+.52*u}
  else if(fill){at=start;r*=.46}
  else if(!dig&&!build){h=.7+1.4*u;r*=.5}
  at.x+=Math.cos(az)*r;at.z+=Math.sin(az)*r
  const [a,c,ok]=project(at,h)
  if(!ok)continue
  ctx.beginPath();ctx.arc(a,c,(water?4:3)*(1-u*.6)+b,0,Math.PI*2)
  ctx.fillStyle=water||fill?i%3?'#56caff':'#e0faff':dig?i%2?'#985a2b':'#502e17':i%2?'#fff5bc':'#ffb33e'
  ctx.fill()
 }
}
export function drawLite(c,p,s,project,scale){
 const m=p.perform&&pose(p)
 if(s.unearthed||s.step>=20||m?.dig&&m.t>.58){
  const [x,y]=project({x:-112,z:-173})
  const k=m?.open?m.t:s.step>=20?1:0
  c.save();c.translate(x,y);c.scale(scale,scale)
  if(m?.dig)c.scale(1,sat((m.t-.58)*3))
  c.fillStyle='#764321';c.fillRect(-.83,-.69,1.66,.69)
  c.fillStyle='#ffcb65';for(const i of [-.64,.5])c.fillRect(i,-.69,.14,.69)
  c.translate(0,-.69)
  c.save();c.scale(1,1+sat(k*2.5)*1.2);c.fillStyle='#a46027';c.fillRect(-.86,-.31,1.72,.31)
  c.fillStyle='#ffd561';c.fillRect(-.86,-.09,1.72,.09);c.restore()
  if(k>.34){c.translate(0,-1.3*sat((k-.34)*2.5));c.fillStyle='#ffefce';c.fillRect(-.4,-.36,.8,.55);c.fillStyle='#a33112';c.fillRect(-.09,-.14,.18,.18)}
  c.restore()
 }
 if(!m||m.open)return
 const [x,y]=project(m.start,m.h)
 c.save();c.translate(x,y);c.scale(scale,scale)
 c.rotate(m.angle)
 const rect=(color,...args)=>{c.fillStyle=color;c.fillRect(...args)}
 if(m.water||m.fill){
  rect('#79421c',-.4,-.32,.8,.7)
  rect('#cfdfde',-.43,.2,.86,.08)
  rect((m.fill?m.t>.48:m.t<.58)?'#59d7ff':'#412813',-.42,-.35,.84,.17)
 }else if(m.dig||m.kind==='Take'||m.kind==='Rescue'||m.build){
  rect('#985524',-.06,-1,.12,1.85)
  if(m.build||m.kind==='Rescue')rect('#aec6d4',-.4,-1,.8,.34)
  else {rect('#d0dce1',-.24,.56,.48,.52);rect('#854624',-.22,-1,.44,.1)}
 }else if(m.kind==='Collect'){
  rect('#864423',-.07,-.58,.14,1.24);rect('#492814',-.19,-.73,.38,.47)
  rect('#c2c0af',-.2,-.54,.4,.08)
 }else{
  rect('#e8b343',-.65,-.3,1.3,.6)
  for(const i of [-.4,.32])rect('#6c4118',i,-.32,.08,.64)
 }
 c.restore()
}
