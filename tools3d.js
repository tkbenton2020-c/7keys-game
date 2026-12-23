import * as T from './vendor/three.module.js'
import {height,clamp} from './land.js'
import {pose} from './motion.js'
export function createTools(scene){
 const wood=0x854722,iron=0x93a4ad,gold=0xeab95f,ink=0x352420
 function group(parent=scene){const g=new T.Group();parent.add(g);return g}
 function mesh(g,geo,color,x,y,z){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.66}))
  m.position.set(x,y,z);g.add(m);return m
 }
 const box=(g,c,w,h,d,x,y,z)=>mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z)
 const shovel=group(),bucket=group(),hammer=group(),bundle=group(),chest=group()
 mesh(shovel,new T.CylinderGeometry(.039,.044,1.83,10),wood,0,.13,0)
 box(shovel,iron,.42,.45,.08,0,-.87,0)
 mesh(shovel,new T.ConeGeometry(.29,.24,4),iron,0,-1.18,0).rotation.x=Math.PI
 box(shovel,wood,.33,.085,.09,0,1.05,0)
 mesh(bucket,new T.CylinderGeometry(.35,.26,.57,14),wood,0,0,0)
 for(const y of [-.21,.21])mesh(bucket,new T.CylinderGeometry(.332+y*.15,.332+y*.15,.06,16),iron,0,y,0)
 mesh(bucket,new T.TorusGeometry(.34,.024,6,20,Math.PI),iron,0,.21,0)
 const surface=mesh(bucket,new T.CylinderGeometry(.342,.34,.024,16),0x48caff,0,.296,0)
 box(hammer,wood,.08,1.2,.08,0,.29,0);box(hammer,iron,.23,.27,.53,0,.87,0)
 for(let i=-1;i<=1;i++)box(bundle,0xd19947,1.24,.17,.17,0,i*.18,0)
 for(let x of [-.36,.36])box(bundle,ink,.07,.59,.2,x,0,0)
 const club=group()
 mesh(club,new T.CylinderGeometry(.1,.055,1.22,10),wood,0,0,0)
 mesh(club,new T.IcosahedronGeometry(.22,1),0x5c3621,0,.59,0).scale.y=1.5
 mesh(club,new T.CylinderGeometry(.215,.215,.09,10),iron,0,.59,0)
 const lid=group(chest);lid.position.set(0,.58,-.41)
 box(chest,wood,1.54,.56,.87,0,.3,0);box(chest,ink,1.42,.05,.76,0,.59,0)
 box(lid,wood,1.56,.29,.88,0,.14,.42)
 for(let x of [-.61,.61]){
  box(lid,gold,.105,.31,.91,x,.14,.42)
  box(chest,gold,.105,.58,.9,x,.3,0)
 }
 box(lid,gold,.22,.26,.08,0,.02,.89)
 const paper=box(chest,0xffefc7,.75,.53,.065,0,.38,0)
 box(paper,0xb42623,.15,.15,.09,0,0,0)
 const light=new T.PointLight(0xffbe48,0,4);chest.add(light);light.position.y=1.15
 return (p,s)=>{
  for(const g of [shovel,hammer,bucket,bundle,club])g.visible=false
  const m=p.perform?pose(p):null
  chest.visible=!!(s.unearthed||s.step>=20||m?.dig&&m.t>.58)&&Math.hypot(p.x+112,p.z+173)<35
  chest.position.set(-112,height(-112,-173)-(m?.dig?1-clamp((m.t-.58)*3,0,1):0),-173)
  if(m?.open)chest.rotation.y=Math.atan2(p.x+112,p.z+173)
  const k=m?.open?m.t:s.step>=20?1:0
  lid.rotation.x=-1.9*clamp(k*2.5,0,1)
  paper.visible=k>.34;paper.position.y=.58+clamp((k-.34)*2.5,0,1)*1.24
  light.intensity=m?.open?7*Math.sin(k*Math.PI):0
  if(s.step===16&&s.drop&&!m){
   club.visible=true
   club.position.set(s.drop.x,height(s.drop.x,s.drop.z)+.19,s.drop.z)
   club.rotation.set(0,0,1.49)
  }
  if(!m)return
  const g=m.water||m.fill?bucket:m.dig||m.kind==='Take'?shovel:m.kind==='Collect'?club:m.build||m.kind==='Rescue'?hammer:bundle
  if(m.open)return
  g.visible=true
  g.position.set(m.start.x,m.y+m.h,m.start.z)
  g.rotation.set(m.angle,p.dir,0,'YXZ')
  if(g===club||m.kind==='Rescue')g.rotation.z=1.5-m.lift
  if(m.dig)g.rotation.x=-m.angle
  if(m.build)g.rotation.x=m.angle+.6
  surface.visible=m.fill?m.t>.48:m.t<.58
 }
}
