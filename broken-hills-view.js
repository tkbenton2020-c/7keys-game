import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/addons/BufferGeometryUtils.js'
import {upgradeMaterial,getDetailMaterials} from './farm/building_detail.js?v=20261221b'
import {asset,actor,makeInstancedPool} from './view.js'
import {height,dist,obstacle,blocks,clamp} from './land.js'
import {findCache} from './loot.js'
import {createCastShadowTexture,SUN_SHADOW_YAW,SUN_SHADOW_DIR} from './world_detail.js'
import {rig} from './life.js'
import {buildPerimeter} from './perimeter.js'
import {createHeroWeapon,createSecretProp} from './weapon3d.js'
import {createHeroGear} from './gear3d.js'

export const bhPath=[
 [0,472],[0,490],[-2,506],[-1,526],[0,544],[2,566],[4,592],[4,620]
]
const V=(...a)=>new T.Vector3(...a)
const pathDistance=(x,z,route)=>{
 let best=Infinity
 for(let i=1;i<route.length;i++){
  const [a,b]=route[i-1],[c,d]=route[i],u=c-a,v=d-b
  const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)))
  best=Math.min(best,Math.hypot(x-a-u*t,z-b-v*t))
 }
 return best
}

// === Charli's Sawmill Gatehouse elevation helper (solid steps -> porch -> plank floor, zero clipping!) ===
const GH_CX=-12.6, GH_CZ=594.0, GH_W=7.4, GH_D=8.8, GH_HW=3.7, GH_HD=4.4, GH_FLOOR_H=0.45
export function gatehouseFloorOffset(x,z){
 // Inside main building (-16.3 .. -8.9, 589.6 .. 598.4)
 if(x>=GH_CX-GH_HW-0.05&&x<=GH_CX+GH_HW+0.05&&z>=GH_CZ-GH_HD-0.05&&z<=GH_CZ+GH_HD+0.05)return GH_FLOOR_H
 // Covered front porch (-8.9 .. -6.78, 591.4 .. 596.6)
 if(x>GH_CX+GH_HW&&x<=GH_CX+GH_HW+2.12&&z>=GH_CZ-2.6&&z<=GH_CZ+2.6)return GH_FLOOR_H
 // Wide solid front stone/timber steps (-6.78 .. -5.42, 592.55 .. 595.45)
 if(x>GH_CX+GH_HW+2.12&&x<=GH_CX+GH_HW+3.48&&z>=GH_CZ-1.45&&z<=GH_CZ+1.45){
  const t=clamp((GH_CX+GH_HW+3.48-x)/1.36,0,1)
  return GH_FLOOR_H*t
 }
 return 0
}
const surfaceY=(x,z)=>height(x,z)+gatehouseFloorOffset(x,z)
const at=(g,x,z,y=0)=>{g.position.set(x,surfaceY(x,z)+y,z);return g}
const atGround=(g,x,z,y=0)=>{g.position.set(x,height(x,z)+y,z);return g}

function makeCanvasTex(size,drawFn,rx=1,ry=1){
 const c=document.createElement('canvas');c.width=c.height=size
 drawFn(c.getContext('2d'),size)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(rx,ry);tex.anisotropy=4
 return tex
}

function makeBrokenHillsGroundTex(){
 return makeCanvasTex(256,(ctx,s)=>{
  let sd=5171
  const r=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967296)
  ctx.fillStyle='#8c6442';ctx.fillRect(0,0,s,s)
  // Layered rocky soil, warm ochre ridges & dry upland grass patches
  for(let i=0;i<520;i++){
   const x=r()*s,y=r()*s,rad=6+r()*22
   const pick=r()
   ctx.fillStyle=pick<.34?'rgba(116,96,52,0.22)':pick<.66?'rgba(164,114,70,0.22)':'rgba(78,52,34,0.22)'
   for(const ox of [-s,0,s])for(const oy of [-s,0,s]){
    if(x+ox<-rad||x+ox>s+rad||y+oy<-rad||y+oy>s+rad)continue
    ctx.beginPath();ctx.arc(x+ox,y+oy,rad,0,6.28);ctx.fill()
   }
  }
  // Scattered stones, gravel pebbles & sun-cracked grit
  for(let i=0;i<780;i++){
   const x=r()*s,y=r()*s,rx=1.2+r()*3.4,ry=rx*(.55+r()*.5),rot=r()*3.14
   const p=r()
   ctx.fillStyle=p<.4?'rgba(196,174,142,0.62)':p<.75?'rgba(112,98,84,0.58)':'rgba(54,36,24,0.6)'
   for(const ox of [-s,0,s])for(const oy of [-s,0,s]){
    if(x+ox<-8||x+ox>s+8||y+oy<-8||y+oy>s+8)continue
    ctx.beginPath();ctx.ellipse(x+ox,y+oy,rx,ry,rot,0,6.28);ctx.fill()
   }
  }
  // Dry golden-olive upland grass flecks
  for(let i=0;i<360;i++){
   const x=r()*s,y=r()*s,len=3+r()*6,ang=-Math.PI/2+(r()-.5)*1.3
   ctx.strokeStyle=r()>.45?'rgba(168,154,84,0.46)':'rgba(98,108,56,0.45)'
   ctx.lineWidth=1+r()*.9
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(ang)*len,y+Math.sin(ang)*len);ctx.stroke()
  }
 },22,40)
}

function makeBrokenHillsRoadTex(){
 return makeCanvasTex(256,(ctx,s)=>{
  let sd=8923
  const r=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967296)
  // Packed wagon trail with stone-edged verges and wheel ruts
  const grad=ctx.createLinearGradient(0,0,s,0)
  grad.addColorStop(0,'#7b5c3d');grad.addColorStop(.14,'#a47e54');grad.addColorStop(.32,'#8b6844')
  grad.addColorStop(.5,'#ad885c');grad.addColorStop(.68,'#8b6844');grad.addColorStop(.86,'#a47e54');grad.addColorStop(1,'#7b5c3d')
  ctx.fillStyle=grad;ctx.fillRect(0,0,s,s)
  // Twin wagon wheel ruts
  ctx.fillStyle='rgba(58,38,22,0.28)'
  ctx.fillRect(s*.24,0,s*.11,s);ctx.fillRect(s*.65,0,s*.11,s)
  // Gravel pebbles & stone edging
  for(let i=0;i<640;i++){
   const x=r()*s,y=r()*s,edge=x<s*.16||x>s*.84
   const rx=(edge?2.2:1.1)+r()*(edge?3.6:2.2),ry=rx*(.6+r()*.4)
   ctx.fillStyle=r()>.42?(edge?'rgba(176,162,138,0.72)':'rgba(214,192,154,0.52)'):'rgba(58,40,26,0.55)'
   ctx.beginPath();ctx.ellipse(x,y,rx,ry,r()*3.14,0,6.28);ctx.fill()
  }
 },1,1)
}

function makeBucketBuilder(){
 const buckets=new Map()
 const addGeo=(mat,geo,x,y,z,rx=0,ry=0,rz=0)=>{
  const g=geo.index?geo.toNonIndexed():geo.clone()
  const m=new T.Matrix4()
  m.compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1))
  g.applyMatrix4(m)
  if(!buckets.has(mat))buckets.set(mat,[])
  buckets.get(mat).push(g)
 }
 const addBox=(mat,w,h,d,x,y,z,rx=0,ry=0,rz=0)=>{const g=new T.BoxGeometry(w,h,d);addGeo(mat,g,x,y,z,rx,ry,rz);g.dispose()}
 const addCyl=(mat,rt,rb,h,seg,x,y,z,rx=0,ry=0,rz=0)=>{const g=new T.CylinderGeometry(rt,rb,h,seg);addGeo(mat,g,x,y,z,rx,ry,rz);g.dispose()}
 const build=(parent)=>{
  for(const [mat,list] of buckets.entries()){
   const merged=mergeGeometries(list,false)
   for(const g of list)g.dispose()
   parent.add(new T.Mesh(merged,mat))
  }
 }
 return {addGeo,addBox,addCyl,build}
}

function makeColorDecorBuilder(mat){
 const geos=[]
 const push=(raw,hex,x,y,z,rx=0,ry=0,rz=0)=>{
  const g=raw.index?raw.toNonIndexed():raw.clone()
  g.deleteAttribute('uv')
  const m=new T.Matrix4()
  m.compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1))
  g.applyMatrix4(m)
  const col=new T.Color(hex),n=g.attributes.position.count,arr=new Float32Array(n*3)
  for(let i=0;i<n;i++){arr[i*3]=col.r;arr[i*3+1]=col.g;arr[i*3+2]=col.b}
  g.setAttribute('color',new T.BufferAttribute(arr,3))
  geos.push(g);raw.dispose()
 }
 return {
  box:(hex,w,h,d,x,y,z,rx=0,ry=0,rz=0)=>push(new T.BoxGeometry(w,h,d),hex,x,y,z,rx,ry,rz),
  cyl:(hex,rt,rb,h,seg,x,y,z,rx=0,ry=0,rz=0)=>push(new T.CylinderGeometry(rt,rb,h,seg),hex,x,y,z,rx,ry,rz),
  cone:(hex,r,h,seg,x,y,z,rx=0,ry=0,rz=0)=>push(new T.ConeGeometry(r,h,seg),hex,x,y,z,rx,ry,rz),
  build:(parent)=>{
   if(!geos.length)return null
   const merged=mergeGeometries(geos,false)
   for(const g of geos)g.dispose()
   const mesh=new T.Mesh(merged,mat)
   parent.add(mesh)
   return mesh
  }
 }
}

