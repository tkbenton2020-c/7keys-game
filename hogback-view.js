import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/addons/BufferGeometryUtils.js'
import {asset,actor,makeInstancedPool} from './view.js'
import {quadruped} from './wolf.js'
import {height,dist,obstacle,blocks} from './land.js'
import {findCache} from './loot.js'
import {hogbackTerrainDetail,createCastShadowTexture,SUN_SHADOW_YAW,SUN_SHADOW_DIR} from './world_detail.js'
import {rig} from './life.js'
import {buildPerimeter} from './perimeter.js'
import {createHeroWeapon,createSecretProp} from './weapon3d.js'
import {createHeroGear} from './gear3d.js'

export const mainPath=[
 [0,242],[0,260],[-2,274],[2,294],[2.4,309.2],[-1,328],[-5,344],[-6.5,356],
 [-2,374],[5,388],[9,400],[11,420],[12,440]
]
const branch=[[2,294],[12,312],[21,334],[20,346]]
const V=(...a)=>new T.Vector3(...a)
const at=(g,x,z,y=0)=>{g.position.set(x,height(x,z)+y,z);return g}
const pathDistance=(x,z,route)=>{
 let best=Infinity
 for(let i=1;i<route.length;i++){
  const [a,b]=route[i-1],[c,d]=route[i],u=c-a,v=d-b
  const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)))
  best=Math.min(best,Math.hypot(x-a-u*t,z-b-v*t))
 }
 return best
}


// Upgraded Hogback Road instanced tree templates (1 draw call each, natural tapered multi-tier pines & layered canopy oaks)
function paintTreeGeo(geo, hex, tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, jitter = 0, seedInit = 13) {
 const g = geo.index ? geo.toNonIndexed() : geo.clone()
 g.deleteAttribute('uv')
 const pos = g.attributes.position
 let sd = seedInit
 const jr = () => ((sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296 - 0.5)
 if (jitter > 0) {
  for (let i = 0; i < pos.count; i++) {
   const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i)
   const h = Math.sin(vx * 7.3 + vy * 5.1 + vz * 6.7)
   const d = 1 + h * jitter + jr() * jitter * 0.35
   pos.setXYZ(i, vx * d, vy * (1 + h * jitter * 0.4), vz * d)
  }
  g.computeVertexNormals()
 }
 const m = new T.Matrix4()
 m.compose(new T.Vector3(tx, ty, tz), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz))
 g.applyMatrix4(m)
 const baseCol = new T.Color(hex)
 const col = new Float32Array(pos.count * 3)
 for (let i = 0; i < pos.count; i++) {
  const shade = 0.88 + Math.min(0.24, Math.max(0, (pos.getY(i) / 8.0) * 0.24))
  col[i * 3] = Math.min(1, baseCol.r * shade)
  col[i * 3 + 1] = Math.min(1, baseCol.g * shade)
  col[i * 3 + 2] = Math.min(1, baseCol.b * shade)
 }
 g.setAttribute('color', new T.BufferAttribute(col, 3))
 return g
}

function buildPineTemplate() {
 const parts = []
 // Tapered bark trunk with root flare
 parts.push(paintTreeGeo(new T.CylinderGeometry(0.11, 0.24, 3.2, 7), 0x4d3421, 0, 1.6, 0, 0, 0, 0, 1, 1, 1, 0.04, 17))
 parts.push(paintTreeGeo(new T.CylinderGeometry(0.05, 0.13, 3.6, 6), 0x573b26, 0, 4.4, 0, 0, 0, 0, 1, 1, 1, 0.03, 19))
 // 5 layered overlapping organically ruffled pine bough tiers (no blocky single cones)
 const tiers = [
  [2.35, 1.72, 1.65, 0x1e3c24, 0.0],
  [3.45, 1.44, 1.55, 0x264a2a, 0.55],
  [4.48, 1.15, 1.42, 0x2f5930, 1.15],
  [5.42, 0.84, 1.25, 0x396836, 1.80],
  [6.28, 0.50, 1.05, 0x47793d, 2.45]
 ]
 for (let i = 0; i < tiers.length; i++) {
  const [y, r, h, hex, rot] = tiers[i]
  parts.push(paintTreeGeo(new T.ConeGeometry(r, h, 9, 2), hex, 0, y, 0, 0, rot, 0, 1, 1, 1, 0.14, 31 + i * 13))
 }
 const geo = mergeGeometries(parts)
 const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.90, metalness: 0.0, flatShading: true })
 const mesh = new T.Mesh(geo, mat)
 const grp = new T.Group(); grp.add(mesh)
 return grp
}

