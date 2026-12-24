import * as T from './vendor/three.module.js'
import {mergeGeometries} from './vendor/addons/BufferGeometryUtils.js'
import {height,zones} from './land.js'
import {asset,makeInstancedPool} from './view.js'

// Mobile 23: natural impassable perimeters around each zone, with one marked road gate per exit.
// Everything is instanced low-poly geometry (a few draw calls) and distance-culled per instance.
const dummy=new T.Object3D()
let seed=7717
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

function colored(geo,color,jitter=.08){
 const g=geo.index?geo.toNonIndexed():geo
 g.deleteAttribute('uv')
 const c=new T.Color(color),n=g.attributes.position.count,arr=new Float32Array(n*3)
 for(let i=0;i<n;i++){const k=1+(rnd()-.5)*jitter;arr[i*3]=c.r*k;arr[i*3+1]=c.g*k;arr[i*3+2]=c.b*k}
 g.setAttribute('color',new T.BufferAttribute(arr,3))
 return g
}

// Split-rail fence section, 3 m long along X: 2 posts + 2 rails (~44 tris)
const fenceGeo=(()=>{
 const parts=[]
 for(const x of [-1.45,1.45]){const p=new T.BoxGeometry(.22,1.55,.22);p.translate(x,.75,0);parts.push(colored(p,0x6a4a2c))}
 for(const y of [.58,1.15]){const r=new T.BoxGeometry(3.0,.15,.12);r.translate(0,y,0);parts.push(colored(r,0x8a6440))}
 return mergeGeometries(parts)
})()
// Hedgerow bush: merged icosahedra (~60 tris)
const bushGeo=(()=>{
 const parts=[]
 for(const [x,y,z,r,c] of [[0,.75,0,.92,0x3d642f],[-.62,.55,.1,.62,0x345a2a],[.6,.58,-.12,.66,0x476f33],[.08,1.2,.04,.58,0x4d7836],[-.22,.5,-.55,.52,0x395e2c],[.32,.5,.55,.5,0x426a30]]){
  const s=new T.IcosahedronGeometry(r,0);s.scale(1,.85,1);s.translate(x,y,z);parts.push(colored(s,c,.1))
 }
 return mergeGeometries(parts)
})()
// Cliff boulder (~20 tris)
const rockGeo=colored(new T.IcosahedronGeometry(1,0),0x7d8076,.14)
// Pine treeline tree: trunk + 2 cones (~22 tris)
const pineGeo=(()=>{
 const t=new T.CylinderGeometry(.12,.18,1.2,5);t.translate(0,.6,0)
 const a=new T.ConeGeometry(1.25,2.6,6);a.translate(0,2.2,0)
 const b=new T.ConeGeometry(.9,2.2,6);b.translate(0,3.6,0)
 return mergeGeometries([colored(t,0x5a3b24),colored(a,0x2f5230,.1),colored(b,0x365c34,.1)])
})()
// Mountain ridge chunk (~60 tris): jagged rocky wall 14 m long
const ridgeGeo=(()=>{
 const positions=[]
 const prof=[1.5,5.5,3.2,8.5,4.5,10.5,6.5,8.8,3.8,6.2,2.2]
 const n=prof.length,L=14
 const tri=(a,b,c)=>positions.push(...a,...b,...c)
 for(let i=0;i<n-1;i++){
  const x0=-L/2+i*L/(n-1),x1=-L/2+(i+1)*L/(n-1)
  const h0=prof[i],h1=prof[i+1]
  const A=[x0,-3,2.6],B=[x1,-3,2.6],Cp=[x1,h1,0],D=[x0,h0,0]
  tri(A,B,Cp);tri(A,Cp,D)
  const E=[x1,-3,-2.6],F=[x0,-3,-2.6]
  tri(D,Cp,E);tri(D,E,F)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.computeVertexNormals()
 return colored(g,0x74786f,.16)
})()

const matVC=new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true})
const matBH=new T.MeshStandardMaterial({vertexColors:true,color:0xd89d76,roughness:1,flatShading:true})