function makeGableGeo(span,heightVal,thick){
 const shape=new T.Shape()
 shape.moveTo(-span/2,0);shape.lineTo(span/2,0);shape.lineTo(0,heightVal);shape.closePath()
 const geo=new T.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:false})
 geo.translate(0,0,-thick/2)
 return geo
}

function buildGrassTuftGeo(baseHex,tipHex){
 const geos=[]
 const blades=[
  [0,0,0,0.06,0.52,0.12],[0.09,0.06,0.8,0.05,0.44,0.22],[-0.08,0.05,1.7,0.05,0.48,-0.18],
  [0.06,-0.08,2.5,0.05,0.42,0.24],[-0.07,-0.07,3.6,0.05,0.46,-0.20],[0.02,0.03,4.8,0.06,0.38,0.15]
 ]
 const c0=new T.Color(baseHex),c1=new T.Color(tipHex)
 for(const [bx,bz,ry,w,h,lean] of blades){
  const g=new T.ConeGeometry(w,h,3,1).toNonIndexed()
  g.deleteAttribute('uv')
  const m=new T.Matrix4()
  m.compose(new T.Vector3(bx,h/2,bz),new T.Quaternion().setFromEuler(new T.Euler(lean,ry,0)),new T.Vector3(1,1,1))
  g.applyMatrix4(m)
  const pos=g.attributes.position,col=new Float32Array(pos.count*3)
  for(let i=0;i<pos.count;i++){
   const t=clamp(pos.getY(i)/h,0,1)
   col[i*3]=c0.r+(c1.r-c0.r)*t;col[i*3+1]=c0.g+(c1.g-c0.g)*t;col[i*3+2]=c0.b+(c1.b-c0.b)*t
  }
  g.setAttribute('color',new T.BufferAttribute(col,3))
  geos.push(g)
 }
 const merged=mergeGeometries(geos,false)
 for(const g of geos)g.dispose()
 return merged
}