function buildOakTemplate() {
 const parts = []
 // Gnarled tapering trunk + root flare + 3 forked main branches
 parts.push(paintTreeGeo(new T.CylinderGeometry(0.24, 0.38, 2.6, 7), 0x523723, 0, 1.3, 0, 0, 0, 0.04, 1, 1, 1, 0.06, 41))
 parts.push(paintTreeGeo(new T.CylinderGeometry(0.11, 0.21, 1.7, 6), 0x5a3e28, -0.52, 2.75, 0.22, 0.18, 0, 0.58, 1, 1, 1, 0.04, 43))
 parts.push(paintTreeGeo(new T.CylinderGeometry(0.10, 0.19, 1.6, 6), 0x563a25, 0.54, 2.82, -0.20, -0.16, 0, -0.55, 1, 1, 1, 0.04, 47))
 parts.push(paintTreeGeo(new T.CylinderGeometry(0.09, 0.17, 1.5, 6), 0x503521, 0.08, 2.95, 0.45, 0.52, 0, -0.12, 1, 1, 1, 0.04, 53))
 // 9 sculpted layered asymmetric canopy clusters (deep shadow underside -> warm sunlit olive crown)
 const puffs = [
  [0.0, 4.35, 0.0, 1.48, 0.78, 0x3b632c],
  [-1.08, 3.85, 0.45, 1.18, 0.74, 0x335826],
  [1.12, 3.92, -0.35, 1.22, 0.75, 0x436d30],
  [0.25, 3.78, 1.08, 1.08, 0.72, 0x3a612b],
  [-0.35, 3.82, -1.02, 1.10, 0.74, 0x2f5123],
  [-0.65, 4.85, -0.32, 1.02, 0.76, 0x527d35],
  [0.68, 4.92, 0.36, 1.05, 0.78, 0x5a8639],
  [0.05, 5.38, -0.05, 0.92, 0.75, 0x67933e],
  [-1.35, 3.55, -0.45, 0.85, 0.72, 0x2d4e22]
 ]
 for (let i = 0; i < puffs.length; i++) {
  const [px, py, pz, r, sy, hex] = puffs[i]
  parts.push(paintTreeGeo(new T.IcosahedronGeometry(r, 1), hex, px, py, pz, 0, i * 0.7, 0, 1.05, sy, 1.0, 0.13, 61 + i * 17))
 }
 const geo = mergeGeometries(parts)
 const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.0, flatShading: true })
 const mesh = new T.Mesh(geo, mat)
 const grp = new T.Group(); grp.add(mesh)
 return grp
}

// Skinny white-barked birch tree so giant Travis hilariously bulges out behind it
function buildSkinnyBirch(scene,x,z){
 const g=new T.Group()
 const bark=new T.MeshStandardMaterial({color:0xf2efe6,roughness:.88})
 const stripe=new T.MeshStandardMaterial({color:0x302d28,roughness:.95})
 const leaf=new T.MeshStandardMaterial({color:0x95b85c,roughness:.9})
 const trunk=new T.Mesh(new T.CylinderGeometry(.095,.135,5.2,9),bark)
 trunk.position.y=2.6;g.add(trunk)
 for(let i=0;i<7;i++){
  const band=new T.Mesh(new T.CylinderGeometry(.105+i*.004,.105+i*.004,.07,8),stripe)
  band.position.y=.55+i*.6;g.add(band)
 }
 for(const [bx,by,bz,r] of [[0,5.0,0,.95],[-.45,4.55,.25,.68],[.42,4.65,-.2,.72],[0,5.55,.1,.62]]){
  const puff=new T.Mesh(new T.IcosahedronGeometry(r,1),leaf)
  puff.position.set(bx,by,bz);puff.scale.y=.78;g.add(puff)
 }
 at(g,x,z,-.05);scene.add(g)
 return g
}