function edgePoints(zn,edge,step,offset,margin=0){
 const pts=[]
 const horiz=edge==='z0'||edge==='z1'
 const fixed=zn[edge]+(edge==='z0'||edge==='x0'?-offset:offset)
 const a=(horiz?zn.x0:zn.z0)-margin,b=(horiz?zn.x1:zn.z1)+margin
 for(let t=a;t<=b+.01;t+=step)pts.push({x:horiz?t:fixed,z:horiz?fixed:t,horiz})
 return pts
}
function inAnyGate(zn,x,z,margin){
 for(const g of zn.gates){
  const horiz=g.edge==='z0'||g.edge==='z1'
  const along=horiz?x:z,across=horiz?z:x
  if(Math.abs(along-g.x)<g.half+margin&&Math.abs(across-zn[g.edge])<14)return true
 }
 return false
}

export async function buildPerimeter(scene,key){
 const zn=zones[key]
 const hog=key==='hogback'||key==='brokenhills'
 const bh=key==='brokenhills'
 const signSrc=(await asset('wooden_signpost')).scene
 const pools=[]
 const chunks=[]

 const style={
  farm:{z1:['fence','hedge'],z0:['cliff','trees','ridge'],x0:['cliff','ridge'],x1:['hedge','trees','ridge']},
  yard:{z0:['fence','hedge'],z1:['cliff','trees','ridge'],x0:['fence','hedge','ridge'],x1:['hedge','trees','ridge']},
  hogback:{z0:['cliff','trees','ridge'],z1:['cliff','trees','ridge'],x0:['cliff','trees','ridge'],x1:['cliff','trees','ridge']},
  brokenhills:{z0:['cliff','trees','ridge'],z1:['cliff','trees','ridge'],x0:['cliff','trees','ridge'],x1:['cliff','trees','ridge']}
 }[key]

 const lists={fence:[],bush:[],rock:[],pine:[],ridge:[]}
 for(const edge of ['z0','z1','x0','x1']){
  style[edge].forEach((kind,layer)=>{
   if(kind==='fence'){
    for(const p of edgePoints(zn,edge,2.95,.15)){
     if(inAnyGate(zn,p.x,p.z,1.3))continue
     lists.fence.push({x:p.x,z:p.z,yaw:p.horiz?0:Math.PI/2,s:1})
    }
   }else if(kind==='hedge'){
    for(const p of edgePoints(zn,edge,2.05,.35+layer*1.5)){
     if(inAnyGate(zn,p.x,p.z,1.0))continue
     const j=(rnd()-.5)*.5,k=(rnd()-.5)*.5
     lists.bush.push({x:p.x+(p.horiz?j:k),z:p.z+(p.horiz?k:j),yaw:rnd()*6.28,s:1.15+rnd()*.45})
    }
   }else if(kind==='cliff'){
    for(const p of edgePoints(zn,edge,2.6,.5)){
     if(inAnyGate(zn,p.x,p.z,1.2))continue
     const j=(rnd()-.5)*.7
     const s=1.7+rnd()*1.1
     lists.rock.push({x:p.x+(p.horiz?j:0),z:p.z+(p.horiz?0:j),yaw:rnd()*6.28,s,sy:1.9+rnd()*1.6,sz:s*(.8+rnd()*.3)})
    }
    for(const p of edgePoints(zn,edge,3.3,2.6)){
     if(inAnyGate(zn,p.x,p.z,1.6))continue
     const j=(rnd()-.5)*.9
     const s=2.2+rnd()*1.3
     lists.rock.push({x:p.x+(p.horiz?j:0),z:p.z+(p.horiz?0:j),yaw:rnd()*6.28,s,sy:3.0+rnd()*2.0,sz:s*(.8+rnd()*.3)})
    }
   }else if(kind==='trees'){
    for(const p of edgePoints(zn,edge,3.0,4.6)){
     if(inAnyGate(zn,p.x,p.z,2.2))continue
     const j=(rnd()-.5)*1.2,k=(rnd()-.5)*1.2
     lists.pine.push({x:p.x+(p.horiz?j:k),z:p.z+(p.horiz?k:j),yaw:rnd()*6.28,s:1.7+rnd()*.9})
    }
   }else if(kind==='ridge'){
    for(const p of edgePoints(zn,edge,13.2,10.5,8)){
     if(inAnyGate(zn,p.x,p.z,8))continue
     lists.ridge.push({x:p.x,z:p.z,yaw:(p.horiz?0:Math.PI/2)+(rnd()-.5)*.1,s:.9+rnd()*.25,sy:(hog?1.45:1.1)*(.85+rnd()*.35)})
    }
   }
  })
 }

 const CHUNK=48
 function addChunked(name,geo,items,radius,place){
  if(!items.length)return
  const groups=new Map()
  for(const it of items){
   const id=Math.floor(it.x/CHUNK)+','+Math.floor(it.z/CHUNK)
   if(!groups.has(id))groups.set(id,[])
   groups.get(id).push(it)
  }
  for(const list of groups.values()){
   const m=new T.InstancedMesh(geo,matVC,list.length)
   m.name=name;m.frustumCulled=false;scene.add(m)
   let cx=0,cz=0
   list.forEach((it,i)=>{
    place(it)
    dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)
    cx+=it.x;cz+=it.z
   })
   m.instanceMatrix.needsUpdate=true
   chunks.push({mesh:m,x:cx/list.length,z:cz/list.length,r2:radius*radius})
  }
 }
 const gy=(x,z)=>height(hog?x:x,z)
 addChunked('Perimeter fence',fenceGeo,lists.fence,58,it=>{dummy.position.set(it.x,gy(it.x,it.z)-.05,it.z);dummy.rotation.set(0,it.yaw,0);dummy.scale.set(1,1,1)})
 addChunked('Perimeter hedge',bushGeo,lists.bush,54,it=>{dummy.position.set(it.x,gy(it.x,it.z)-.1,it.z);dummy.rotation.set(0,it.yaw,0);dummy.scale.set(it.s,it.s*1.05,it.s)})
 addChunked('Perimeter cliffs',rockGeo,lists.rock,64,it=>{dummy.position.set(it.x,gy(it.x,it.z)+it.sy*.28,it.z);dummy.rotation.set(0,it.yaw,0);dummy.scale.set(it.s,it.sy,it.sz)})
 addChunked('Perimeter treeline',pineGeo,lists.pine,70,it=>{dummy.position.set(it.x,gy(it.x,it.z)-.1,it.z);dummy.rotation.set(0,it.yaw,0);dummy.scale.set(it.s,it.s*1.15,it.s)})
 addChunked('Perimeter ridges',ridgeGeo,lists.ridge,120,it=>{dummy.position.set(it.x,gy(it.x,it.z)-.4,it.z);dummy.rotation.set(0,it.yaw,0);dummy.scale.set(it.s,it.sy,1)})

 // ---- Gates ----
 const wood=[],stone=[],roof=[],closedRocks=[]
 const signBoards=[]
 const addBox=(arr,w,h,d,x,y,z,ry=0)=>{const g=new T.BoxGeometry(w,h,d);if(ry)g.rotateY(ry);g.translate(x,y,z);arr.push(g)}
 for(const g of zn.gates){
  const horiz=g.edge==='z0'||g.edge==='z1'
  const gx=horiz?g.x:zn[g.edge],gz=horiz?zn[g.edge]:g.x
  const base=height(gx,gz)
  const isStone=g.style==='stone'
  const span=g.half+.75
  const local=(u,v)=>horiz?[gx+u,gz+v]:[gx+v,gz+u]
  const ry=horiz?0:Math.PI/2
  for(const side of [-1,1]){
   const [px,pz]=local(side*span,0)
   if(isStone){
    const c=new T.CylinderGeometry(.62,.8,4.3,7);c.translate(px,height(px,pz)+2.15,pz);stone.push(colored(c,0x8a867b,.08))
    const cap=new T.BoxGeometry(1.7,.42,1.7);cap.translate(px,height(px,pz)+4.45,pz);stone.push(colored(cap,0x9a958a,.06))
   }else addBox(wood,.48,4.9,.48,px,height(px,pz)+2.45,pz)
  }
  const beamY=base+(isStone?4.75:4.55)
  addBox(wood,span*2+1.4,.44,.52,gx,beamY,gz,ry)
  for(const s of [-1,1]){
   const rf=new T.BoxGeometry(span*2+2.0,.16,1.25)
   rf.rotateX(s*.52)
   if(!horiz)rf.rotateY(Math.PI/2)
   const [rx,rz]=local(0,s*.55)
   rf.translate(rx,beamY+.64,rz);roof.push(rf)
  }
  // Open gate leaves swung open into the zone, flat against the road edges
  const inward=g.edge==='z1'||g.edge==='x1'?-1:1
  for(const side of [-1,1]){
   const leafLen=g.half-.4
   const [lx,lz]=local(side*(span-.2),inward*(leafLen/2+.1))
   addBox(wood,.12,1.3,.1,lx,height(lx,lz)+.9,lz,ry)
   for(const y of [.55,1.25]){
    const [ax,az]=local(side*(span-.2),inward*(leafLen/2+.1))
    if(horiz)addBox(wood,.08,.12,leafLen,ax,height(ax,az)+y,az)
    else addBox(wood,leafLen,.12,.08,ax,height(ax,az)+y,az)
   }
  }
  const [sx,sz]=local(0,inward*.38)
  signBoards.push({x:sx,z:sz,y:base+2.6,ry,text:g.label,closed:!g.to})
  if(!g.to){
   // Closed border gate: rails across the opening plus boulders so nobody mistakes it for a way through.
   for(const y of [.7,1.35])addBox(wood,g.half*2+.2,.16,.14,gx,base+y,gz,ry)
   for(let u=-g.half+.6;u<=g.half-.6;u+=1.9){
    const [bx,bz]=local(u,-inward*1.6)
    closedRocks.push({x:bx,z:bz,yaw:rnd()*6.28,s:1.5+rnd()*.4,sy:1.5+rnd()*.5,sz:1.4})
   }
  }
  const [px,pz]=local(span+2.4,inward*2.8)
  pools.push(Object.assign(makeInstancedPool(scene,'wooden_signpost',signSrc,[{x:px,z:pz,w:2.6,yaw:ry}],-.05,null),{r2:70*70}))
 }
 const statics=[]
 addChunked('Border boulders',rockGeo,closedRocks.slice(),80,it=>{dummy.position.set(it.x,gy(it.x,it.z)+it.sy*.28,it.z);dummy.rotation.set(0,it.yaw,0);dummy.scale.set(it.s,it.sy,it.sz)})
 if(wood.length){const m=new T.Mesh(mergeGeometries(wood.map(g=>colored(g,0x6b4526,.06))),matVC);m.name='Gate timber';scene.add(m);statics.push(m)}
 if(stone.length){const m=new T.Mesh(mergeGeometries(stone),matVC);m.name='Gate stone';scene.add(m);statics.push(m)}
 if(roof.length){const m=new T.Mesh(mergeGeometries(roof.map(g=>colored(g,0x4a3726,.06))),matVC);m.name='Gate roofs';scene.add(m);statics.push(m)}
 for(const b of signBoards){
  const c=document.createElement('canvas');c.width=512;c.height=128
  const ctx=c.getContext('2d')
  ctx.fillStyle='#7a4f2a';ctx.fillRect(0,0,512,128)
  ctx.strokeStyle='#3d2614';ctx.lineWidth=10;ctx.strokeRect(5,5,502,118)
  ctx.fillStyle='#ffe7b0';ctx.font='bold 56px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(b.text+(b.closed?' · ahead':''),256,68)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const bw=Math.min(5.6,b.text.length*.4+1.4)
  const backing=new T.Mesh(new T.BoxGeometry(bw,1.05,.12),new T.MeshStandardMaterial({color:0x7a4f2a,roughness:.9}))
  backing.position.set(b.x,b.y,b.z);backing.rotation.y=b.ry;scene.add(backing)
  // Text on both faces so the destination reads from inside the zone and from the road.
  for(const face of [0,Math.PI]){
   const board=new T.Mesh(new T.PlaneGeometry(bw,1.05),new T.MeshStandardMaterial({map:tex,roughness:.9}))
   const nx=Math.sin(b.ry+face),nz=Math.cos(b.ry+face)
   board.position.set(b.x+nx*.07,b.y,b.z+nz*.07);board.rotation.y=b.ry+face;board.name='Gate sign '+b.text;scene.add(board)
  }
 }

 const instTmp=new T.Matrix4()
 let lastX=1e9,lastZ=1e9
 function update(px,pz){
  if(Math.hypot(px-lastX,pz-lastZ)<2.5)return
  lastX=px;lastZ=pz
  for(const c of chunks){
   const dx=c.x-px,dz=c.z-pz
   c.mesh.visible=dx*dx+dz*dz<=c.r2
  }
  for(const pool of pools){
   const active=[]
   for(const it of pool.prepared){const dx=it.x-px,dz=it.z-pz;if(dx*dx+dz*dz<=pool.r2)active.push(it.baseMat)}
   for(const sub of pool.subs){
    for(let i=0;i<active.length;i++){instTmp.multiplyMatrices(active[i],sub.localMat);sub.im.setMatrixAt(i,instTmp)}
    sub.im.count=active.length;sub.im.instanceMatrix.needsUpdate=true
   }
  }
 }
 return {update,counts:Object.fromEntries(Object.entries(lists).map(([k,v])=>[k,v.length]))}
}