function buildWalkableGatehouse(scene,addWall,staticShadowItems){
 const cx=GH_CX,cz=GH_CZ,baseY=height(cx,cz)
 const w=GH_W,d=GH_D,hw=GH_HW,hd=GH_HD,floorY=GH_FLOOR_H,wallH=3.35,wallT=0.38,doorW=2.4,doorH=2.48

 // Handcrafted painterly building materials (reusing Pour Farm's building_detail bump/texture upgrades!)
 const plasterTex=makeCanvasTex(256,(ctx,s)=>{
  ctx.fillStyle='#e5d6b8';ctx.fillRect(0,0,s,s)
  let sd=2027;const r=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967296)
  for(let i=0;i<600;i++){
   ctx.fillStyle=i%2?'rgba(168,142,108,0.09)':'rgba(255,250,238,0.12)'
   ctx.beginPath();ctx.arc(r()*s,r()*s,6+r()*14,0,6.28);ctx.fill()
  }
 },2,2)
 const timberTex=makeCanvasTex(256,(ctx,s)=>{
  ctx.fillStyle='#593a22';ctx.fillRect(0,0,s,s)
  for(let i=0;i<48;i++){ctx.fillStyle=i%3===0?'rgba(30,18,9,0.3)':'rgba(132,92,54,0.18)';ctx.fillRect(0,(i/48)*s,s,4)}
 },1,1)
 const floorTex=makeCanvasTex(256,(ctx,s)=>{
  ctx.fillStyle='#96683c';ctx.fillRect(0,0,s,s)
  for(let r=0;r<8;r++){
   const rh=s/8;ctx.fillStyle=r%2?'#8a5d34':'#a37343';ctx.fillRect(0,r*rh,s,rh-2)
   ctx.fillStyle='#543419';ctx.fillRect(0,(r+1)*rh-2,s,2)
   ctx.fillRect(((r*83)%(s-40))+20,r*rh,2,rh)
  }
 },3,3)
 const stoneTex=makeCanvasTex(256,(ctx,s)=>{
  ctx.fillStyle='#6c6962';ctx.fillRect(0,0,s,s)
  for(let r=0;r<6;r++){
   const rh=s/6,off=(r%2)*28
   for(let c=-1;c<5;c++){
    const sh=102+((r*19+c*31)&31)
    ctx.fillStyle=`rgb(${sh},${sh-4},${sh-9})`
    ctx.fillRect(c*64+off+3,r*rh+3,58,rh-6)
   }
  }
 },2,2)
 const shingleTex=makeCanvasTex(256,(ctx,s)=>{
  ctx.fillStyle='#364858';ctx.fillRect(0,0,s,s)
  for(let r=0;r<10;r++){
   const rh=s/10,off=(r%2)*16
   for(let c=-1;c<9;c++){
    const v=(r*13+c*7)%3
    ctx.fillStyle=v===0?'#526574':v===1?'#415666':'#334555'
    ctx.fillRect(c*32+off+1,r*rh+1,30,rh-3)
   }
   ctx.fillStyle='rgba(18,10,6,0.34)';ctx.fillRect(0,(r+1)*rh-2,s,2)
  }
 },3,2)

 const mats={
  plaster:new T.MeshStandardMaterial({map:plasterTex,roughness:.90,metalness:.02}),
  timber:new T.MeshStandardMaterial({map:timberTex,roughness:.85,metalness:.04}),
  floor:new T.MeshStandardMaterial({map:floorTex,roughness:.84,metalness:.03}),
  stone:new T.MeshStandardMaterial({map:stoneTex,roughness:.92,metalness:.04}),
  shingle:new T.MeshStandardMaterial({map:shingleTex,roughness:.88,metalness:.03}),
  window:new T.MeshStandardMaterial({color:0xffebb8,emissive:0xffa832,emissiveIntensity:1.35,roughness:.25}),
  brass:new T.MeshStandardMaterial({color:0xe2b246,roughness:.35,metalness:.65}),
  decor:new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.06})
 }
 upgradeMaterial(mats.plaster,'plaster',0.35)
 upgradeMaterial(mats.stone,'stone',0.85)
 upgradeMaterial(mats.shingle,'shingle',0.8)
 upgradeMaterial(mats.timber,'timber',0.5)
 mats.window.map=getDetailMaterials().raw.glass.map
 mats.window.emissiveMap=mats.window.map
 mats.window.needsUpdate=true

 const root=new T.Group()
 root.position.set(cx,baseY,cz)
 scene.add(root)
 const shellGroup=new T.Group(),interiorGroup=new T.Group(),roofGroup=new T.Group()
 root.add(shellGroup,roofGroup);shellGroup.add(interiorGroup)

 const sb=makeBucketBuilder(),rb=makeBucketBuilder()

 // 1. Solid Stone Foundation Plinth + Plank Interior Floor + Covered Front Porch + 3 Solid Steps
 sb.addBox(mats.stone,w+0.36,floorY,d+0.36,0,floorY/2,0)
 sb.addBox(mats.floor,w-0.32,0.06,d-0.32,0,floorY+0.02,0)
 // Porch deck (east side, x: +hw .. +hw+2.12, z: -2.6 .. +2.6)
 sb.addBox(mats.stone,2.14,floorY-0.08,5.2,hw+1.06,(floorY-0.08)/2,0)
 sb.addBox(mats.floor,2.18,0.10,5.26,hw+1.06,floorY-0.02,0)
 // 3 solid stone & timber front steps descending from porch (+hw+2.12) to ground (+hw+3.48), z in [-1.35, +1.35]
 sb.addBox(mats.stone,0.48,0.14,2.70,hw+3.24,0.07,0)
 sb.addBox(mats.floor,0.50,0.04,2.72,hw+3.24,0.15,0)
 sb.addBox(mats.stone,0.48,0.28,2.70,hw+2.78,0.14,0)
 sb.addBox(mats.floor,0.50,0.04,2.72,hw+2.78,0.29,0)
 sb.addBox(mats.stone,0.48,0.40,2.70,hw+2.34,0.20,0)
 // Stone cheek walls flanking the steps
 for(const sz of [-1.46,1.46]){
  sb.addBox(mats.stone,1.48,0.34,0.24,hw+2.80,0.17,sz)
 }

 // Porch posts, stone pillar bases, diagonal knee-braces, header beam & railings!
 for(const pz of [-2.42,2.42]){
  sb.addBox(mats.stone,0.40,0.36,0.40,hw+1.94,floorY+0.18,pz)
  sb.addBox(mats.timber,0.20,2.58,0.20,hw+1.94,floorY+1.45,pz)
  sb.addBox(mats.timber,0.16,0.72,0.16,hw+1.94,floorY+2.35,pz-(Math.sign(pz)*0.24),Math.sign(pz)*0.72,0,0)
 }
 sb.addBox(mats.timber,0.22,0.22,5.32,hw+1.94,floorY+2.72,0)
 // Porch side railings (North & South) + Front railings flanking the step opening
 for(const rz of [-2.48,2.48]){
  sb.addBox(mats.timber,2.05,0.10,0.12,hw+1.0,floorY+0.92,rz)
  sb.addBox(mats.timber,2.05,0.08,0.10,hw+1.0,floorY+0.26,rz)
  for(const rx of [hw+0.42,hw+0.96,hw+1.50])sb.addBox(mats.timber,0.09,0.68,0.09,rx,floorY+0.59,rz)
 }
 for(const [rz0,rz1] of [[-2.48,-1.36],[1.36,2.48]]){
  const rc=(rz0+rz1)/2,rl=Math.abs(rz1-rz0)
  sb.addBox(mats.timber,0.12,0.10,rl,hw+1.94,floorY+0.92,rc)
  sb.addBox(mats.timber,0.10,0.08,rl,hw+1.94,floorY+0.26,rc)
  sb.addBox(mats.timber,0.09,0.68,0.09,hw+1.94,floorY+0.59,rc)
  sb.addBox(mats.timber,0.16,1.02,0.16,hw+1.94,floorY+0.52,rz0<0?rz1:rz0)
 }

 // 2. Four Perimeter Walls (plaster + half-timber framing) with real 2.4m East Doorway!
 const wallMidY=floorY+wallH/2
 sb.addBox(mats.plaster,wallT,wallH,d,-hw,wallMidY,0) // West (back)
 sb.addBox(mats.plaster,w,wallH,wallT,0,wallMidY,-hd) // North (left)
 sb.addBox(mats.plaster,w,wallH,wallT,0,wallMidY,+hd) // South (right)
 const segD=(d-doorW)/2 // 3.2m
 sb.addBox(mats.plaster,wallT,wallH,segD,hw,wallMidY,-(doorW/2+segD/2)) // East north seg
 sb.addBox(mats.plaster,wallT,wallH,segD,hw,wallMidY,+(doorW/2+segD/2)) // East south seg
 sb.addBox(mats.plaster,wallT,wallH-doorH,doorW,hw,floorY+doorH+(wallH-doorH)/2,0) // East doorway lintel wall

 // Half-timber corner posts, horizontal wall beams, cross-bracing & doorway frame
 for(const sx of [-hw,hw])for(const sz of [-hd,hd])sb.addBox(mats.timber,0.46,wallH+0.12,0.46,sx,wallMidY,sz)
 sb.addBox(mats.timber,0.46,wallH,0.22,0,wallMidY,-hd)
 sb.addBox(mats.timber,0.46,wallH,0.22,0,wallMidY,+hd)
 sb.addBox(mats.timber,0.22,wallH,0.46,-hw,wallMidY,0)
 // Horizontal wall plates & mid-rails
 sb.addBox(mats.timber,w+0.22,0.22,0.46,0,floorY+wallH-0.08,-hd)
 sb.addBox(mats.timber,w+0.22,0.22,0.46,0,floorY+wallH-0.08,+hd)
 sb.addBox(mats.timber,0.46,0.22,d+0.22,-hw,floorY+wallH-0.08,0)
 sb.addBox(mats.timber,0.46,0.22,d+0.22,+hw,floorY+wallH-0.08,0)
 // Heavy doorway jambs & lintel
 sb.addBox(mats.timber,0.48,doorH+0.12,0.22,hw,floorY+doorH/2,-doorW/2-0.05)
 sb.addBox(mats.timber,0.48,doorH+0.12,0.22,hw,floorY+doorH/2,+doorW/2+0.05)
 sb.addBox(mats.timber,0.52,0.24,doorW+0.36,hw,floorY+doorH+0.08,0)

 // 3. Multi-pane Glowing Mullioned Windows with Wooden Shutters & Flower Boxes!
 const addWindowEast=(wz)=>{
  const wy=floorY+1.72
  sb.addBox(mats.window,0.44,1.15,1.25,hw,wy,wz)
  sb.addBox(mats.timber,0.50,0.12,1.42,hw,wy+0.60,wz) // Top sill
  sb.addBox(mats.timber,0.52,0.14,1.46,hw,wy-0.60,wz) // Bottom sill
  sb.addBox(mats.timber,0.48,1.16,0.09,hw,wy,wz)      // Vertical mullion
  sb.addBox(mats.timber,0.48,0.08,1.26,hw,wy,wz)      // Horizontal mullion
  // Wooden shutters flanking window
  sb.addBox(mats.timber,0.09,1.18,0.42,hw+0.22,wy,wz-0.86)
  sb.addBox(mats.timber,0.09,1.18,0.42,hw+0.22,wy,wz+0.86)
  // Flower box beneath sill
  sb.addBox(mats.timber,0.34,0.24,1.26,hw+0.30,wy-0.78,wz)
 }
 addWindowEast(-2.75);addWindowEast(+2.75)

 const addWindowSide=(wx,szSide)=>{
  const wy=floorY+1.72,out=Math.sign(szSide)
  sb.addBox(mats.window,1.28,1.15,0.44,wx,wy,szSide)
  sb.addBox(mats.timber,1.44,0.12,0.50,wx,wy+0.60,szSide)
  sb.addBox(mats.timber,1.48,0.14,0.52,wx,wy-0.60,szSide)
  sb.addBox(mats.timber,0.09,1.16,0.48,wx,wy,szSide)
  sb.addBox(mats.timber,1.28,0.08,0.48,wx,wy,szSide)
  sb.addBox(mats.timber,0.42,1.18,0.09,wx-0.88,wy,szSide+out*0.22)
  sb.addBox(mats.timber,0.42,1.18,0.09,wx+0.88,wy,szSide+out*0.22)
 }
 for(const wx of [-1.75,1.75]){addWindowSide(wx,-hd);addWindowSide(wx,+hd)}

 // Hanging Sawmill Gatehouse signboard & exterior porch flower-box blooms + iron lanterns
 const extDecor=makeColorDecorBuilder(mats.decor)
 // Hanging signboard above porch beam
 extDecor.box(0x3a2414,0.10,0.54,2.45,hw+0.36,floorY+2.96,0)
 extDecor.box(0xe2c78e,0.12,0.38,2.20,hw+0.38,floorY+2.96,0)
 extDecor.box(0x52321b,0.14,0.08,1.85,hw+0.39,floorY+3.02,0)
 extDecor.box(0x52321b,0.14,0.06,1.35,hw+0.39,floorY+2.88,0)
 // Twin wrought-iron porch lantern sconces flanking doorway
 for(const lz of [-1.62,1.62]){
  extDecor.box(0x2c2b29,0.22,0.08,0.08,hw+0.28,floorY+2.16,lz)
  extDecor.box(0x2c2b29,0.18,0.26,0.18,hw+0.36,floorY+1.98,lz)
  extDecor.box(0xffd278,0.14,0.16,0.14,hw+0.36,floorY+1.97,lz)
  extDecor.cone(0x2c2b29,0.15,0.10,4,hw+0.36,floorY+2.15,lz,0,Math.PI/4,0)
 }
 // Colorful blossoms in the front flower boxes
 const bloomCols=[0xd94b38,0xf2c144,0xe87b48,0xd94b38,0x4c8c42]
 for(const wz of [-2.75,2.75]){
  for(let i=0;i<5;i++){
   extDecor.box(0x3d6e35,0.22,0.14,0.22,hw+0.30,floorY+1.06,wz-0.44+i*0.22)
   extDecor.box(bloomCols[i],0.12,0.12,0.12,hw+0.32,floorY+1.16,wz-0.44+i*0.22)
  }
 }
 extDecor.build(shellGroup)
 sb.build(shellGroup)

 // 4. Pitched Shingled Roof + Overhanging Eaves + Gables + Stone Chimney + Timber Belfry Bell-Tower!
 const ridgeH=2.65,eaveX=hw+0.75,slopeLen=Math.hypot(eaveX,ridgeH),slopeAng=Math.atan2(ridgeH,eaveX)
 rb.addBox(mats.shingle,slopeLen,0.22,d+1.15,-eaveX/2,floorY+wallH+ridgeH/2-0.06,0,0,0,+slopeAng)
 rb.addBox(mats.shingle,slopeLen,0.22,d+1.15,+eaveX/2,floorY+wallH+ridgeH/2-0.06,0,0,0,-slopeAng)
 rb.addBox(mats.timber,0.28,0.26,d+1.22,0,floorY+wallH+ridgeH-0.02,0) // Ridge beam
 // Porch shed roof overhanging the porch
 rb.addBox(mats.shingle,2.65,0.18,5.65,hw+1.12,floorY+2.96,0,0,0,-0.22)
 // North & South triangular gables
 const gN=makeGableGeo(w,ridgeH,0.36);rb.addGeo(mats.plaster,gN,0,floorY+wallH,-hd);gN.dispose()
 const gS=makeGableGeo(w,ridgeH,0.36);rb.addGeo(mats.plaster,gS,0,floorY+wallH,+hd);gS.dispose()
 // Stone chimney on west roof slope
 rb.addBox(mats.stone,0.95,2.7,0.95,-2.1,floorY+wallH+1.7,-2.4)
 rb.addBox(mats.stone,1.16,0.20,1.16,-2.1,floorY+wallH+3.1,-2.4)
 // Timber Belfry Bell-Tower on East Ridge + Brass Gatehouse Bell!
 const bx=0.35,by=floorY+wallH+ridgeH-0.12
 rb.addBox(mats.timber,1.55,0.38,1.55,bx,by+0.15,0)
 for(const px of [-0.58,0.58])for(const pz of [-0.58,0.58])rb.addBox(mats.timber,0.16,1.35,0.16,bx+px,by+0.96,pz)
 rb.addBox(mats.timber,1.62,0.16,1.62,bx,by+1.66,0)
 const capGeo=new T.ConeGeometry(1.38,1.15,4);rb.addGeo(mats.shingle,capGeo,bx,by+2.28,0,0,Math.PI/4,0);capGeo.dispose()
 const bGeo=new T.ConeGeometry(0.28,0.42,10);rb.addGeo(mats.brass,bGeo,bx,by+1.05,0);bGeo.dispose()
 rb.addCyl(mats.brass,0.30,0.34,0.09,10,bx,by+0.84,0)
 rb.build(roofGroup)

 // 5. Furnished Sawmill Gatehouse Ledger Room Interior (1 merged vertex-colored draw call!)
 const id=makeColorDecorBuilder(mats.decor)
 // Woven crimson-gold runner rug leading from doorway to Quartermaster Desk
 id.box(0x8e2824,4.2,0.03,1.85,0.3,floorY+0.065,0)
 id.box(0xd9a844,3.8,0.035,1.45,0.3,floorY+0.068,0)
 id.box(0x6e1f1c,3.4,0.04,1.05,0.3,floorY+0.071,0)

 // Quartermaster's Records Table / Counter (west side, x = -2.2, z = 0) with OPEN KEY LEDGER!
 id.box(0x694224,1.15,0.88,2.65,-2.2,floorY+0.44,0) // Counter base
 id.box(0x82532e,1.32,0.10,2.85,-2.2,floorY+0.92,0) // Counter top
 // Open Key Ledger (cream parchment pages + crimson leather cover + brass clasp + inkwell & quill!)
 id.box(0x7c201c,0.52,0.04,0.72,-2.12,floorY+0.99,0)
 id.box(0xf4ead0,0.46,0.05,0.32,-2.12,floorY+1.01,-0.17)
 id.box(0xf4ead0,0.46,0.05,0.32,-2.12,floorY+1.01,+0.17)
 id.box(0x282726,0.10,0.10,0.10,-2.10,floorY+1.02,0.58) // Inkwell
 id.cyl(0xf6f2e4,0.02,0.01,0.32,5,-2.10,floorY+1.18,0.58,0.35,0,0.2) // Quill
 // Glowing brass desk lantern on counter
 id.cyl(0xd8a83e,0.10,0.12,0.08,7,-2.25,floorY+1.01,-0.88)
 id.cyl(0xffd97a,0.08,0.08,0.22,7,-2.25,floorY+1.16,-0.88)
 id.cone(0xd8a83e,0.12,0.10,7,-2.25,floorY+1.31,-0.88)
 // Rolled timber-tally scrolls on counter
 for(let i=0;i<3;i++)id.cyl(0xe8d8b4,0.045,0.045,0.44,6,-2.36+i*0.11,floorY+1.01,0.92,Math.PI/2,0.2,0)

 // Framed Chalkboard / Timber-Tally Slate on West Back Wall behind counter!
 id.box(0x52321b,0.08,1.35,2.50,-hw+0.26,floorY+2.05,0)
 id.box(0x24332a,0.10,1.15,2.28,-hw+0.27,floorY+2.05,0)
 // Chalk tally lines on slate
 for(let r=0;r<4;r++)id.box(0xe8e4d4,0.11,0.04,1.65-r*0.22,-hw+0.28,floorY+2.36-r*0.22,0)

 // Wooden Clerk Desks & Benches flanking the center aisle
 for(const dz of [-2.2,2.2]){
  id.box(0x784c2a,1.35,0.09,0.78,0.45,floorY+0.82,dz)
  for(const lx of [-0.15,1.05])for(const lz of [-0.30,0.30])id.box(0x5c381d,0.09,0.78,0.09,lx,floorY+0.40,dz+lz)
  id.box(0x6b4324,1.25,0.07,0.36,0.45,floorY+0.46,dz+(dz<0?0.62:-0.62)) // Bench
  id.box(0xf0e4c8,0.38,0.03,0.28,0.40,floorY+0.88,dz) // Ledger sheet on desk
 }

 // Tall Bookshelves & Scroll Racks packed with colorful ledgers along North Wall (-hd + 0.55)
 const bx0=0,bz0=-hd+0.55
 id.box(0x5a381e,3.1,2.35,0.52,bx0,floorY+1.20,bz0)
 id.box(0x402613,2.92,2.15,0.46,bx0,floorY+1.20,bz0+0.06)
 const bookCols=[0x8c2424,0x24426b,0x2e5e36,0xa47032,0x6e2e5c,0xb8462a,0x48382a]
 for(let sh=0;sh<3;sh++){
  const sy=floorY+0.55+sh*0.64
  id.box(0x7a4e2c,2.98,0.07,0.54,bx0,sy,bz0+0.02)
  for(let b=0;b<14;b++){
   const bh=0.30+(b%3)*0.05
   id.box(bookCols[(b+sh*3)%bookCols.length],0.12,bh,0.30,bx0-1.28+b*0.195,sy+0.04+bh/2,bz0+0.08)
  }
 }

 // Quartermaster Supply Shelves, Timber Crates & Banded Barrels along South Wall (+hd - 0.65)
 const sz0=+hd-0.65
 id.box(0x5a381e,2.6,1.85,0.54,-0.3,floorY+0.96,sz0)
 for(const sy of [floorY+0.52,floorY+1.16,floorY+1.78])id.box(0x7a4e2c,2.66,0.07,0.58,-0.3,sy,sz0)
 // Stacked timber-tally crates & banded barrels
 id.box(0x9a6d3c,0.72,0.68,0.72,1.55,floorY+0.38,sz0-0.05)
 id.cyl(0x7a4c28,0.32,0.30,0.76,8,2.35,floorY+0.42,sz0-0.05)
 id.cyl(0x2e2c2a,0.33,0.33,0.06,8,2.35,floorY+0.58,sz0-0.05)
 id.cyl(0x2e2c2a,0.33,0.33,0.06,8,2.35,floorY+0.24,sz0-0.05)
 id.build(interiorGroup)

 // Warm glowing interior lantern light
 const interiorLight=new T.PointLight(0xffb454,4.2,16,1.4)
 interiorLight.position.set(-0.6,floorY+2.25,0)
 shellGroup.add(interiorLight)

 // Soft additive amber halo quads for front porch lanterns & windows (1 draw call!)
 const glowTex=makeCanvasTex(64,ctx=>{
  const h=ctx.createRadialGradient(32,32,4,32,32,32)
  h.addColorStop(0,'#ffc678a8');h.addColorStop(1,'#ffc67800')
  ctx.fillStyle=h;ctx.fillRect(0,0,64,64)
 })
 const glowGeos=[]
 for(const [gx,gy,gz,sx,sy] of [
  [hw+0.48,floorY+1.98,-1.62,1.3,1.3],
  [hw+0.48,floorY+1.98,+1.62,1.3,1.3],
  [hw+0.36,floorY+1.72,-2.75,1.75,1.45],
  [hw+0.36,floorY+1.72,+2.75,1.75,1.45]
 ]){
  const q=new T.PlaneGeometry(sx,sy);q.rotateY(Math.PI/2);q.translate(gx,gy,gz);glowGeos.push(q)
 }
 root.add(new T.Mesh(
  mergeGeometries(glowGeos,false),
  new T.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.82})
 ))
 glowGeos.forEach(g=>g.dispose())

 // 6. REAL HINGED SWINGING FRONT DOOR (pivoted at north jamb, swings smoothly open into the room!)
 const doorPivot=new T.Group()
 doorPivot.position.set(hw,floorY+0.02,-doorW/2+0.06)
 doorPivot.userData.noMerge=true
 const dw=doorW-0.12
 const db=makeColorDecorBuilder(mats.decor)
 db.box(0x5c3a20,0.12,doorH-0.06,dw,0,(doorH-0.06)/2,dw/2)
 db.box(0x2c2b29,0.15,0.10,dw-0.18,0,0.46,dw/2)           // Lower iron strap hinge
 db.box(0x2c2b29,0.15,0.10,dw-0.18,0,doorH-0.52,dw/2)     // Upper iron strap hinge
 db.box(0xd8a83e,0.22,0.18,0.18,0,1.12,dw-0.28)           // Brass ring latch
 db.build(doorPivot)
 shellGroup.add(doorPivot)

 // 7. 100% SOLID PERIMETER WALL, PORCH RAILING, FURNITURE & DYNAMIC DOOR COLLIDERS!
 addWall(cx-hw,cz,0.60,d+0.4)                               // West back wall
 addWall(cx,cz-hd,w+0.4,0.60)                               // North left wall
 addWall(cx,cz+hd,w+0.4,0.60)                               // South right wall
 addWall(cx+hw,cz-(doorW/2+segD/2),0.60,segD+0.1)           // East front wall (North seg)
 addWall(cx+hw,cz+(doorW/2+segD/2),0.60,segD+0.1)           // East front wall (South seg)
 addWall(cx+hw+1.05,cz-2.48,2.2,0.36)                       // Porch North railing
 addWall(cx+hw+1.05,cz+2.48,2.2,0.36)                       // Porch South railing
 addWall(cx+hw+1.94,cz-1.92,0.38,1.16)                      // Porch Front-North railing
 addWall(cx+hw+1.94,cz+1.92,0.38,1.16)                      // Porch Front-South railing
 // Interior furniture colliders (keeps player from walking through Quartermaster Counter & Shelves!)
 addWall(cx-2.2,cz,1.25,2.65)
 addWall(cx,cz-hd+0.55,3.1,0.65)
 addWall(cx+0.4,cz+hd-0.65,3.6,0.75)

 const doorWorld={x:cx+hw,z:cz}
 const doorCollider=addWall(doorWorld.x,doorWorld.z,0.44,doorW-0.08)

 const doorCtrl={
  id:'gatehouse',
  isOpen:false,
  angle:0,
  targetAngle:0,
  collider:doorCollider,
  roofGroup,
  interiorGroup,
  doorWorld,
  toggle(){
   this.isOpen=!this.isOpen
   this.targetAngle=this.isOpen?-1.85:0
   this.collider.enabled=!this.isOpen
   return this.isOpen
  },
  isHeroInside(hx,hz){
   return hx>cx-hw+0.15&&hx<cx+hw-0.15&&hz>cz-hd+0.15&&hz<cz+hd-0.15
  },
  update(dt,elapsed,heroPos){
   if(heroPos){
    const inside=this.isHeroInside(heroPos.x,heroPos.z)
    const doorDist=Math.hypot(heroPos.x-doorWorld.x,heroPos.z-doorWorld.z)
    if(!this.isOpen&&(inside||doorDist<4.4)){
     this.isOpen=true;this.targetAngle=-1.85;this.collider.enabled=false
    }else if(this.isOpen&&!inside&&doorDist>6.6){
     this.isOpen=false;this.targetAngle=0;this.collider.enabled=true
    }
    const steppingIn=this.isOpen&&Math.abs(heroPos.z-cz)<1.5&&heroPos.x>=cx+hw-0.45&&heroPos.x<=cx+hw+0.65
    roofGroup.visible=!(inside||steppingIn)
    interiorGroup.visible=inside||steppingIn||this.isOpen||Math.abs(this.angle)>0.08
   }
   this.angle+=(this.targetAngle-this.angle)*Math.min(1,dt*8.5)
   doorPivot.rotation.y=this.angle
   interiorLight.intensity=3.9+Math.sin(elapsed*8.2)*0.38
  }
 }
 interiorGroup.visible=false
 staticShadowItems.push({x:cx,z:cz,sx:10.5,sz:11.5})
 window.__7kGatehouse={door:doorCtrl,roofGroup,interiorGroup,floorOffset:gatehouseFloorOffset,cx,cz,hw,hd}
 return doorCtrl
}