function makeCanvasTex(size,drawFn,rx=1,ry=1){
 const c=document.createElement('canvas');c.width=c.height=size
 drawFn(c.getContext('2d'),size)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(rx,ry);tex.anisotropy=4
 return tex
}
function makeHogbackGrassTex(){
 return makeCanvasTex(256,(ctx,s)=>{
  let sd=3109;const r=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967296)
  ctx.fillStyle='#4f6d34';ctx.fillRect(0,0,s,s)
  for(let i=0;i<560;i++){
   const x=r()*s,y=r()*s,rad=6+r()*20,p=r()
   ctx.fillStyle=p<.36?'rgba(116,144,64,0.24)':p<.7?'rgba(52,82,36,0.25)':'rgba(138,112,62,0.18)'
   for(const ox of [-s,0,s])for(const oy of [-s,0,s]){
    if(x+ox<-rad||x+ox>s+rad||y+oy<-rad||y+oy>s+rad)continue
    ctx.beginPath();ctx.arc(x+ox,y+oy,rad,0,6.28);ctx.fill()
   }
  }
  for(let i=0;i<780;i++){
   const x=r()*s,y=r()*s,len=4+r()*7,ang=-Math.PI/2+(r()-.5)*1.25
   ctx.strokeStyle=r()>.42?'rgba(176,202,96,0.52)':'rgba(34,58,22,0.58)'
   ctx.lineWidth=1+r()
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(ang)*len,y+Math.sin(ang)*len);ctx.stroke()
  }
  for(let i=0;i<160;i++){
   ctx.fillStyle=r()>.65?'rgba(232,216,136,0.5)':'rgba(148,104,54,0.45)'
   ctx.beginPath();ctx.arc(r()*s,r()*s,1+r()*1.8,0,6.28);ctx.fill()
  }
 },24,58)
}
function makeHogbackRoadTex(){
 return makeCanvasTex(256,(ctx,s)=>{
  let sd=6421;const r=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967296)
  const g=ctx.createLinearGradient(0,0,s,0)
  g.addColorStop(0,'#5d683b');g.addColorStop(.12,'#9c7b52');g.addColorStop(.30,'#7e5f3d')
  g.addColorStop(.50,'#a68459');g.addColorStop(.70,'#7e5f3d');g.addColorStop(.88,'#9c7b52');g.addColorStop(1,'#5d683b')
  ctx.fillStyle=g;ctx.fillRect(0,0,s,s)
  ctx.fillStyle='rgba(52,36,20,0.28)'
  ctx.fillRect(s*.24,0,s*.11,s);ctx.fillRect(s*.65,0,s*.11,s)
  for(let i=0;i<600;i++){
   const x=r()*s,y=r()*s,rx=1.1+r()*2.6,ry=rx*(.55+r()*.45)
   ctx.fillStyle=r()>.45?'rgba(216,196,158,0.54)':'rgba(54,38,24,0.52)'
   ctx.beginPath();ctx.ellipse(x,y,rx,ry,r()*3.14,0,6.28);ctx.fill()
  }
 },1,1)
}
function buildRoadTuftGeo(){
 const geos=[],c0=new T.Color(0x365224),c1=new T.Color(0xa6c45c)
 const blades=[[0,0,0,0.06,0.56,0.12],[0.09,0.06,0.9,0.05,0.46,0.22],[-0.08,0.05,1.8,0.05,0.50,-0.18],[0.06,-0.08,2.7,0.05,0.44,0.24],[-0.07,-0.07,3.7,0.05,0.48,-0.20]]
 for(const [bx,bz,ry,w,h,lean] of blades){
  const g=new T.ConeGeometry(w,h,3,1).toNonIndexed();g.deleteAttribute('uv')
  const m=new T.Matrix4()
  m.compose(new T.Vector3(bx,h/2,bz),new T.Quaternion().setFromEuler(new T.Euler(lean,ry,0)),new T.Vector3(1,1,1))
  g.applyMatrix4(m)
  const pos=g.attributes.position,col=new Float32Array(pos.count*3)
  for(let i=0;i<pos.count;i++){const t=Math.max(0,Math.min(1,pos.getY(i)/h));col[i*3]=c0.r+(c1.r-c0.r)*t;col[i*3+1]=c0.g+(c1.g-c0.g)*t;col[i*3+2]=c0.b+(c1.b-c0.b)*t}
  g.setAttribute('color',new T.BufferAttribute(col,3));geos.push(g)
 }
 const merged=mergeGeometries(geos,false);geos.forEach(g=>g.dispose());return merged
}
function addRoadMilestonesAndLanterns(scene,addWall){
 const geos=[]
 const push=(raw,hex,x,y,z,rx=0,ry=0,rz=0)=>{
  const g=raw.index?raw.toNonIndexed():raw.clone();g.deleteAttribute('uv')
  const m=new T.Matrix4();m.compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1));g.applyMatrix4(m)
  const c=new T.Color(hex),n=g.attributes.position.count,arr=new Float32Array(n*3)
  for(let i=0;i<n;i++){arr[i*3]=c.r;arr[i*3+1]=c.g;arr[i*3+2]=c.b}
  g.setAttribute('color',new T.BufferAttribute(arr,3));geos.push(g);raw.dispose()
 }
 const glowGeos=[]
 for(const [lx,lz,ry] of [[3.4,256,-0.2],[-3.6,304,0.3],[-2.2,349,0.2],[6.4,394,-0.3],[15.2,434,-0.2]]){
  const ly=height(lx,lz)
  // Weathered carved stone milestone + timber trail lantern post
  push(new T.BoxGeometry(0.42,0.85,0.28),0x7c786e,lx+0.68,ly+0.42,lz,0,ry,0.04)
  push(new T.CylinderGeometry(0.08,0.11,2.75,6),0x52351e,lx,ly+1.35,lz)
  push(new T.BoxGeometry(0.75,0.10,0.10),0x52351e,lx-0.30,ly+2.58,lz,0,ry,0)
  push(new T.BoxGeometry(0.24,0.34,0.24),0x2c2b29,lx-0.58,ly+2.30,lz)
  push(new T.BoxGeometry(0.18,0.22,0.18),0xffd87a,lx-0.58,ly+2.28,lz)
  addWall(lx,lz,0.38)
  const q=new T.PlaneGeometry(1.5,1.5);q.translate(lx-0.58,ly+2.28,lz);glowGeos.push(q)
 }
 const merged=mergeGeometries(geos,false);geos.forEach(g=>g.dispose())
 scene.add(new T.Mesh(merged,new T.MeshStandardMaterial({vertexColors:true,roughness:.86})))
 const glowTex=makeCanvasTex(64,ctx=>{
  const h=ctx.createRadialGradient(32,32,4,32,32,32);h.addColorStop(0,'#ffcf7aa8');h.addColorStop(1,'#ffcf7a00')
  ctx.fillStyle=h;ctx.fillRect(0,0,64,64)
 })
 const gm=mergeGeometries(glowGeos,false);glowGeos.forEach(g=>g.dispose())
 scene.add(new T.Mesh(gm,new T.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.78,side:T.DoubleSide})))
}

