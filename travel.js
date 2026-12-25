import {paintTerrainBase,mapLabel,playerArrow,objectiveRing,isRevealed} from './fog.js'
import {dist,free,routes,modelList} from './land.js'
export const stops=[
 ['yard','Militia Yard',0,43],['fork','Road Fork',5,18],['shore','Tide Pools',-29,1],
 ['wood','Woodlot',30,8],['porch','Pour Farm',-9.2,-12.2],['well','Stone Well',-24,-24],
 ['barn','East Barn',15,-29],['grove','Ash Grove',-28,-43],['shed','Tool Shed',31,-38],
 ['fence','Pasture',10,-5],['track','Cart Tracks',17,19],['north','North Field',-8,-36],['south','South Road',6,50]
].map(([id,name,x,z])=>({id,name,x:x*4,z:z*4+(id==='yard'?-12:0)}))
export function syncVisited(s,p){
 s.visited??=[]
 const add=id=>{if(!s.visited.includes(id))s.visited.push(id)}
 if(s.visited.includes('yard')||(p&&p.z>=96))add('yard')
 if(s.visited.includes('farm')||(p&&p.z<96))add('porch')
 for(const t of stops){
  if(s.visited.includes(t.id))continue
  const zKey=t.z>=96?'yard':'farm'
  if(isRevealed(s,zKey,t.x,t.z)||(p&&dist(t,p)<=18))add(t.id)
 }
}
export function discover(s,p){
 s.visited??=[]
 const found=stops.find(t=>dist(t,p)<=18&&!s.visited.includes(t.id))
 if(found)s.visited.push(found.id)
 return found
}
export function destination(s,id){
 const t=stops.find(t=>t.id===id)
 return t&&s.visited?.includes(t.id)&&free(t.x,t.z)?t:null
}
// North-up atlas. Terrain is painted once per opening, labels stay readable at every scale.
export function atlas(map,s,p,goal,yaw,onPick,fogPainter){
 const paper=document.createElement('canvas')
 paper.width=1440;paper.height=1800
 const g=paper.getContext('2d')
 g.scale(4,4);g.translate(180,220)
 function path(pts,col,w,fill){
  g.beginPath();for(let [x,y] of pts)g.lineTo(x,y)
  if(fill){g.fillStyle=fill;g.fill()}
  g.strokeStyle=col;g.lineWidth=w;g.stroke()
 }
 g.lineJoin=g.lineCap='round'
 for(let [w,c] of [[4.1,'#44271299'],[2.65,'#ffedbcdb'],[.7,'#c4824caa']])for(let r of routes)path(r,c,w)
 for(let [x,z] of [[-40,-59],[60,-123],[124,-159]]){
  g.fillStyle='#fff1c4';g.fillRect(x-5,z-4,10,8)
  path([[x-6,z],[x,z-6],[x+6,z],[x-6,z]],'#553523',1,'#a34831')
 }
 for(const b of modelList)if(b.name==='timber_fence')path([[b.x-1.5*Math.cos(b.yaw),b.z-1.5*Math.sin(b.yaw)],[b.x+1.5*Math.cos(b.yaw),b.z+1.5*Math.sin(b.yaw)]],'#644e32',1)
 for(let u=-139;u<156;u+=8)path([[u,96],[u+4,96]],'#693d26',1.3)
 for(const [u,v] of [[-33,140],[23,171],[-21,-52]]){
  g.fillStyle='#63442e';g.fillRect(u-4,v-4,8,8)
  path([[u-5,v-3],[u,v-9],[u+5,v-3]],'#fbe2a7',1,'#344e50')
 }
 const c=map.getContext('2d'),fingers=new Map()
 let zoom=1,x=0,z=5,scale,w,h,chosen='',tap
 const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
 const dot=(u,v,r,col)=>{c.beginPath();c.arc(u,v,r,0,Math.PI*2);c.fillStyle=col;c.fill()}
 const X=u=>w/2+(u-x)*scale,Y=v=>h/2+(v-z)*scale
 function draw(){
  const rect=map.getBoundingClientRect()
  w=rect.width;h=rect.height
  const ratio=Math.min(3,Math.max(2,devicePixelRatio))
  map.width=w*ratio;map.height=h*ratio;c.scale(ratio,ratio)
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
  scale=Math.min(w/340,h/450)*zoom
  const rx=Math.max(0,180-w/2/scale),rz=Math.max(0,225-h/2/scale)
  x=clamp(x,-rx,rx);z=clamp(z,5-rz,5+rz)
  paintTerrainBase(c,w,h,['farm','yard'],X,Y,scale,s)
  if(fogPainter)fogPainter(c,X,Y,scale)
  if(goal)objectiveRing(c,X(goal.x),Y(goal.z),performance.now())
  playerArrow(c,X(p.x),Y(p.z),yaw,10)
  // Mobile 28: labels only for revealed places, cream-on-dark pills (never black text on grey)
  const zoneAt=v=>v>=96?'yard':'farm'
  if(zoom<1.55){
   if(isRevealed(s,'yard',0,119))mapLabel(c,'MILITIA GROUNDS',X(0),Y(119),12,'#ffdda0')
   if(isRevealed(s,'farm',15,30))mapLabel(c,'POUR FARM',X(15),Y(30),12,'#ffdda0')
  }
  if(zoom>=1.55){
   for(const [name,u,v] of [['Watchtower',-33,140],['East camp',23,171],['Mill',-21,-52],['Region crossing',-10,96]]){
    if((zoom>2.8||name==='Region crossing')&&isRevealed(s,zoneAt(v),u,v))mapLabel(c,name,X(u),Y(v)+12,12,'#ffdda0')
   }
   for(let [name,u,v] of [['Ashen Pines',-46,-183],['Hogback Road',-37,73],['Harvest fields',0,-34],['West bluffs',-85,68]])if(isRevealed(s,zoneAt(v),u,v))mapLabel(c,name,X(u),Y(v),13,'#fce09c')
  }
  for(let t of stops){
   if(!isRevealed(s,zoneAt(t.z),t.x,t.z))continue
   let u=X(t.x),v=Y(t.z),known=destination(s,t.id)
   dot(u,v,7,chosen===t.id?'#ffc649':'#3a2412')
   dot(u,v,5,known?'#2fe0c0':'#d9b77a')
   let below=['south','well','fence','track','wood'].includes(t.id)
   if(u>-10&&u<w+10&&v>-10&&v<h+10)mapLabel(c,t.name,clamp(u,44,w-44),v+(below?20:-16),zoom<1.25?11:13,'#fff6df')
  }
  mapLabel(c,'↑ N',w-24,22,12)
  mapLabel(c,zoom.toFixed(1)+'×',26,22,12)

 }
 function magnify(f,u=w/2,v=h/2){
  let next=clamp(zoom*f,1,5),k=(1-zoom/next)/scale
  x+=(u-w/2)*k;z+=(v-h/2)*k;zoom=next;draw()
 }
 function focus(t){zoom=t?2.35:1;x=t?.x??0;z=t?.z??5;draw()}
 const point=e=>{let r=map.getBoundingClientRect();return {u:e.clientX-r.left,v:e.clientY-r.top}}
 const gap=(a,b)=>Math.max(1,Math.hypot(a.u-b.u,a.v-b.v))
 map.onpointerdown=e=>{
  map.setPointerCapture(e.pointerId);const a=point(e);fingers.set(e.pointerId,a);tap=fingers.size===1?a:null
 }
 map.onpointermove=e=>{
  const a=fingers.get(e.pointerId)
  if(!a)return
  const b=point(e),other=[...fingers.values()].find(t=>t!==a)
  if(tap&&gap(tap,b)>6)tap=null
  if(other)magnify(gap(b,other)/gap(a,other),(other.u+b.u)/2,(other.v+b.v)/2)
  else{x-=(b.u-a.u)/scale;z-=(b.v-a.v)/scale;draw()}
  fingers.set(e.pointerId,b)
 }
 map.onpointercancel=map.onlostpointercapture=e=>{fingers.delete(e.pointerId);tap=null}
 map.onpointerup=e=>{
  fingers.delete(e.pointerId)
  if(!tap)return
  const d=t=>Math.hypot(X(t.x)-tap.u,Y(t.z)-tap.v)
  let target=stops.slice().sort((a,b)=>d(a)-d(b))[0]
  if(d(target)<34){chosen=target.id;onPick(target);draw()}
  tap=null
 }
 draw()
 return {magnify,focus,draw}
}
