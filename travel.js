import {dist,free,routes,modelList} from './land.js'
export const stops=[
 ['yard','Militia Yard',0,43],['fork','Road Fork',5,18],['shore','Tide Pools',-29,1],
 ['wood','Woodlot',30,8],['porch','Pour Farm',-10,-13],['well','Stone Well',-24,-24],
 ['barn','East Barn',15,-29],['grove','Ash Grove',-28,-43],['shed','Tool Shed',31,-38],
 ['fence','Pasture',10,-5],['track','Cart Tracks',17,19],['north','North Field',-8,-36],['south','South Road',6,50]
].map(([id,name,x,z])=>({id,name,x:x*4,z:z*4+(id==='yard'?-12:0)}))
export function discover(s,p){
 s.visited??=[]
 const found=stops.find(t=>dist(t,p)<=3.3&&!s.visited.includes(t.id))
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
 const painting=new Image()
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
  c.fillStyle='#162d2a';c.fillRect(0,0,w,h)
  if(painting.naturalWidth)c.drawImage(painting,X(-180),Y(-220),360*scale,450*scale)
  c.drawImage(paper,X(-180),Y(-220),360*scale,450*scale)
  function dot(u,v,r,color){c.fillStyle=color;c.beginPath();c.arc(u,v,r,0,7);c.fill()}
  function label(t,u,v,color='#fff2ce',size=13){
   c.font='bold '+size+'px Georgia';c.textAlign='center';c.lineWidth=4;c.lineJoin='round';c.strokeStyle='#233229';c.strokeText(t,u,v);c.fillStyle=color;c.fillText(t,u,v)
  }
  if(zoom<1.55){
   label('MILITIA GROUNDS',X(0),Y(119),'#ffdda0',12)
   label('POUR FARM',X(15),Y(30),'#ffdda0',12)
  }
  if(zoom>=1.55){
   for(const [name,u,v] of [['Watchtower',-33,140],['East camp',23,171],['Mill',-21,-52],['Region crossing',-10,96]]){
    if(zoom>2.8||name==='Region crossing')label(name,X(u),Y(v)+12,'#ffdda0',12)
   }
   for(let [name,u,v] of [['Ashen Pines',-46,-183],['Hogback Road',-37,73],['Harvest fields',0,-34],['West bluffs',-85,68]])label(name,X(u),Y(v),'#fce09c',15)
  }
  for(let t of stops){
   let u=X(t.x),v=Y(t.z),known=destination(s,t.id)
   dot(u,v,10,chosen===t.id?'#ffc649':'#fff1c5')
   dot(u,v,8,known?'#11605a':'#544633')
   label(known?'✓':'?',u,v+4)
   let below=['south','well','fence','track','wood'].includes(t.id)
   if(u>-10&&u<w+10)label(t.name,clamp(u,39,w-39),v+(below?23:-15),'#fff6d5',zoom<1.25?11:14)
  }
  if(goal){
   for(const [color,l] of (s.track?[['#082954',8],['#48baff',5]]:[['#692f12',6],['#ffcb39',3]])){
    c.strokeStyle=color;c.lineWidth=l;c.beginPath();c.arc(X(goal.x),Y(goal.z),14,0,7);c.stroke()
   }
  }
  c.save();c.translate(X(p.x),Y(p.z));c.rotate(-yaw)
  c.beginPath();c.moveTo(0,-14);c.lineTo(8,8);c.lineTo(0,5);c.lineTo(-8,8);c.closePath()
  c.fillStyle='#145fde';c.fill();c.strokeStyle='white';c.lineWidth=2;c.stroke();c.restore()
  if(fogPainter)fogPainter(c,X,Y,scale)
  label('↑ N',w-23,22);label(zoom.toFixed(1)+'×',24,22)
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
  if(d(target)<24){chosen=target.id;onPick(target);draw()}
  tap=null
 }
 draw()
 painting.onload=()=>{if(map.isConnected)draw()}
 painting.src='art/valley.png'
 return {magnify,focus,draw}
}