export async function createRoad(canvas,hero,progress,key,previous){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.1,118)
 const renderer=previous?.isWebGLRenderer?previous:new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 scene.background=new T.Color(0xc4d8d0);scene.fog=new T.FogExp2(0xc4d8d0,.0088)
 scene.add(new T.HemisphereLight(0xe6f2ff,0x3b4e2e,1.04))
 const sun=new T.DirectionalLight(0xffe0a4,3.1);sun.position.set(-20,30,15);scene.add(sun)
 const other=hero==='male'?'female':'male'

 const names=[
  hero,other,'mel_villager','goblin_scavenger','timberfang_wolf',
  'fern_02','shrub_02','mossy_boulder',
  'supply_cart','prop_crates_stacked','barrel_crate_cluster','storage_chest',
  'wooden_signpost','timber_fence','tree_stump_logs','campfire_stones','hunting_bow','travis_ogre'
 ]
 const sources={};let loaded=0
 await Promise.all(names.map(async n=>{const g=await asset(n);const box=new T.Box3().setFromObject(g.scene);sources[n]={...g,box,size:box.getSize(new T.Vector3())};progress(++loaded,names.length)}))
 for(const [tn,fn] of [['hogback_pine',buildPineTemplate],['hogback_oak',buildOakTemplate]]){const sc=fn();const box=new T.Box3().setFromObject(sc);sources[tn]={scene:sc,box,size:box.getSize(new T.Vector3())}}

 const groundTex=makeHogbackGrassTex()
 const dirtTex=makeHogbackRoadTex()
 const grass=groundTex,dirt=dirtTex

 // Expanded 84x216m terrain covering z: 234..450
 const terrain=new T.PlaneGeometry(84,216,32,64);terrain.rotateX(-Math.PI/2);terrain.translate(0,0,342)
 const attr=terrain.attributes.position
 for(let i=0;i<attr.count;i++)attr.setY(i,height(attr.getX(i),attr.getZ(i)))
 terrain.computeVertexNormals()
 scene.add(new T.Mesh(terrain,new T.MeshStandardMaterial({map:groundTex,roughness:.95,metalness:0})))

 const strip=(route,width,step)=>{
  const pos=[],uv=[],idx=[];let d=0
  for(let i=1;i<route.length;i++){
   const [a,b]=route[i-1],[c,e]=route[i],L=Math.hypot(c-a,e-b),nx=(b-e)/L*width,nz=(c-a)/L*width,n=Math.max(2,Math.ceil(L/step))
   for(let k=0;k<=n;k++){
    const t=k/n,x=a+(c-a)*t,z=b+(e-b)*t,base=pos.length/3
    pos.push(x-nx,height(x-nx,z)+.065,z-nz,x+nx,height(x+nx,z)+.065,z+nz)
    uv.push(0,(d+L*t)/3.6,1,(d+L*t)/3.6)
    if(k)idx.push(base-2,base-1,base,base-1,base+1,base)
   }
   d+=L
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  return new T.Mesh(g,new T.MeshStandardMaterial({map:dirtTex,roughness:.96,metalness:0,color:0xffffff}))
 }
 scene.add(strip(mainPath,2.45,2.2),strip(branch,1.25,2.2))

 const roadWalls=[]
 const addWall=(x,z,w,d=w)=>{const b=obstacle(x,z,w,d);roadWalls.push(b);return b}
 const staticShadowItems=[]
 const breakableMeshes=[]
 const prop=(name,x,z,w,yaw=0,wall=0,y=0)=>{
  const g=sources[name].scene.clone()
  g.scale.setScalar(w/Math.max(1e-3,sources[name].size.x))
  at(g,x,z,y-sources[name].box.min.y*g.scale.y);g.rotation.y=yaw;scene.add(g)
  const cache=(name==='barrel_crate_cluster'||name==='prop_crates_stacked')?findCache(x,z):null
  if(cache){
   breakableMeshes.push({mesh:g,cache})
  }else if(wall){
   addWall(x,z,wall)
  }
  if(w>=1.2&&!cache)staticShadowItems.push({x,z,sx:w*1.15,sz:w*1.55})
  return g
 }
 const instBuckets=new Map()
 const addInst=(name,x,z,w,yaw=0,wall=0,y=0)=>{
  let list=instBuckets.get(name)
  if(!list){list=[];instBuckets.set(name,list)}
  list.push({x,z,w,yaw})
  if(wall)addWall(x,z,wall)
  if(name==='hogback_pine'||name==='hogback_oak'||name==='mossy_boulder')staticShadowItems.push({x,z,sx:w*.85,sz:w*1.15})
 }

 // 1. North Entrance & Ambush Trail (z: 248..284)
 prop('wooden_signpost',3.6,252,1.2,-.35,.35)
 prop('prop_crates_stacked',-5.2,272,2.1,.45,1.4)
 prop('barrel_crate_cluster',1.8,275.5,1.7,-.6,1.1)
 prop('prop_crates_stacked',-4.6,277.2,1.5,1.1,.95)
 prop('tree_stump_logs',-7.8,284,2.0,.25,1.1)

 // 2. Skinny White Birch Bend (z: 309.5) — Travis crouches/hides tightly behind the skinny birch & roadside brush!
 const birchX=2.85,birchZ=309.5
 buildSkinnyBirch(scene,birchX,birchZ)
 addWall(birchX,birchZ,.48)
 staticShadowItems.push({x:birchX,z:birchZ,sx:1.5,sz:2.6})
 // Natural low cover bushes, mossy boulder & ferns flanking the birch base (instanced, 0 extra draw calls)
 addInst('shrub_02',birchX-.95,birchZ+.18,2.55,.4)
 addInst('shrub_02',birchX+.98,birchZ+.24,2.65,2.1)
 addInst('mossy_boulder',birchX+1.75,birchZ+.85,1.75,.8,.75)
 addInst('fern_02',birchX-.45,birchZ-.28,1.75,1.2)
 addInst('fern_02',birchX+.52,birchZ-.22,1.65,4.1)
 prop('tree_stump_logs',-4.2,306.5,1.9,.7,1.0)
 prop('barrel_crate_cluster',-5.5,313,1.5,.2,.9)

 // 3. Rebuilt Hanging Caravan Wagon Rescue (z: 356, west ravine rim!)
 // Real 3D gnarled oak overhanging the ravine rim + tilted supply cart + taut snag rope + visible timber wheel chock
 const cartX=-10.2,cartZ=356.0
 const cart=prop('supply_cart',cartX,cartZ,4.3,.32,2.5,.22)
 cart.rotation.z=-.34
 const oakX=-6.6,oakZ=352.0
 prop('hogback_oak',oakX,oakZ,7.4,.65,1.2)
 prop('prop_crates_stacked',-3.4,358.8,1.8,-.4,1.1)
 prop('barrel_crate_cluster',-1.8,351.8,1.5,.8,.9)

 // Taut snag rope: from the wagon's rear frame up to the overhanging oak limb
 const ropeMat=new T.MeshStandardMaterial({color:0xd8b16a,roughness:.92})
 const ropeSeg=(a,b)=>{
  const dir=b.clone().sub(a),len=dir.length()
  const m=new T.Mesh(new T.CylinderGeometry(.042,.042,len,6),ropeMat)
  m.position.copy(a).add(b).multiplyScalar(.5)
  m.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize())
  return m
 }
 const ropeA=V(cartX+.5,height(cartX,cartZ)+1.55,cartZ-.2)
 const ropeSnag=V(oakX-1.4,height(oakX,oakZ)+4.15,oakZ+1.35)
 const ropeTail=V(oakX-.3,height(oakX,oakZ)+1.8,oakZ+.4)
 const rope=new T.Group()
 rope.add(ropeSeg(ropeA,ropeSnag))
 rope.add(ropeSeg(ropeSnag,ropeTail))
 scene.add(rope)

 // Heavy timber wheel chock visibly wedged under the rear wheel once braced (stage >= 9)
 const wedge=new T.Mesh(new T.BoxGeometry(.95,.36,.48),new T.MeshStandardMaterial({color:0x8a582e,roughness:.88}))
 at(wedge,cartX+1.55,cartZ+.95,.18);wedge.rotation.y=.32;wedge.rotation.z=-.18;wedge.visible=false;scene.add(wedge)

 // 4. Hidden Eastern Camp (branch off z: 334) + Split Rock Caravan Cache (z: 400) + South Approach (z: 432)
 prop('campfire_stones',20.5,335.5,1.55,0,.85)
 prop('storage_chest',22.2,334.2,1.5,.7,.9)
 prop('tree_stump_logs',18.2,337.2,1.8,.9,.95)
 prop('mossy_boulder',11.6,401.2,3.4,.5,1.9)
 prop('storage_chest',9.0,400.0,1.4,.35)
 prop('prop_crates_stacked',6.2,403.5,1.7,.8,1.0)
 prop('wooden_signpost',15.6,431,1.2,.25,.35)
 prop('barrel_crate_cluster',7.5,428,1.6,.4,1.0)

 // Mel's wooden stool for Travis's comedy payoff
 const stool=new T.Group(),wood=new T.MeshStandardMaterial({color:0x7e4f2a,roughness:.9})
 stool.add(new T.Mesh(new T.CylinderGeometry(.32,.32,.08,10),wood))
 for(let i=0;i<3;i++){
  const leg=new T.Mesh(new T.CylinderGeometry(.04,.04,.46,6),wood)
  leg.position.set(Math.cos(i*2.09)*.18,-.23,Math.sin(i*2.09)*.18);stool.add(leg)
 }
 stool.visible=false;scene.add(stool)

 // Visible flying arrow when Mel shoots the snag rope
 const arrow=new T.Group()
 const shaft=new T.Mesh(new T.CylinderGeometry(.022,.022,.92,6),new T.MeshBasicMaterial({color:0xe8c488}))
 shaft.rotation.x=Math.PI/2;arrow.add(shaft)
 const fletch=new T.Mesh(new T.ConeGeometry(.075,.18,4),new T.MeshBasicMaterial({color:0xff7b42}))
 fletch.rotation.x=-Math.PI/2;fletch.position.z=-.44;arrow.add(fletch)
 arrow.visible=false;scene.add(arrow)

 // Trees, boulders, shrubs & ferns along the 200m pass (instanced for minimal draw calls!)
 let seed=733
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(let i=0;i<260;i++){
  const x=rnd()*66-33,z=245+rnd()*192
  if(pathDistance(x,z,mainPath)<4.4||pathDistance(x,z,branch)<3.2)continue
  if(Math.hypot(x-birchX,z-birchZ)<4.5||Math.hypot(x-cartX,z-cartZ)<7.5)continue
  const kind=rnd()<.48?'hogback_pine':rnd()<.72?'hogback_oak':rnd()<.88?'mossy_boulder':rnd()<.94?'shrub_02':'fern_02'
  const w=kind==='hogback_pine'?4.4+rnd()*3.4:kind==='hogback_oak'?5.4+rnd()*3.8:kind==='mossy_boulder'?1.6+rnd()*1.9:.85+rnd()*.95
  addInst(kind,x,z,w,rnd()*6.28,kind==='mossy_boulder'?w*.48:kind==='hogback_pine'||kind==='hogback_oak'?.7:0)
 }
 for(let i=0;i<5;i++){
  addInst('timber_fence',-11.2,344+i*3.2,3.0,Math.PI/2,.42)
 }
 // Roadside weathered stone milestones & warm trail lantern posts (2 draw calls total!)
 addRoadMilestonesAndLanterns(scene,addWall)
 // 1-draw-call Instanced roadside grass & fern tufts framing the woodland pass
 const tuftGeo=buildRoadTuftGeo(),tuftMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide})
 const tuftDummy=new T.Object3D(),tuftList=[]
 for(let i=0;i<260;i++){
  const x=rnd()*60-30,z=245+rnd()*192
  const pd=pathDistance(x,z,mainPath)
  if(pd<2.55||pathDistance(x,z,branch)<1.7)continue
  tuftList.push({x,z,ry:rnd()*6.28,s:0.85+rnd()*0.85})
 }
 const tuftMesh=new T.InstancedMesh(tuftGeo,tuftMat,tuftList.length)
 for(let i=0;i<tuftList.length;i++){
  const it=tuftList[i];tuftDummy.position.set(it.x,height(it.x,it.z)-0.04,it.z)
  tuftDummy.rotation.set(0,it.ry,0);tuftDummy.scale.set(it.s,it.s*(0.85+(i%3)*0.18),it.s)
  tuftDummy.updateMatrix();tuftMesh.setMatrixAt(i,tuftDummy.matrix)
 }
 tuftMesh.instanceMatrix.needsUpdate=true;scene.add(tuftMesh)

 const instPools=[]
 for(const [name,list] of instBuckets){
  const pool=makeInstancedPool(scene,name,sources[name].scene,list,-0.08)
  instPools.push(pool)
 }
 const updateRoadPerimeter=await buildPerimeter(scene,'hogback')

 // Actors: Hero, Mel (with real hunting_bow), Freed Human Warrior, Travis the Ogre, Goblin Scouts + Timberfang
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
  if(lead!==entry.actor){
   lead.g.visible=false
   lead=entry.actor;heroGear=entry.gear
  }
  lead.g.visible=true
 }
 createSecretProp(scene,-22,332,height(-22,332),{yaw:Math.PI*.5})
 const mel=actor(sources.mel_villager,1.72,false)
 const guard=actor(sources[other],1.78,false)
 const ogre=actor(sources.travis_ogre,2.78,false)
 ogre.g.scale.multiplyScalar(1.08)
 const ogreBaseScale=ogre.g.scale.x
 // Lightweight wooden splinter burst pool for smashing Hogback breakables
 const splinters=[],splinterGeo=new T.BoxGeometry(.22,.08,.08),splinterMat=new T.MeshLambertMaterial({color:0x9b6b3e})
 for(let i=0;i<10;i++){const m=new T.Mesh(splinterGeo,splinterMat);m.visible=false;scene.add(m);splinters.push({m,vx:0,vy:0,vz:0,t:0})}
 function burst(a){
  for(const sp of splinters){
   sp.m.visible=true;sp.m.position.set(a.x,height(a.x,a.z)+.55,a.z)
   const ang=Math.random()*6.28,spd=2.2+Math.random()*3.2
   sp.vx=Math.cos(ang)*spd;sp.vy=2.6+Math.random()*2.8;sp.vz=Math.sin(ang)*spd;sp.t=.58
  }
 }
 mel.g.visible=(activeHeroKey!=='mel_playable');scene.add(lead.g,mel.g,guard.g,ogre.g)

 const bow=sources.hunting_bow.scene.clone()
 bow.scale.setScalar(.92/Math.max(1e-3,sources.hunting_bow.size.x,sources.hunting_bow.size.y,sources.hunting_bow.size.z))
 bow.rotation.set(0,Math.PI/2,Math.PI/2)
 mel.g.add(bow);bow.position.set(.26,1.15,.22)

 // Squire-only subtle clue marker (NEVER shown on Normal/Warrior/Hero per standing rule)
 const ring=new T.Mesh(new T.RingGeometry(.55,.8,24),new T.MeshBasicMaterial({color:0xffd86b,side:T.DoubleSide,transparent:true,opacity:.7}))
 ring.rotation.x=-Math.PI/2;scene.add(ring)

 const enemies=[0,1,2,3].map(i=>i>=2?quadruped(sources.timberfang_wolf,i===3?2.05:1.65):actor(sources.goblin_scavenger,1.25))
 enemies[3].g.traverse(ch=>{if(ch.isMesh&&ch.material){ch.material=ch.material.clone();ch.material.color.multiplyScalar(.55)}})
 for(const a of enemies){a.g.visible=false;scene.add(a.g)}

 // Road terrain detail + 1-draw-call directional cast shadow pool
 hogbackTerrainDetail(scene,mainPath,branch,height)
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
 let time=0,look=V(0,1.5,248),melPos={x:-1.5,z:245}
 function placeActor(a,o,dt,wielding=false){
  at(a.g,o.x,o.z,o.dash>0?.12:0)
  if(o.dir!==undefined)a.g.rotation.y=o.dir
  const moving=!!o.moving
  if(a.gait){
   const ready=o.wind>0&&o.windTime>0?1-o.wind/o.windTime:0
   const st=o.swing>0?Math.max(.01,Math.min(1,(.56-o.swing)/.24)):0
   a.gait({moving,wind:o.wind>0?ready:0,attack:st,dt})
  }else if(a.play){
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

  // Hero & Mel companion follow / bow aiming
  const heroWielding=Boolean(p.weaponTime>0||p.swing>0||p.guard>0||foes.some(e=>e.hp>0&&dist(e,p)<12))
  placeActor(lead,p,dt,heroWielding)
  heroWeapon.update(lead,p,dt,s.gear?.hand||'stick',height(p.x,p.z),heroWielding,s.gear?.offhand||null)
  heroGear.update(s.gear,{hasBow:Boolean(s.chapter1?.mel)})
  if(c.active==='mel'&&c.stage===9){
   // Mel steps up in front of the oak with her Ranger's Bow aimed up at the snag rope
   melPos.x=-5.2;melPos.z=354.5
   mel.g.rotation.y=Math.atan2(ropeSnag.x-melPos.x,ropeSnag.z-melPos.z)
   bow.position.set(.2,1.32,.46);bow.rotation.set(-.45,Math.PI/2,Math.PI/2)
  }else{
   const tx=p.x-Math.sin(p.dir||0)*1.9+Math.cos(p.dir||0)*.9
   const tz=p.z-Math.cos(p.dir||0)*1.9-Math.sin(p.dir||0)*.9
   melPos.x+=(tx-melPos.x)*Math.min(1,dt*4.5);melPos.z+=(tz-melPos.z)*Math.min(1,dt*4.5)
   mel.g.rotation.y=Math.atan2(p.x-melPos.x,p.z-melPos.z)
   bow.position.set(.26,1.15,.22);bow.rotation.set(0,Math.PI/2,Math.PI/2)
  }
  placeActor(mel,{x:melPos.x,z:melPos.z,vx:0,vz:0,dir:mel.g.rotation.y},dt)

  // Visible wheel chock once braced (stage >= 9), snag rope snapped once shot (stage >= 10), wagon settles level!
  wedge.visible=!!(c.wagonBraced||c.stage>=9)
  rope.visible=c.stage<10
  const cartTilt=c.stage>=10?0:c.wagonBraced?-.24:-.34+.045*Math.sin(time*4.5)
  cart.rotation.z+=(cartTilt-cart.rotation.z)*Math.min(1,dt*5)
  const targetCartY=height(cartX,cartZ)+(c.stage>=10?0:.22)-sources.supply_cart.box.min.y*cart.scale.y
  cart.position.y+=(targetCartY-cart.position.y)*Math.min(1,dt*5)

  // Flying arrow animation right after Mel shoots
  const shotAge=c.shotAt?(Date.now()-c.shotAt)/1000:99
  if(shotAge>=0&&shotAge<0.55){
   const t=Math.min(1,shotAge/.38)
   arrow.visible=true
   arrow.position.set(
    melPos.x+(ropeSnag.x-melPos.x)*t,
    height(melPos.x,melPos.z)+1.4+(ropeSnag.y-(height(melPos.x,melPos.z)+1.4))*t+Math.sin(t*Math.PI)*.45,
    melPos.z+(ropeSnag.z-melPos.z)*t
   )
   arrow.lookAt(ropeSnag)
  }else arrow.visible=false

  // Freed Human Warrior beside the wagon
  guard.g.visible=c.stage>=10&&c.stage<=12&&Math.hypot(p.x-cartX,p.z-cartZ)<34
  if(guard.g.visible){
   const gx=c.stage>=10?-8.8:cartX+.6,gz=c.stage>=10?359.2:cartZ+.6
   at(guard.g,gx,gz,c.stage>=10?0:.55)
   guard.g.rotation.y=Math.atan2(p.x-gx,p.z-gz)
  }

  // Update breakable crates/barrels visibility & splinter burst physics
  for(const bm of breakableMeshes)bm.mesh.visible=!!bm.cache.wall.enabled
  for(const sp of splinters){
   if(sp.t<=0)continue
   sp.t-=dt
   if(sp.t<=0){sp.m.visible=false;continue}
   sp.vy-=11.5*dt
   sp.m.position.x+=sp.vx*dt;sp.m.position.y+=sp.vy*dt;sp.m.position.z+=sp.vz*dt
   sp.m.rotation.x+=8*dt;sp.m.rotation.y+=6*dt
  }

  // Travis the Ogre crouched & tucked tightly behind the skinny birch (stage 7) -> springs up for brawl -> knocked flat by Mel's stool!
  const travisFoe=foes.find(f=>f.isTravis&&f.hp>0)
  const nearBirch=Math.hypot(p.x-birchX,p.z-birchZ)<36
  if(travisFoe&&nearBirch){
   ogre.g.visible=true
   ogre.g.scale.setScalar(ogreBaseScale)
   at(ogre.g,travisFoe.x,travisFoe.z)
   ogre.g.rotation.y=travisFoe.dir??Math.atan2(p.x-travisFoe.x,p.z-travisFoe.z)
   ogre.g.rotation.z=travisFoe.wind>0?Math.sin(time*18)*.14:0
   ogre.g.rotation.x=travisFoe.swing>0?.22:0
   stool.visible=false
  }else if(c.travisFight1&&nearBirch){
   ogre.g.visible=true
   ogre.g.scale.setScalar(ogreBaseScale)
   at(ogre.g,birchX+1.4,birchZ+1.2,.28)
   ogre.g.rotation.set(Math.PI/2,0,.55)
   stool.visible=true;at(stool,birchX+.6,birchZ+2.1,.28);stool.rotation.set(.4,.9,1.15)
  }else if(nearBirch){
   // Genuine crouched hiding stance tucked tightly behind the skinny white birch & low brush
   ogre.g.visible=true
   const peek=Math.sin(time*1.5)
   ogre.g.scale.set(ogreBaseScale*.96,ogreBaseScale*.80,ogreBaseScale*.96)
   at(ogre.g,birchX+.06+peek*.16,birchZ+.72,-.36)
   ogre.g.rotation.set(.22,Math.PI+peek*.18,peek*.06)
   stool.visible=false
  }else{
   ogre.g.visible=false;stool.visible=false
  }

  // Goblin scouts & Timberfang
  for(let i=0;i<enemies.length;i++){
   const f=foes.find(o=>o.id===i&&o.hp>0)
   const a=enemies[i]
   a.g.visible=!!f
   if(!f)continue
   placeActor(a,f,dt)
   if(f.wind>0)a.g.rotation.z=Math.sin(time*22)*.14
   else a.g.rotation.z=0
  }

  // Squire-only ground helper ring
  ring.visible=!!(isSquire&&goal&&goal.z>=240&&goal.z<460)
  if(ring.visible){
   at(ring,goal.x,goal.z,.12)
   const sc=1+.12*Math.sin(time*5);ring.scale.set(sc,sc,1)
  }

  // Camera follow
  const yaw=rig.yaw,zoom=rig.zoom
  const desired=V(p.x+Math.sin(yaw)*8.8*zoom,height(p.x,p.z)+4.6*zoom,p.z+Math.cos(yaw)*8.8*zoom)
  camera.position.lerp(desired,Math.min(1,dt*8||1))
  if(shake>0){camera.position.x+=(Math.random()-.5)*shake*.35;camera.position.y+=(Math.random()-.5)*shake*.25}
  look.lerp(V(p.x,height(p.x,p.z)+1.55,p.z),Math.min(1,dt*10||1))
  camera.lookAt(look)

  updateInstPools(p.x,p.z,36)
  updateRoadPerimeter.update(p.x,p.z)

  // 1-draw-call directional cast shadow pool
  let cSh=0
  const pushShadow=(x,z,sx,sz)=>{
   if(cSh>=MAX_SH)return
   const ox=x+SUN_SHADOW_DIR.x*(sz*.22),oz=z+SUN_SHADOW_DIR.z*(sz*.22)
   castDummy.position.set(ox,height(ox,oz)+0.055,oz)
   castDummy.rotation.set(0,SUN_SHADOW_YAW,0)
   castDummy.scale.set(sx,1,sz)
   castDummy.updateMatrix()
   castShadowMesh.setMatrixAt(cSh++,castDummy.matrix)
  }
  pushShadow(p.x,p.z,1.9,2.8)
  pushShadow(melPos.x,melPos.z,1.8,2.6)
  if(ogre.g.visible)pushShadow(ogre.g.position.x,ogre.g.position.z,3.4,4.8)
  if(guard.g.visible)pushShadow(guard.g.position.x,guard.g.position.z,1.9,2.8)
  for(const en of enemies)if(en.g.visible)pushShadow(en.g.position.x,en.g.position.z,2.0,2.9)
  for(const st of staticShadowItems){
   const dx=st.x-p.x,dz=st.z-p.z
   if(dx*dx+dz*dz>1024)continue
   pushShadow(st.x,st.z,st.sx,st.sz)
  }
  castShadowMesh.count=cSh;castShadowMesh.instanceMatrix.needsUpdate=true
  renderer.render(scene,camera);window.__7kRenderer=renderer
 }

 function projection(o,y){
  const v=V(o.x,height(o.x,o.z)+y,o.z).project(camera)
  return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2,v.z<1]
 }

 function unload(){
  for(const wall of roadWalls){const i=blocks.indexOf(wall);if(i>=0)blocks.splice(i,1)}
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
  scene.clear();grass.dispose();dirt.dispose();groundTex.dispose();dirtTex.dispose()
 }
 return {key:'hogback',names,renderer,doors:[],render,projection,burst,unload,setHero,get lead(){return lead},heroWeapon,get heroGear(){return heroGear}}
}
