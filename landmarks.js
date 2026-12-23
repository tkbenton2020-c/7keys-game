import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/addons/BufferGeometryUtils.js'
import {height} from './land.js'
import {getDetailMaterials,makeTexBuilder} from './farm/building_detail.js?v=20261221b'
export function landmarks(scene,yard){
 const wood=0x714023,brass=0xedbc67,linen=0xffdfac,blue=0x23617a,tile=0x9f4127
 let rotor
 function build(x,z,make){
  const group=new T.Group(),pieces=[]
  group.position.set(x,height(x,z),z)
  function beam(w,h,d,a,b,c,color,angle=0,tilt=0){
   const g=new T.BoxGeometry(w,h,d)
   g.rotateX(tilt);g.rotateZ(angle);g.translate(a,b,c)
   const col=new T.Color(color),colors=[]
   for(let i=0;i<24;i++)colors.push(col.r,col.g,col.b)
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   pieces.push(g)
  }
  make(beam,group)
  group.add(new T.Mesh(mergeGeometries(pieces),new T.MeshLambertMaterial({vertexColors:true})))
  group.userData.localSite=true;scene.add(group)
 }
 for(const [x,z] of (yard?[[0,149],[-5,104]]:[[-3,89],[-40,-47]])){
  build(x,z,b=>{
   for(let side of [-1,1]){
    b(.27,4.7,.3,side*2.6,2,0,wood)
    b(.45,.18,.45,side*2.6,4.35,0,brass)
    b(.9,1.62,.1,side*2.05,3.13,0,yard?blue:tile)
    b(.38,.38,.14,side*2.05,3.14,0,brass,.785)
   }
   b(6.4,.25,.35,0,4,0,wood)
  })
 }
 if(yard){
  build(-6,150,b=>{
   for(let i of [-1,1])b(.16,1.6,.2,i*1.4,.8,0,wood)
   for(let i of [.45,1.25])b(3.3,.18,.32,0,i,0,wood)
  })
  build(-33,140,b=>{
   for(let a of [-1,1])for(let c of [-1,1]){
    b(.35,9,.35,a*1.65,4,c*1.65,wood)
    b(.22,5,.24,0,3,c*1.65,wood,a*.76)
   }
   b(4.8,.4,4.8,0,5,0,wood)
   for(let i of [-1,1]){
    b(3.5,.23,5.1,i*1.39,8.84,0,blue,-i*.53)
    b(4.5,.24,.26,0,6.2,i*2,brass)
   }
   b(.14,3,.14,0,10,0,wood);b(2,1,.1,1,11,0,tile)
  })
  for(let x of [19,26])build(x,171,b=>{
   for(let i of [-1,1]){
    b(3.45,.15,4.2,i*.96,1.35,0,linen,-i*.98)
    b(3.48,.18,.38,i*.96,1.35,1.74,blue,-i*.98)
   }
   b(.18,3,.18,0,1.48,2,wood)
  })
 }else{
  build(-21,-52,(b,g)=>{
   const M=getDetailMaterials(),TEX=makeTexBuilder()
   // A tapered stone mill, framed windows and a weathered timber cap.
   TEX.cyl(M.stone,1.7,1.70,2.30,6.8,12,0,3.4,0)
   TEX.cyl(M.stone,1.3,2.32,2.5,.46,12,0,.23,0)
   for(const y of [1.0,4.35,6.72])TEX.cyl(M.timber,1.6,1.75+(6.8-y)*.087,1.78+(6.8-y)*.087,.18,12,0,y,0)
   TEX.cyl(M.shingle,1.35,.25,2.15,2.55,12,0,8.0,0)
   TEX.cyl(M.timber,.8,.18,.24,.42,8,0,9.35,0)
   TEX.box(M.barn,.7,1.11,2.05,.13,0,1.28,2.20)
   for(const x of [-.66,.66])TEX.box(M.timber,.7,.17,2.32,.22,x,1.31,2.20)
   TEX.box(M.timber,.65,1.45,.2,.24,0,2.47,2.20)
   for(const side of [-1,1]){
    TEX.box(M.glass,.55,.12,1.1,.66,side*1.95,3.35,0)
    for(const z of [-.42,.42])TEX.box(M.timber,.7,.2,1.32,.14,side*1.94,3.35,z)
    TEX.box(M.timber,.7,.25,.15,.95,side*1.96,2.74,0)
   }
   TEX.box(M.glass,.55,.68,.9,.11,0,4.75,1.88)
   TEX.box(M.timber,.7,.12,1.14,.12,-.39,4.75,1.92)
   TEX.box(M.timber,.7,.12,1.14,.12,.39,4.75,1.92)
   TEX.box(M.timber,.7,.94,.14,.14,0,4.20,1.92)
   TEX.build(g,false)
   // Axle housing and four slatted canvas sails. Each sail rotates with the hub.
   rotor=new T.Group();rotor.position.set(0,6.8,2.65);g.add(rotor)
   const hub=new T.Mesh(new T.CylinderGeometry(.35,.35,.6,12),M.timber);hub.rotation.x=Math.PI/2;rotor.add(hub)
   const cloth=new T.MeshStandardMaterial({color:0xcdbb8d,roughness:1,side:T.DoubleSide})
   const sailGeos=[], armGeos=[]
   for(let k=0;k<4;k++){
    const rot=k*Math.PI/2
    const spar=new T.BoxGeometry(.17,5.1,.22);spar.translate(0,2.55,0);spar.rotateZ(rot);armGeos.push(spar)
    const edge=new T.BoxGeometry(.12,3.65,.14);edge.translate(1.15,2.9,0);edge.rotateZ(rot);armGeos.push(edge)
    for(let i=0;i<6;i++){const slat=new T.BoxGeometry(1.22,.085,.12);slat.translate(.57,1.25+i*.62,0);slat.rotateZ(rot);armGeos.push(slat)}
    const sg=new T.PlaneGeometry(.94,3.45,2,4);sg.translate(.60,2.87,.075);sg.rotateZ(rot);sailGeos.push(sg)
   }
   rotor.add(new T.Mesh(mergeGeometries(armGeos),M.timber))
   rotor.add(new T.Mesh(mergeGeometries(sailGeos),cloth))
   // Existing landmark builder expects a nonempty merged geometry.
   b(1.7,.19,.7,0,.17,2.43,wood)
  })
  build(-31,-45,b=>{
   for(let i of [-1,1]){
    b(.17,2,.18,i*1.7,.85,0,wood)
    b(2.35,.22,2.2,i,2.05,0,tile,-i*.38)
   }
   b(3.7,.33,1.65,0,.65,0,wood)
   for(let i=0;i<9;i++)b(.28,.32,.45,-1.4+i*.35,.96,0,i%2?brass:tile)
  })
 }
 return (time,p)=>{if(rotor)rotor.rotation.z=-time*.42;for(const g of scene.children)if(g.userData.localSite)g.visible=Math.hypot(g.position.x-p.x,g.position.z-p.z)<50}
}