export async function createBrokenHills(canvas,hero,progress,key,previous){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.1,118)
 const renderer=previous?.isWebGLRenderer?previous:new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 // Warm golden-dusk canyon lighting & atmospheric depth
 scene.background=new T.Color(0xc9a37d);scene.fog=new T.FogExp2(0xc9a37d,.0092)
 scene.add(new T.HemisphereLight(0xffe0ad,0x4d3324,1.06))
 const sun=new T.DirectionalLight(0xffb566,3.15);sun.position.set(-22,26,16);scene.add(sun)

 const names=[
  hero,'mel_villager','grokthar','charli','goblin_scavenger',
  'q_watchtower','prop_crates_stacked','barrel_crate_cluster',
  'supply_cart','storage_chest','campfire_stones','timber_fence',
  'q_pine_1','q_oak_3','mossy_boulder','shrub_02','fern_02',
  'wooden_signpost','tree_stump_logs','hunting_bow'
 ]
 const sources={};let loaded=0
 await Promise.all(names.map(async n=>{const g=await asset(n);const box=new T.Box3().setFromObject(g.scene);sources[n]={...g,box,size:box.getSize(new T.Vector3())};progress(++loaded,names.length)}))

 const groundTex=makeBrokenHillsGroundTex()
 const roadTex=makeBrokenHillsRoadTex()

 // Broken Hills terrain (92x168m covering z: 462..630) with rich rocky canyon texture
 const terrain=new T.PlaneGeometry(92,168,36,64);terrain.rotateX(-Math.PI/2);terrain.translate(0,0,546)
 const attr=terrain.attributes.position
 for(let i=0;i<attr.count;i++)attr.setY(i,height(attr.getX(i),attr.getZ(i)))
 terrain.computeVertexNormals()
 scene.add(new T.Mesh(terrain,new T.MeshStandardMaterial({map:groundTex,roughness:.95,metalness:0})))

 // Rutted canyon wagon road
 const pos=[],uv=[],idx=[];let d=0
 for(let i=1;i<bhPath.length;i++){
  const [a,b]=bhPath[i-1],[c,e]=bhPath[i],L=Math.hypot(c-a,e-b),nx=(b-e)/L*2.6,nz=(c-a)/L*2.6,n=Math.max(2,Math.ceil(L/2.2))
  for(let k=0;k<=n;k++){
   const t=k/n,x=a+(c-a)*t,z=b+(e-b)*t,base=pos.length/3
   pos.push(x-nx,height(x-nx,z)+.06,z-nz,x+nx,height(x+nx,z)+.06,z+nz)
   uv.push(0,(d+L*t)/3.8,1,(d+L*t)/3.8)
   if(k)idx.push(base-2,base-1,base,base-1,base+1,base)
  }
  d+=L
 }
 const roadGeo=new T.BufferGeometry()
 roadGeo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 roadGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 roadGeo.setIndex(idx);roadGeo.computeVertexNormals()
 scene.add(new T.Mesh(roadGeo,new T.MeshStandardMaterial({map:roadTex,roughness:.96,metalness:0})))

 // Gravel pull-off apron connecting the Sawmill Creek road (x=+3) to Charli's Gatehouse steps (x=-5.5)
 const apron=new T.Mesh(new T.PlaneGeometry(8.5,5.2),new T.MeshStandardMaterial({map:roadTex,roughness:.96}))
 apron.rotation.x=-Math.PI/2;apron.position.set(-1.5,height(-1.5,594)+0.055,594);scene.add(apron)

 const bhWalls=[]
 const addWall=(x,z,w,d=w)=>{const b=obstacle(x,z,w,d);bhWalls.push(b);return b}
 const staticShadowItems=[]
 const breakableMeshes=[]
 const prop=(name,x,z,w,yaw=0,wall=0,y=0)=>{
  const g=sources[name].scene.clone()
  g.scale.setScalar(w/Math.max(1e-3,sources[name].size.x))
  atGround(g,x,z,y-sources[name].box.min.y*g.scale.y);g.rotation.y=yaw;scene.add(g)
  const cache=(name==='barrel_crate_cluster'||name==='prop_crates_stacked')?findCache(x,z):null
  if(cache){
   breakableMeshes.push({mesh:g,cache})
  }else if(wall){
   addWall(x,z,wall)
  }
  if(w>=1.2&&!cache)staticShadowItems.push({x,z,sx:w*1.15,sz:w*1.55})
  return g
 }
 const splinters=[],splinterGeo=new T.BoxGeometry(.22,.08,.08),splinterMat=new T.MeshLambertMaterial({color:0x9b6b3e})
 for(let i=0;i<10;i++){const m=new T.Mesh(splinterGeo,splinterMat);m.visible=false;scene.add(m);splinters.push({m,vx:0,vy:0,vz:0,t:0})}
 function burst(a){
  for(const sp of splinters){
   sp.m.visible=true;sp.m.position.set(a.x,height(a.x,a.z)+.55,a.z)
   const ang=Math.random()*6.28,spd=2.2+Math.random()*3.2
   sp.vx=Math.cos(ang)*spd;sp.vy=2.6+Math.random()*2.8;sp.vz=Math.sin(ang)*spd;sp.t=.58
  }
 }
 const instBuckets=new Map()
 const addInst=(name,x,z,w,yaw=0,wall=0)=>{
  let list=instBuckets.get(name)
  if(!list){list=[];instBuckets.set(name,list)}
  list.push({x,z,w,yaw})
  if(wall)addWall(x,z,wall)
  if(name==='q_pine_1'||name==='q_oak_3'||name==='mossy_boulder'||name==='prop_tent')staticShadowItems.push({x,z,sx:w*.9,sz:w*1.2})
 }

 // === 1. Watchtower & Hanging Brass Alarm Bell (Camp Entrance Overlook, z: 516.5) ===
 const towerX=-8.2,towerZ=516.5
 const wt=prop('q_watchtower',towerX,towerZ,4.2,.18,2.4)
 wt.traverse(m=>{if(m.isMesh&&m.material){m.material=m.material.clone();m.material.color.setHex(0x6e4a2e)}})
 const bellAnchor=V(towerX+2.05,height(towerX,towerZ)+5.35,towerZ+.4)
 const bellHangY=height(towerX,towerZ)+3.85
 const bellRope=new T.Mesh(new T.CylinderGeometry(.04,.04,1.55,6),new T.MeshStandardMaterial({color:0xd8b16a,roughness:.9}))
 bellRope.position.set(bellAnchor.x,bellAnchor.y-.78,bellAnchor.z);scene.add(bellRope)
 const bellGroup=new T.Group()
 const brassMat=new T.MeshStandardMaterial({color:0xe5b74a,metalness:.55,roughness:.35})
 const bellBody=new T.Mesh(new T.ConeGeometry(.44,.64,12),brassMat);bellBody.position.y=.12;bellGroup.add(bellBody)
 const bellRim=new T.Mesh(new T.CylinderGeometry(.46,.52,.12,12),brassMat);bellRim.position.y=-.18;bellGroup.add(bellRim)
 bellGroup.position.set(bellAnchor.x,bellHangY,bellAnchor.z);scene.add(bellGroup)

 // === 2. Overhauled Grokthar's Goblin Raid Camp (z: 522..568) ===
 // Handcrafted Pitched A-Frame Goblin War Tents (weathered hide canvas, timber ridge poles, guy-stakes, dark openings + SOLID colliders!)
 const tentDefs=[[-12.5,538,0.55,1.0],[13.0,535,-0.65,1.05],[10.5,551,-1.1,0.92]]
 const addWarTent=(tx,tz,ry,sc)=>{
  const ty=height(tx,tz),cos=Math.cos(ry),sin=Math.sin(ry)
  const wx=(lx,lz)=>tx+lx*cos+lz*sin, wz=(lx,lz)=>tz-lx*sin+lz*cos
  const w=3.6*sc, d=4.2*sc, h=2.55*sc
  // Two pitched weathered canvas/hide roof slopes
  const sl=Math.hypot(w/2,h), ang=Math.atan2(w/2,h)
  campDecor.box(0x8e6b48,0.12,sl,d,wx(-w*0.26,0),ty+h*0.52,wz(-w*0.26,0),0,ry,-ang)
  campDecor.box(0x82603e,0.12,sl,d,wx(+w*0.26,0),ty+h*0.52,wz(+w*0.26,0),0,ry,+ang)
  // Crimson-dyed leather trim strips along tent eaves & ridge
  campDecor.box(0x7c221c,0.22,0.22,d+0.3,tx,ty+h+0.02,tz,0,ry,0)
  // Dark shadowed tent interior backing & rear canvas flap
  campDecor.box(0x1f1712,w*0.86,h*0.88,d*0.82,tx,ty+h*0.44,tz,0,ry,0)
  // Timber ridge poles & crossed front/rear A-frame stakes
  for(const pz of [-d*0.52,d*0.52]){
   campDecor.cyl(0x4a301c,0.08,0.10,h+0.55,6,wx(0,pz),ty+(h+0.4)/2,wz(0,pz))
  }
  // Wooden guy-stakes along both tent flanks
  for(const sx of [-w*0.58,w*0.58])for(const sz of [-d*0.36,0,d*0.36]){
   campDecor.cyl(0x523620,0.04,0.05,0.45,5,wx(sx,sz),ty+0.20,wz(sx,sz),0,0,Math.sign(sx)*0.25)
  }
  addWall(tx,tz,4.2*sc,4.2*sc)
  staticShadowItems.push({x:tx,z:tz,sx:4.8*sc,sz:5.2*sc})
 }

 // Merged Jagged Palisade Stakes, Hushed Crimson Raid Banners & Goblin Weapon Rack (1 draw call!)
 const campDecor=makeColorDecorBuilder(new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:.06}))
 const addPalisadeSegment=(x0,z0,x1,z1,count)=>{
  for(let i=0;i<=count;i++){
   const t=i/count,px=x0+(x1-x0)*t,pz=z0+(z1-z0)*t,py=height(px,pz)
   const h=2.05+((i*37)%5)*0.16
   campDecor.cyl(0x4c331f,0.09,0.13,h,6,px,py+h/2,pz,(i%3-1)*0.04,0,(i%2?1:-1)*0.05)
   campDecor.cone(0x7c5a38,0.095,0.34,6,px,py+h+0.15,pz)
  }
  const mx=(x0+x1)/2,mz=(z0+z1)/2,len=Math.hypot(x1-x0,z1-z0),ry=Math.atan2(x1-x0,z1-z0)
  campDecor.box(0x3a2516,0.12,0.14,len,mx,height(mx,mz)+1.15,mz,0,ry,0)
  addWall(mx,mz,Math.max(0.7,Math.abs(x1-x0)),Math.max(0.7,Math.abs(z1-z0)))
 }
 // Front camp palisade with wide 9m open entrance gate (x: -4.5..4.5)
 addPalisadeSegment(-16.5,522,-4.8,522,12)
 addPalisadeSegment(4.8,522,16.5,522,12)
 // West & East camp flank palisades
 addPalisadeSegment(-17.2,523,-17.2,549,16)
 addPalisadeSegment(17.2,523,17.2,548,15)

 // 3 Tattered Crimson Hushed Raid Banners (notched war-poles + crossbars + violet/gold Hushed sigil stripes)
 for(const [bx,bz,ry] of [[-4.8,523.2,0.2],[4.8,523.2,-0.2],[-4.2,547.5,0.35]]){
  const by=height(bx,bz)
  campDecor.cyl(0x462d1b,0.07,0.09,4.3,7,bx,by+2.15,bz)
  campDecor.cyl(0x382315,0.045,0.045,1.55,6,bx,by+3.85,bz,0,ry,Math.PI/2)
  campDecor.box(0x8c1e1a,1.25,1.75,0.05,bx,by+2.95,bz,0,ry,0)      // Crimson banner cloth
  campDecor.box(0x2a1a38,0.42,1.35,0.065,bx,by+2.95,bz,0,ry,0)     // Dark violet Hushed stripe
  campDecor.box(0xd8a83e,0.18,0.72,0.075,bx,by+3.05,bz,0,ry,0)     // Gold Hushed seal bar
  addWall(bx,bz,0.5)
 }
 // Goblin Weapon Rack beside east camp tent
 {
  const rx=6.2,rz=543.5,ry=height(rx,rz)
  campDecor.box(0x4a301c,0.12,1.45,0.12,rx-0.9,ry+0.72,rz)
  campDecor.box(0x4a301c,0.12,1.45,0.12,rx+0.9,ry+0.72,rz)
  campDecor.box(0x5c3c24,2.0,0.12,0.12,rx,ry+1.25,rz)
  campDecor.box(0x5c3c24,2.0,0.12,0.12,rx,ry+0.48,rz)
  for(let i=-2;i<=2;i++){
   campDecor.cyl(0x6e4a2b,0.03,0.03,1.85,5,rx+i*0.32,ry+0.92,rz+0.06,0.12,0,0)
   campDecor.cone(0x8a9098,0.06,0.28,4,rx+i*0.32,ry+1.88,rz+0.16,0.12,0,0)
  }
  addWall(rx,rz,1.9,0.6)
 }
 for(const [tx,tz,ry,sc] of tentDefs)addWarTent(tx,tz,ry,sc)
 campDecor.build(scene)

 // === REAL STONE-RING LOG CAMPFIRE at (0, 541.5) (glowing embers, charred logs, animated multi-tongue flames + warm PointLight!) ===
 const cfX=0,cfZ=541.5,cfY=height(cfX,cfZ)
 prop('campfire_stones',cfX,cfZ,1.95,0,1.05)
 const fireBase=makeColorDecorBuilder(new T.MeshStandardMaterial({vertexColors:true,roughness:.92}))
 // Ring of 11 mossy river stones around pit
 for(let i=0;i<11;i++){
  const a=(i/11)*6.28,rad=0.88+(i%2)*0.08
  fireBase.cyl(i%2?0x6e6a62:0x59554e,0.18,0.24,0.28+(i%3)*0.06,6,cfX+Math.cos(a)*rad,cfY+0.12,cfZ+Math.sin(a)*rad,(i%3-1)*0.12,a,0)
 }
 // Charred ash bed + 5 crossed charred firewood logs
 fireBase.cyl(0x28211c,0.78,0.82,0.10,10,cfX,cfY+0.05,cfZ)
 for(let i=0;i<5;i++){
  const a=i*1.25+0.3
  fireBase.cyl(0x3a2314,0.085,0.10,1.25,6,cfX+Math.cos(a)*0.16,cfY+0.24,cfZ+Math.sin(a)*0.16,Math.PI/2-0.38,a,0)
 }
 fireBase.build(scene)
 // Glowing red-orange ember bed
 const emberBed=new T.Mesh(new T.CylinderGeometry(0.56,0.68,0.16,9),new T.MeshStandardMaterial({color:0xff5a14,emissive:0xff3806,emissiveIntensity:2.0,roughness:.65}))
 emberBed.position.set(cfX,cfY+0.14,cfZ);scene.add(emberBed)
 // Multi-layered animated flickering flame tongues + rising ember sparks (2 InstancedMeshes = 2 draw calls!)
 const flameDefs=[
  [0,0,0.34,1.15,0xffdf6a],[0.18,0.10,0.26,0.90,0xff8b24],[-0.18,0.12,0.24,0.84,0xff6b14],
  [0.08,-0.16,0.22,0.78,0xff9e32],[-0.12,-0.14,0.22,0.72,0xff5910]
 ]
 const flameInst=new T.InstancedMesh(new T.ConeGeometry(1,1,6),new T.MeshBasicMaterial({transparent:true,opacity:0.90}),flameDefs.length)
 flameInst.frustumCulled=false
 for(let i=0;i<flameDefs.length;i++)flameInst.setColorAt(i,new T.Color(flameDefs[i][4]))
 if(flameInst.instanceColor)flameInst.instanceColor.needsUpdate=true
 scene.add(flameInst)
 const sparkInst=new T.InstancedMesh(new T.BoxGeometry(0.07,0.07,0.07),new T.MeshBasicMaterial({color:0xffc852}),5)
 sparkInst.frustumCulled=false;scene.add(sparkInst)
 const fireDummy=new T.Object3D()
 const campFireLight=new T.PointLight(0xff8a26,5.2,24,1.3)
 campFireLight.position.set(cfX,cfY+1.55,cfZ);scene.add(campFireLight)

 // Stolen crates, barrels, Ledger Cart & Chest (10.5, 556)
 prop('prop_crates_stacked',-7.8,546,2.2,.35,1.3)
 prop('barrel_crate_cluster',6.8,532,1.8,-.5,1.1)
 prop('prop_crates_stacked',-9.2,531,1.9,.8,1.2)
 prop('supply_cart',12.5,558.5,4.0,-.75,2.2)
 prop('storage_chest',10.5,556.0,1.55,-.4,.9)
 const ledgerGlow=new T.Mesh(new T.OctahedronGeometry(.28,0),new T.MeshBasicMaterial({color:0xffdf75}))
 atGround(ledgerGlow,10.5,556.0,1.45);ledgerGlow.visible=false;scene.add(ledgerGlow)

 // === 3. Rebuilt Walkable Charli's Sawmill Gatehouse & Ledger Room (-12.6, 594.0) ===
 const gatehouseDoor=buildWalkableGatehouse(scene,addWall,staticShadowItems)
 // Roadside signpost & split-rail yard fence framing Charli's Sawmill Gatehouse pull-off
 addInst('wooden_signpost',-3.4,588.2,1.25,.5,.35)
 addInst('timber_fence',-10.5,586.4,3.1,0,.45)
 addInst('timber_fence',-14.0,586.4,3.1,0,.45)
 addInst('timber_fence',-10.5,601.6,3.1,0,.45)
 addInst('timber_fence',-14.0,601.6,3.1,0,.45)

 // Road signs & fallen weathered logs
 addInst('wooden_signpost',3.8,482,1.2,-.3,.35)
 addInst('wooden_signpost',8.0,611,1.2,.25,.35)
 addInst('tree_stump_logs',-14.5,563,2.0,.4,1.1)
 addInst('tree_stump_logs',11.5,576,2.1,-.6,1.1)

 // Scattered Broken Hills boulders, scrub pines, oaks, bushes & ferns (instanced)
 let seed=911
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(let i=0;i<215;i++){
  const x=rnd()*72-36,z=475+rnd()*140
  if(pathDistance(x,z,bhPath)<4.5)continue
  if(Math.hypot(x,z-541)<20.0)continue // keep raid camp arena clear
  if(Math.hypot(x-towerX,z-towerZ)<6||Math.hypot(x+11.5,z-594)<12.5)continue
  const kind=rnd()<.42?'mossy_boulder':rnd()<.68?'q_pine_1':rnd()<.82?'q_oak_3':rnd()<.92?'shrub_02':'fern_02'
  const w=kind==='q_pine_1'||kind==='q_oak_3'?4.8+rnd()*3.8:kind==='mossy_boulder'?1.8+rnd()*2.2:.85+rnd()*.9
  addInst(kind,x,z,w,rnd()*6.28,kind==='mossy_boulder'?w*.48:kind==='q_pine_1'||kind==='q_oak_3'?.7:0)
 }

 // 1-draw-call Instanced Upland Wild Grass & Dry Scrub Tufts!
 const tuftGeo=buildGrassTuftGeo(0x5f5630,0xc6a85c)
 const tuftMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide})
 const tuftDummy=new T.Object3D(),tuftList=[]
 for(let i=0;i<145;i++){
  const x=rnd()*68-34,z=474+rnd()*142
  if(pathDistance(x,z,bhPath)<2.9)continue
  if(Math.hypot(x-cfX,z-cfZ)<4.2)continue
  if(x>-17.5&&x<-4.5&&z>587.5&&z<600.5)continue // keep gatehouse footprint & pull-off clear
  tuftList.push({x,z,ry:rnd()*6.28,s:0.85+rnd()*0.85})
 }
 const tuftMesh=new T.InstancedMesh(tuftGeo,tuftMat,tuftList.length)
 for(let i=0;i<tuftList.length;i++){
  const it=tuftList[i]
  tuftDummy.position.set(it.x,height(it.x,it.z)-0.04,it.z)
  tuftDummy.rotation.set(0,it.ry,0);tuftDummy.scale.set(it.s,it.s*(0.85+(i%3)*0.18),it.s)
  tuftDummy.updateMatrix();tuftMesh.setMatrixAt(i,tuftDummy.matrix)
 }
 tuftMesh.instanceMatrix.needsUpdate=true
 scene.add(tuftMesh)

 const instPools=[]
 for(const [name,list] of instBuckets){
  const pool=makeInstancedPool(scene,name,sources[name].scene,list,-0.08)
  instPools.push(pool)
 }
 const updateBHPerimeter=await buildPerimeter(scene,'brokenhills')

 // Actors: Hero, Mel, Grokthar, Charli, 6 Goblin Raiders
 let activeHeroKey=hero
 let lead=actor(sources[hero],hero==='mel_playable'?1.72:1.78,true)
 const heroWeapon=createHeroWeapon(scene)
 let heroGear=createHeroGear(lead)
 lead.stick=heroWeapon.group
 const heroCache=new Map([[hero,{actor:lead,gear:heroGear}]])
 async function setHero(nextKey){
  if(!nextKey)return
  activeHeroKey=nextKey
  let entry=heroCache.get(nextKey)
  if(!entry){
   if(!sources[nextKey]){const g=await asset(nextKey);const b=new T.Box3().setFromObject(g.scene);sources[nextKey]={...g,box:b,size:b.getSize(new T.Vector3())}}
   const a=actor(sources[nextKey],nextKey==='mel_playable'?1.72:1.78,true)
   const g=createHeroGear(a)
   a.stick=heroWeapon.group
   scene.add(a.g)
   entry={actor:a,gear:g}
   heroCache.set(nextKey,entry)
  }
  if(!entry.actor.g.parent)scene.add(entry.actor.g)
  if(typeof mel!=='undefined')mel.g.visible=(nextKey!=='mel_playable')
  if(lead!==entry.actor){lead.g.visible=false;lead=entry.actor;heroGear=entry.gear}
  lead.g.visible=true
 }
 createSecretProp(scene,24,534,height(24,534),{yaw:-Math.PI*.5,locked:true})
 const mel=actor(sources.mel_villager,1.72,false)
 const grokthar=actor(sources.grokthar,2.42,false)
 const charli=actor(sources.charli,1.72,false)
 charli.g.visible=false
 mel.g.visible=(activeHeroKey!=='mel_playable');scene.add(lead.g,mel.g,grokthar.g,charli.g)

 const bow=sources.hunting_bow.scene.clone()
 bow.scale.setScalar(.92/Math.max(1e-3,sources.hunting_bow.size.x,sources.hunting_bow.size.y,sources.hunting_bow.size.z))
 bow.rotation.set(0,Math.PI/2,Math.PI/2)
 mel.g.add(bow);bow.position.set(.26,1.15,.22)

 const arrow=new T.Group()
 const shaft=new T.Mesh(new T.CylinderGeometry(.022,.022,.92,6),new T.MeshBasicMaterial({color:0xe8c488}))
 shaft.rotation.x=Math.PI/2;arrow.add(shaft)
 const fletch=new T.Mesh(new T.ConeGeometry(.075,.18,4),new T.MeshBasicMaterial({color:0xff7b42}))
 fletch.rotation.x=-Math.PI/2;fletch.position.z=-.44;arrow.add(fletch)
 arrow.visible=false;scene.add(arrow)

 const ring=new T.Mesh(new T.RingGeometry(.55,.85,24),new T.MeshBasicMaterial({color:0xffd86b,side:T.DoubleSide,transparent:true,opacity:.7}))
 ring.rotation.x=-Math.PI/2;scene.add(ring)
 const bossRing=new T.Mesh(new T.RingGeometry(1.4,2.1,24),new T.MeshBasicMaterial({color:0xff4c38,side:T.DoubleSide,transparent:true,opacity:.45}))
 bossRing.rotation.x=-Math.PI/2;bossRing.visible=false;scene.add(bossRing)

 const raiders=[0,1,2,3,4,5].map(i=>{
  const isBrute=i===2||i===3
  const a=actor(sources.goblin_scavenger,isBrute?1.68:1.28)
  if(isBrute)a.g.traverse(ch=>{if(ch.isMesh&&ch.material){ch.material=ch.material.clone();ch.material.color.multiplyScalar(.62);ch.material.color.r=Math.min(1,ch.material.color.r*1.35)}})
  return a
 })
 for(const r of raiders){r.g.visible=false;scene.add(r.g)}

 // 1-draw-call directional cast shadow pool
 const castShadowTex=createCastShadowTexture()
 const castShadowGeo=new T.PlaneGeometry(1,1);castShadowGeo.rotateX(-Math.PI/2)
 const castShadowMat=new T.MeshBasicMaterial({map:castShadowTex,transparent:true,opacity:0.46,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3})
 const MAX_SH=96
 const castShadowMesh=new T.InstancedMesh(castShadowGeo,castShadowMat,MAX_SH)
 castShadowMesh.frustumCulled=false;castShadowMesh.renderOrder=3
 scene.add(castShadowMesh)
 const castDummy=new T.Object3D()

 const _instMat=new T.Matrix4()
 function updateInstPools(px,pz,maxR){
  const r2=maxR*maxR
  for(const pool of instPools){
   for(const sub of pool.subs){
    let n=0
    for(const it of pool.prepared){
     const dx=it.x-px,dz=it.z-pz
     if(dx*dx+dz*dz>r2)continue
     _instMat.multiplyMatrices(it.baseMat,sub.localMat)
     sub.im.setMatrixAt(n++,_instMat)
    }
    sub.im.count=n;sub.im.instanceMatrix.needsUpdate=true
   }
  }
 }
 let time=0,look=V(0,1.5,478),melPos={x:-1.5,z:475}
 const charliPos={x:-7.55,z:595.45}
 function placeActor(a,o,dt,wielding=false){
  at(a.g,o.x,o.z,o.dash>0?.12:0)
  if(o.dir!==undefined)a.g.rotation.y=o.dir
  const moving=!!o.moving
  if(a.play){
   const clip=o.swing>0?(o.combo===3?'heavy':o.combo===2?'attack_high':'slash'):o.guard>0?'block':moving?'run':'idle'
   a.play(clip,dt,null,wielding)
  }else{
   a.g.position.y+=moving?Math.abs(Math.sin(time*9))*.07:Math.sin(time*2)*.015
  }
 }

 function render(p,s,foes,dt,shake,goal){
  time+=dt
  if(renderer.domElement.width!==innerWidth||renderer.domElement.height!==innerHeight){
   renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight,false)
   camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  }
  const c=s.chapter1||{}
  const isSquire=(s.level??1)===0
  for(const bm of breakableMeshes)bm.mesh.visible=!!bm.cache.wall.enabled
  for(const sp of splinters){
   if(sp.t<=0)continue
   sp.t-=dt
   if(sp.t<=0){sp.m.visible=false;continue}
   sp.vy-=11.5*dt
   sp.m.position.x+=sp.vx*dt;sp.m.position.y+=sp.vy*dt;sp.m.position.z+=sp.vz*dt
   sp.m.rotation.x+=8*dt;sp.m.rotation.y+=6*dt
  }

  // Animated multi-tongue campfire flames, rising sparks & warm flickering firelight
  for(let i=0;i<flameDefs.length;i++){
   const [ox,oz,r,h]=flameDefs[i],ph=i*1.3
   const sx=r*(0.88+0.20*Math.sin(time*11.5+ph)),sy=h*(0.84+0.26*Math.cos(time*14.2+ph*1.4))
   fireDummy.position.set(cfX+ox,cfY+0.22+sy*0.5,cfZ+oz)
   fireDummy.rotation.set(0,time*2.1+ph,0);fireDummy.scale.set(sx,sy,sx)
   fireDummy.updateMatrix();flameInst.setMatrixAt(i,fireDummy.matrix)
  }
  flameInst.instanceMatrix.needsUpdate=true
  for(let i=0;i<5;i++){
   const ph=i*0.2,u=(time*0.75+ph)%1
   fireDummy.position.set(cfX+Math.sin(time*3+ph*9)*0.32,cfY+0.45+u*1.85,cfZ+Math.cos(time*2.7+ph*7)*0.32)
   fireDummy.rotation.set(0,time*4,0);fireDummy.scale.setScalar(1-u*0.75)
   fireDummy.updateMatrix();sparkInst.setMatrixAt(i,fireDummy.matrix)
  }
  sparkInst.instanceMatrix.needsUpdate=true
  campFireLight.intensity=4.8+Math.sin(time*13)*0.65+Math.cos(time*19)*0.35

  // Update Charli's Sawmill Gatehouse hinged door & roof cutaway
  gatehouseDoor.update(dt,time,p)

  // Hero & Mel (with smooth step/porch/interior floor elevation!)
  const heroWielding=Boolean(p.weaponTime>0||p.swing>0||p.guard>0||foes.some(e=>e.hp>0&&dist(e,p)<12))
  placeActor(lead,p,dt,heroWielding)
  heroWeapon.update(lead,p,dt,s.gear?.hand||'stick',surfaceY(p.x,p.z),heroWielding,s.gear?.offhand||null)
  heroGear.update(s.gear,{hasBow:Boolean(s.chapter1?.mel)})
  if(c.active==='mel'&&c.bellAim&&c.stage===13){
   melPos.x=-3.2;melPos.z=508.5
   mel.g.rotation.y=Math.atan2(bellAnchor.x-melPos.x,bellAnchor.z-melPos.z)
   bow.position.set(.2,1.34,.46);bow.rotation.set(-.38,Math.PI/2,Math.PI/2)
  }else{
   const tx=p.x-Math.sin(p.dir||0)*1.9+Math.cos(p.dir||0)*.9
   const tz=p.z-Math.cos(p.dir||0)*1.9-Math.sin(p.dir||0)*.9
   melPos.x+=(tx-melPos.x)*Math.min(1,dt*4.5);melPos.z+=(tz-melPos.z)*Math.min(1,dt*4.5)
   mel.g.rotation.y=Math.atan2(p.x-melPos.x,p.z-melPos.z)
   bow.position.set(.26,1.15,.22);bow.rotation.set(0,Math.PI/2,Math.PI/2)
  }
  placeActor(mel,{x:melPos.x,z:melPos.z,vx:0,vz:0,dir:mel.g.rotation.y},dt)

  // Alarm bell rope & bell drop animation
  const bellCut=!!(c.bellCut||c.stage>=14)
  bellRope.visible=!bellCut
  const targetBellY=bellCut?height(bellAnchor.x,bellAnchor.z)+.28:bellHangY
  bellGroup.position.y+=(targetBellY-bellGroup.position.y)*Math.min(1,dt*7)
  bellGroup.rotation.z=bellCut?1.15:.08*Math.sin(time*2.6)

  const bellShotAge=c.bellShotAt?(Date.now()-c.bellShotAt)/1000:99
  if(bellShotAge>=0&&bellShotAge<0.55){
   const t=Math.min(1,bellShotAge/.36)
   arrow.visible=true
   arrow.position.set(
    melPos.x+(bellAnchor.x-melPos.x)*t,
    height(melPos.x,melPos.z)+1.45+(bellAnchor.y-.4-(height(melPos.x,melPos.z)+1.45))*t+Math.sin(t*Math.PI)*.4,
    melPos.z+(bellAnchor.z-melPos.z)*t
   )
   arrow.lookAt(bellAnchor)
  }else arrow.visible=false

  // Grokthar, Goblin Raider (mini-boss)
  const gFoe=foes.find(f=>f.isGrokthar&&f.hp>0)
  if(gFoe&&Math.hypot(p.x-gFoe.x,p.z-gFoe.z)<44){
   grokthar.g.visible=true
   placeActor(grokthar,gFoe,dt)
   grokthar.g.rotation.x=gFoe.wind>0?-.24:gFoe.swing>0?.28:0
   grokthar.g.rotation.z=gFoe.wind>0?Math.sin(time*24)*.12:0
   bossRing.visible=isSquire&&(gFoe.wind>0||gFoe.swing>0)
   if(bossRing.visible)atGround(bossRing,gFoe.x,gFoe.z,.12)
  }else{
   grokthar.g.visible=false
   bossRing.visible=false
  }

  for(let i=0;i<raiders.length;i++){
   const rf=foes.find(f=>f.id===i&&f.hp>0)
   raiders[i].g.visible=!!rf
   if(!rf)continue
   placeActor(raiders[i],rf,dt)
   raiders[i].g.rotation.z=rf.wind>0?Math.sin(time*22)*.14:0
  }

  // Charli stands cleanly on her Sawmill Gatehouse front porch (-7.55, 595.45) at exact porch height!
  charli.g.visible=Math.hypot(p.x-charliPos.x,p.z-charliPos.z)<44
  if(charli.g.visible){
   at(charli.g,charliPos.x,charliPos.z)
   charli.g.rotation.y=Math.atan2(p.x-charliPos.x,p.z-charliPos.z)
  }

  ledgerGlow.visible=c.stage===15
  if(ledgerGlow.visible){
   ledgerGlow.position.y=height(10.5,556)+1.45+Math.sin(time*4)*.16
   ledgerGlow.rotation.y=time*2
  }

  ring.visible=!!(isSquire&&goal&&goal.z>=460)
  if(ring.visible){
   at(ring,goal.x,goal.z,.12)
   const sc=1+.12*Math.sin(time*5);ring.scale.set(sc,sc,1)
  }

  // Camera follow (tracks smooth floor elevation; lifts cleanly overhead inside Gatehouse so walls never occlude the Ledger Room!)
  const yaw=rig.yaw,zoom=rig.zoom,py=surfaceY(p.x,p.z)
  const inGH=gatehouseDoor.isHeroInside(p.x,p.z)
  const camDist=inGH?5.2:8.8*zoom,camH=inGH?6.8:4.6*zoom
  const desired=V(p.x+Math.sin(yaw)*camDist,py+camH,p.z+Math.cos(yaw)*camDist)
  camera.position.lerp(desired,Math.min(1,dt*8||1))
  if(shake>0){camera.position.x+=(Math.random()-.5)*shake*.35;camera.position.y+=(Math.random()-.5)*shake*.25}
  look.lerp(V(p.x,py+1.55,p.z),Math.min(1,dt*10||1))
  camera.lookAt(look)

  updateInstPools(p.x,p.z,36)
  updateBHPerimeter.update(p.x,p.z)

  // 1-draw-call directional cast shadow pool
  let cSh=0
  const pushShadow=(x,z,sx,sz)=>{
   if(cSh>=MAX_SH)return
   const ox=x+SUN_SHADOW_DIR.x*(sz*.22),oz=z+SUN_SHADOW_DIR.z*(sz*.22)
   castDummy.position.set(ox,surfaceY(x,z)+0.055,oz)
   castDummy.rotation.set(0,SUN_SHADOW_YAW,0)
   castDummy.scale.set(sx,1,sz)
   castDummy.updateMatrix()
   castShadowMesh.setMatrixAt(cSh++,castDummy.matrix)
  }
  pushShadow(p.x,p.z,1.9,2.8)
  pushShadow(melPos.x,melPos.z,1.8,2.6)
  if(grokthar.g.visible)pushShadow(grokthar.g.position.x,grokthar.g.position.z,3.1,4.4)
  if(charli.g.visible)pushShadow(charliPos.x,charliPos.z,1.8,2.6)
  for(const r of raiders)if(r.g.visible)pushShadow(r.g.position.x,r.g.position.z,1.8,2.6)
  for(const st of staticShadowItems){
   const dx=st.x-p.x,dz=st.z-p.z
   if(dx*dx+dz*dz>1024)continue
   pushShadow(st.x,st.z,st.sx,st.sz)
  }
  castShadowMesh.count=cSh;castShadowMesh.instanceMatrix.needsUpdate=true
  renderer.render(scene,camera);window.__7kRenderer=renderer
 }

 function projection(o,y){
  const v=V(o.x,surfaceY(o.x,o.z)+y,o.z).project(camera)
  return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2,v.z<1]
 }

 function unload(){
  for(const wall of bhWalls){const i=blocks.indexOf(wall);if(i>=0)blocks.splice(i,1)}
  const geometries=new Set(),materials=new Set(),textures=new Set()
  scene.traverse(o=>{
   if(o.geometry)geometries.add(o.geometry)
   if(o.material)for(const m of [].concat(o.material))materials.add(m)
   o.skeleton?.dispose();o.dispose?.()
  })
  for(const m of materials){
   for(const v of Object.values(m))if(v?.isTexture)textures.add(v)
   m.dispose()
  }
  for(const t of textures)t.dispose()
  for(const g of geometries)g.dispose()
  scene.clear();groundTex.dispose();roadTex.dispose()
 }
 return {key:'brokenhills',names,renderer,doors:[gatehouseDoor],render,projection,burst,unload,setHero,get lead(){return lead},heroWeapon,get heroGear(){return heroGear}}
}
