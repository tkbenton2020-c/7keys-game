import * as T from './vendor/three.module.js'
import {asset,actor,makeInstancedPool} from './view.js'
import {quadruped} from './wolf.js'
import {height,dist,obstacle,blocks} from './land.js'
import {rig} from './life.js'
export const mainPath=[[0,242],[0,262],[-5,280],[-5,293],[2,303],[8,311],[14,326],[14,334]]
const branch=[[0,262],[11,268],[20,279],[19,288]]
const V=(...a)=>new T.Vector3(...a)
const at=(g,x,z,y=0)=>{g.position.set(x,height(x,z)+y,z);return g}
const pathDistance=(x,z,route)=>{let best=Infinity;for(let i=1;i<route.length;i++){const [a,b]=route[i-1],[c,d]=route[i],u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));best=Math.min(best,Math.hypot(x-a-u*t,z-b-v*t))}return best}

// Build a real skinny white-barked birch tree so giant Travis hilariously bulges out behind it
function buildSkinnyBirch(scene, x, z){
 const g=new T.Group()
 const bark=new T.MeshStandardMaterial({color:0xf2efe6,roughness:.88})
 const stripe=new T.MeshStandardMaterial({color:0x302d28,roughness:.95})
 const leaf=new T.MeshStandardMaterial({color:0x95b85c,roughness:.9})
 const trunk=new T.Mesh(new T.CylinderGeometry(.095,.135,5.0,9),bark)
 trunk.position.y=2.5;g.add(trunk)
 for(let i=0;i<7;i++){
  const band=new T.Mesh(new T.CylinderGeometry(.105+i*.004,.105+i*.004,.07,8),stripe)
  band.position.y=.55+i*.58;g.add(band)
 }
 for(const [bx,by,bz,r] of [[0,4.9,0,.95],[-.45,4.45,.25,.68],[.42,4.55,-.2,.72],[0,5.45,.1,.62]]){
  const puff=new T.Mesh(new T.IcosahedronGeometry(r,1),leaf)
  puff.position.set(bx,by,bz);puff.scale.y=.78;g.add(puff)
 }
 at(g,x,z,-.05);scene.add(g)
 return g
}

export async function createRoad(canvas,hero,progress,key,previous){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.1,115)
 const renderer=previous?.isWebGLRenderer?previous:new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 scene.background=new T.Color(0xbad4dc);scene.fog=new T.FogExp2(0xbad4dc,.013)
 scene.add(new T.HemisphereLight(0xffefd7,0x829568,2.1))
 const sun=new T.DirectionalLight(0xffd6a9,2.9);sun.position.set(-20,30,15);scene.add(sun)
 const other=hero==='male'?'female':'male'
 // Mobile 21: use lightweight q_pine_1 (439 tris) and q_oak_3 (786 tris) + instanced static props
 const names=[hero,other,'mel_villager','goblin_scavenger','timberfang_wolf','q_pine_1','q_oak_3','fern_02','shrub_02','mossy_boulder','supply_cart','barrel_crate_cluster','storage_chest','wooden_signpost','timber_fence','tree_stump_logs','campfire_stones','hunting_bow','travis_ogre']
 const sources={};let loaded=0;await Promise.all(names.map(async n=>{sources[n]=await asset(n);progress(++loaded,names.length)}))
 const texLoader=new T.TextureLoader()
 const [grass,dirt]=await Promise.all(['terrain-grass','terrain-dirt'].map(n=>texLoader.loadAsync('art/'+n+'.webp')))
 for(const t of [grass,dirt]){t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4}
 const groundTex=grass.clone();groundTex.repeat.set(24,34);groundTex.needsUpdate=true
 const dirtTex=dirt.clone();dirtTex.repeat.set(1,1);dirtTex.needsUpdate=true
 const terrain=new T.PlaneGeometry(74,106,44,64);terrain.rotateX(-Math.PI/2);terrain.translate(0,0,287)
 const attr=terrain.attributes.position
 for(let i=0;i<attr.count;i++)attr.setY(i,height(attr.getX(i),attr.getZ(i)))
 terrain.computeVertexNormals()
 const ground=new T.Mesh(terrain,new T.MeshStandardMaterial({map:groundTex,color:0xb5cf95,roughness:1}));scene.add(ground)
 ground.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.23,.075),.24);
  `)
 }
 ground.material.customProgramCacheKey=()=>'hogback-grass'
 function roadmesh(route,width){
  const pts=[],uv=[],ids=[];let along=0;const p=[]
  for(let i=1;i<route.length;i++){
   const [a,b]=route[i-1],[c,d]=route[i],len=Math.hypot(c-a,d-b),n=Math.ceil(len)
   for(let k=i===1?0:1;k<=n;k++)p.push([a+(c-a)*k/n,b+(d-b)*k/n])
  }
  for(let i=0;i<p.length;i++){
   const [x,z]=p[i],before=p[Math.max(0,i-1)],after=p[Math.min(p.length-1,i+1)],dx=after[0]-before[0],dz=after[1]-before[1],l=Math.hypot(dx,dz)||1
   if(i)along+=Math.hypot(x-before[0],z-before[1])
   for(let sign of [-1,1]){
    const edge=width/2+Math.sin(z*1.17+x*.8+sign)*.19+Math.cos(z*2.3+sign*5)*.09
    const X=x+sign*dz/l*edge,Z=z-sign*dx/l*edge
    pts.push(X,height(X,Z)+.035,Z);uv.push((sign+1)/2,along/3)
   }
   if(i){const k=i*2;ids.push(k-2,k,k-1,k-1,k,k+1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({map:dirtTex,color:0xe7c6a0,roughness:1,side:T.DoubleSide,transparent:true,depthWrite:false})
  mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float edge=smoothstep(0.,.115,vMapUv.x)*smoothstep(0.,.115,1.-vMapUv.x);
      diffuseColor.a*=edge;
   `)
  }
  mat.customProgramCacheKey=()=>'hogback-path-edge'
  const mesh=new T.Mesh(g,mat);mesh.renderOrder=1;scene.add(mesh)
 }
 roadmesh(mainPath,3.8);roadmesh(branch,2.2)
 for(const sign of [-1,1])roadmesh(mainPath.slice(0,3).map(([x,z])=>[x+sign*.82,z]),.23)

 const roadWalls=[], staticBuckets=new Map()
 function addStatic(n,x,z,w,yaw=0,solid=0){
  if(!staticBuckets.has(n))staticBuckets.set(n,[])
  staticBuckets.get(n).push({x,z,w,yaw})
  if(solid)roadWalls.push(obstacle(x,z,solid))
 }
 function prop(n,x,z,w,yaw=0,solid=0,y=0){
  const root=sources[n].scene.clone(true),box=new T.Box3().setFromObject(root),size=box.getSize(V()),mid=box.getCenter(V()),k=w/Math.max(size.x,size.y,size.z)
  const g=new T.Group();g.userData.n=n;g.userData.w=w;root.scale.multiplyScalar(k);root.position.sub(V(mid.x,box.min.y,mid.z).multiplyScalar(k));g.add(root);at(g,x,z,y);g.rotation.y=yaw;scene.add(g)
  if(solid)roadWalls.push(obstacle(x,z,solid))
  return g
 }
 let seed=602;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const reserved=[{x:3,z:267},{x:-5,z:293},{x:-8,z:295},{x:8,z:311},{x:20,z:279},{x:14,z:326}]
 for(let i=0;i<95;i++){
  const x=rnd()*66-33,z=244+rnd()*89
  const d=Math.min(pathDistance(x,z,mainPath),pathDistance(x,z,branch))
  if(d<2.7||reserved.some(o=>dist(o,{x,z})<4.8))continue
  const tree=i%5!==0
  addStatic(tree?(i%3?'q_pine_1':'q_oak_3'):'mossy_boulder',x,z,tree?5.2+rnd()*3.6:1.3+rnd()*1.8,rnd()*6.28,tree?.65:1.2)
 }
 for(let i=0;i<42;i++){
  const x=rnd()*60-30,z=244+rnd()*89
  if(Math.min(pathDistance(x,z,mainPath),pathDistance(x,z,branch))<2.3||reserved.some(o=>dist(o,{x,z})<2.2))continue
  addStatic(i%2?'fern_02':'shrub_02',x,z,.7+rnd()*1.05,rnd()*6.28)
 }

 // Crisp instanced roadside grass & stones (compact triangle count)
 const tufts=[],stones=[],markerObject=new T.Object3D()
 for(let i=0;i<360;i++){
  const x=rnd()*60-30,z=244+rnd()*89
  const d=Math.min(pathDistance(x,z,mainPath),pathDistance(x,z,branch))
  if(d<1.9||d>18)continue
  const sz=.11+rnd()*.28;tufts.push({x,z,sz,tint:[0x6c853d,0x9baa62,0x486938,0xa1aa51][i%4]})
  if(i%6===0&&d<5)stones.push({x,z,sz:.09+rnd()*.15,tint:[0x8c8875,0xc4b49d,0x786c59][i%3]})
 }
 function instanced(name,geometry,list,isGrass){
  if(!list.length)return
  const mat=new T.MeshStandardMaterial({roughness:1,side:T.DoubleSide})
  const m=new T.InstancedMesh(geometry,mat,list.length);m.name=name
  list.forEach(({x,z,sz,tint},i)=>{
   markerObject.position.set(x,height(x,z)+(isGrass?-.01:.025),z)
   markerObject.rotation.y=rnd()*6.28;markerObject.scale.set(sz*(isGrass?1:1.3),sz*(isGrass?1:.45),sz)
   markerObject.updateMatrix();m.setMatrixAt(i,markerObject.matrix);m.setColorAt(i,new T.Color(tint))
  });m.computeBoundingSphere();scene.add(m)
 }
 const blades=[]
 for(let i=0;i<5;i++){
  const a=i*2.399,dx=Math.cos(a),dz=Math.sin(a),l=.5+i%3*.23
  const x=dx*.12,z=dz*.12;blades.push(x-dz*.055,0,z+dx*.055,x+dz*.055,0,z-dx*.055,x+dx*.32,l,z+dz*.32)
 }
 const blade=new T.BufferGeometry();blade.setAttribute('position',new T.Float32BufferAttribute(blades,3));blade.computeVertexNormals()
 instanced('Roadside grass',blade,tufts,true);instanced('Trail pebbles',new T.IcosahedronGeometry(1,0),stones,false)

 for(let i=0;i<8;i++)addStatic('mossy_boulder',-12-i*.7,286+i*1.4,3.2+rnd()*1.8,.9+i*.7,1.8)
 addStatic('wooden_signpost',2.4,262,2.4,Math.PI,.34)
 addStatic('tree_stump_logs',6.6,270,2.1,1.2,1)
 addStatic('campfire_stones',21,282,2,.2)
 addStatic('barrel_crate_cluster',22,284,1.7,.5,1)
 addStatic('timber_fence',-10,288,3.3,Math.PI/2,.55)
 addStatic('timber_fence',-10,298,3.3,Math.PI/2,.55)
 addStatic('wooden_signpost',16.7,326,2.4,Math.PI,.34)
 addStatic('tree_stump_logs',-5.8,289,1.7,.7,.8)

 const instPools=[]
 for(const [name,list] of staticBuckets.entries()){
  instPools.push(makeInstancedPool(scene,name,sources[name].scene,list,-.04,null))
 }
 const instTmp=new T.Matrix4()
 let lastPackZ=1e9,lastPackX=1e9
 function packInstances(px,pz){
  for(const pool of instPools){
   const active=[]
   for(const it of pool.prepared){
    const dx=it.x-px,dz=it.z-pz
    if(dx*dx+dz*dz>1089)continue // 33m radius
    active.push(it.baseMat)
   }
   for(const sub of pool.subs){
    const n=active.length
    for(let i=0;i<n;i++){
     instTmp.multiplyMatrices(active[i],sub.localMat)
     sub.im.setMatrixAt(i,instTmp)
    }
    sub.im.count=n
    sub.im.instanceMatrix.needsUpdate=true
   }
  }
  lastPackX=px;lastPackZ=pz
 }

 // Real skinny birch tree right beside Hogback Road so giant Travis hilariously hides behind it
 buildSkinnyBirch(scene, 2.6, 267.8)
 roadWalls.push(obstacle(2.6,267.8,.36))

 // Hanging caravan cart + overhanging oak limb + frayed rope + timber wheel wedge
 const cart=prop('supply_cart',-9,293,4.1,.4,2.6,.23);cart.rotation.z=-.34
 const limbMat=new T.MeshStandardMaterial({color:0x5b3a22,roughness:.92})
 const oakGroup=new T.Group()
 const limbTrunk=new T.Mesh(new T.CylinderGeometry(.22,.32,4.4,8),limbMat)
 limbTrunk.position.y=2.2;oakGroup.add(limbTrunk)
 const limbArm=new T.Mesh(new T.CylinderGeometry(.10,.19,3.6,8),limbMat)
 limbArm.rotation.z=1.16;limbArm.rotation.y=.32;limbArm.position.set(-1.3,3.35,1.2);oakGroup.add(limbArm)
 const oakLeaf=new T.MeshStandardMaterial({color:0x4f7838,roughness:.92})
 for(const [lx,ly,lz,r] of [[0,4.6,0,1.4],[-1.1,4.2,.8,1.0],[.8,4.1,-.4,.95]]){
  const puff=new T.Mesh(new T.IcosahedronGeometry(r,1),oakLeaf);puff.position.set(lx,ly,lz);puff.scale.y=.72;oakGroup.add(puff)
 }
 at(oakGroup,-5.6,289.3,-.05);scene.add(oakGroup)
 const ropeMat=new T.MeshBasicMaterial({color:0xd8b16a})
 const ropeSeg=(a,b)=>{
  const dir=b.clone().sub(a),len=dir.length()
  const m=new T.Mesh(new T.CylinderGeometry(.032,.032,len,6),ropeMat)
  m.position.copy(a).add(b).multiplyScalar(.5)
  m.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize())
  return m
 }
 const rope=new T.Group()
 rope.add(ropeSeg(V(-9,height(-9,293)+1.65,293),V(-7.1,height(-7.1,291)+2.95,291)))
 rope.add(ropeSeg(V(-7.1,height(-7.1,291)+2.95,291),V(-5.8,height(-5.8,289)+1.55,289)))
 scene.add(rope)
 // Visible timber wedge placed under the rear wheel once braced (stage >= 8)
 const wedge=new T.Mesh(new T.BoxGeometry(.85,.32,.42),new T.MeshStandardMaterial({color:0x8a582e,roughness:.9}))
 at(wedge,-7.6,293.8,.16);wedge.rotation.y=.35;wedge.visible=false;scene.add(wedge)

 const chest=prop('storage_chest',19.5,278.5,1.5,.7,.9)
 const marker=prop('storage_chest',8,311,1.3,.3)
 const stool=new T.Group(),wood=new T.MeshStandardMaterial({color:0x7e4f2a,roughness:.9})
 stool.add(new T.Mesh(new T.CylinderGeometry(.32,.32,.08,10),wood))
 for(let i=0;i<3;i++){const leg=new T.Mesh(new T.CylinderGeometry(.04,.04,.46,6),wood);leg.position.set(Math.cos(i*2.1)*.18,-.23,Math.sin(i*2.1)*.18);stool.add(leg)}
 at(stool,1.5,265.1,.46);scene.add(stool)

 const lead=actor(sources[hero],1.94),mel=actor(sources.mel_villager,1.82),guard=actor(sources[other],1.92),ogre=actor(sources.travis_ogre,2.85)
 const enemies=[actor(sources.goblin_scavenger,1.34),actor(sources.goblin_scavenger,1.34),quadruped(sources.timberfang_wolf,1.02)]
 for(const a of [lead,mel,guard,ogre,...enemies])scene.add(a.g)
 // Squire-only warning rings for enemies + Travis brawl
 for(const a of [...enemies,ogre]){
  const isOgre=a===ogre, isWolf=!!a.gait
  const mat=new T.MeshBasicMaterial({color:0xff4827,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide})
  a.warning=new T.Mesh(new T.RingGeometry(.3,isOgre?3.9:isWolf?3.8:3.1,26,1,-1.05,2.1),mat)
  a.warning.rotation.order='YXZ';a.warning.rotation.x=-Math.PI/2;a.warning.visible=false;scene.add(a.warning)
 }

 const bowLine=new T.Group(),bowModel=sources.hunting_bow.scene.clone(true)
 const bowBox=new T.Box3().setFromObject(bowModel),bowSize=bowBox.getSize(V()),bowMid=bowBox.getCenter(V()),bowScale=1.12/Math.max(bowSize.x,bowSize.y,bowSize.z)
 bowModel.scale.multiplyScalar(bowScale);bowModel.position.sub(bowMid.multiplyScalar(bowScale));bowLine.add(bowModel);scene.add(bowLine);bowLine.visible=false
 const arrow=new T.Mesh(new T.CylinderGeometry(.022,.022,.85,6),new T.MeshBasicMaterial({color:0xffdf92}))
 arrow.rotation.x=Math.PI/2;const arrowWrap=new T.Group();arrowWrap.add(arrow);scene.add(arrowWrap);arrowWrap.visible=false
 const guide=new T.Mesh(new T.RingGeometry(.45,.54,28),new T.MeshBasicMaterial({color:0xffd66e,side:T.DoubleSide}));guide.rotation.x=-Math.PI/2;scene.add(guide)
 const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=64;const ctx=shadeCanvas.getContext('2d'),grad=ctx.createRadialGradient(32,32,2,32,32,32);grad.addColorStop(0,'#171e16b0');grad.addColorStop(1,'#171e1600');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64)
 const sh=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;scene.add(sh)
 let t=0,lastW,lastH,melPos={x:1.3,z:246.1}

 function drawActor(a,o,dt,isSquire=false){
  a.g.visible=!!o;if(a.warning)a.warning.visible=false
  if(!o)return
  at(a.g,o.x,o.z);a.g.rotation.set(0,o.dir||0,0)
  const wind=o.wind>0, attack=o.swing>0
  const ready=wind?1-o.wind/(o.windTime||.7):0
  if(a.warning&&(wind||attack)&&isSquire){
   a.warning.visible=true;at(a.warning,o.x,o.z,.14)
   a.warning.rotation.y=(o.dir||0)-Math.PI/2
   a.warning.material.opacity=wind?.18+.28*ready:.55
  }
  if(a.gait){a.gait({moving:o.moving,wind:wind?ready:0,attack:attack?Math.min(1,Math.max(.01,(.56-o.swing)/.24)):0,dt});return}
  if(o.perform){a.play(o.perform.kind==='Dig'?'dig':'attack_high',dt,o.perform.t);return}
  a.play(attack?'slash':o.guard?'block':o.moving?'run':'idle',dt)
  if(wind)a.g.rotation.x=-.26*ready
  else if(o.stagger>0)a.g.rotation.x=.28
 }

 function render(p,s,foes,dt,shake,goal){
  const isSquire=s.level===0
  t+=dt;const c=s.chapter1
  if(Math.hypot(p.x-lastPackX,p.z-lastPackZ)>4){packInstances(p.x,p.z)}
  if(lastW!==innerWidth||lastH!==innerHeight){lastW=innerWidth;lastH=innerHeight;renderer.setPixelRatio(Math.min(1.2,devicePixelRatio));renderer.setSize(lastW,lastH,false);camera.aspect=lastW/lastH;camera.updateProjectionMatrix()}
  const sn=Math.sin(rig.yaw),cs=Math.cos(rig.yaw),zoom=rig.zoom*(camera.aspect<1?1.15:1)
  camera.position.set(p.x+sn*8.6*zoom+(shake?Math.sin(t*50)*shake:0),height(p.x,p.z)+5.8*zoom,p.z+cs*8.6*zoom)
  camera.lookAt(p.x-sn*2.2,height(p.x,p.z)+1.15,p.z-cs*2.2)

  const guardBase={x:-8.9,z:293.1}
  const activeMel=c.active==='mel'
  // Hero stays bracing the wheel during Mel's bow call-in; Mel steps to firing stance
  const heroDraw=activeMel?{x:-7.3,z:293.6,dir:-1.6,moving:false,guard:1}:p
  drawActor(lead,heroDraw,dt,isSquire);at(sh,p.x,p.z,.05)

  const ogreAge=Date.now()-(c.travisFellAt||0),falling=c.travisFight1&&ogreAge<3500
  const travisFoe=foes.find(o=>o.isTravis&&o.hp>0)
  const wantMel=activeMel?{x:-4.6,z:291.8,dir:-1.9}:falling?{x:2.0,z:267.2,dir:.95}:(c.stage===7&&!c.travisFight1?{x:p.x-1.45,z:p.z-1.15,dir:p.dir}:{x:p.x+1.35,z:p.z-1.15,dir:p.dir})
  melPos.x+=(wantMel.x-melPos.x)*Math.min(1,dt*5);melPos.z+=(wantMel.z-melPos.z)*Math.min(1,dt*5)
  drawActor(mel,{x:melPos.x,z:melPos.z,dir:wantMel.dir,moving:!activeMel&&Math.hypot(wantMel.x-melPos.x,wantMel.z-melPos.z)>.35},dt,isSquire)
  bowLine.visible=c.stage===8&&activeMel
  if(bowLine.visible){
   bowLine.position.copy(mel.g.position).add(V(.27,1.08,0).applyAxisAngle(T.Object3D.DEFAULT_UP,mel.g.rotation.y))
   bowLine.rotation.y=mel.g.rotation.y
  }

  // Travis the Ogre: pressed right up tight behind the skinny birch (2.6, 267.8), peeking around the narrow trunk!
  const nearBirch=dist(p,{x:2.6,z:267.8})<22
  if(travisFoe){
   ogre.g.scale.set(1,1,1)
   drawActor(ogre,travisFoe,dt,isSquire)
  }else if(nearBirch&&((c.stage===7&&!c.travisFight1)||falling)){
   if(falling){
    ogre.g.scale.set(1,1,1)
    drawActor(ogre,{x:2.7,z:268.2,dir:Math.PI,moving:false},0,isSquire)
    const f=Math.min(1,ogreAge/650)
    ogre.g.rotation.z=f*1.45;ogre.g.position.y+=.18*f
   }else{
    // Hiding pose: tucked tight against the far side of the skinny birch trunk, crouched slightly, peeking nervously toward the road!
    ogre.g.visible=true;if(ogre.warning)ogre.warning.visible=false
    at(ogre.g,2.66,268.54,-.04)
    ogre.g.scale.set(1.06,.86,1.06)
    ogre.play('idle',0,.24)
    ogre.g.rotation.set(.14,Math.PI+Math.sin(t*1.8)*.15,0,'YXZ')
   }
  }else{
   ogre.g.visible=false;if(ogre.warning)ogre.warning.visible=false
  }

  stool.visible=nearBirch&&(!c.travisFight1||falling)
  if(falling){
   const f=Math.min(1,ogreAge/650)
   stool.position.set(1.7+1.1*f,height(1.7,266.8)+.46+.75*Math.sin(f*Math.PI),266.8+1.2*f)
   stool.rotation.z=f*2.2
  }else{
   at(stool,1.5,265.1,.46);stool.rotation.z=0
  }

  const shotAge=Date.now()-(c.shotAt||0);arrowWrap.visible=shotAge>=0&&shotAge<520
  if(arrowWrap.visible){
   const f=shotAge/520,from=V(melPos.x,height(melPos.x,melPos.z)+1.25,melPos.z),dest=V(-7.1,height(-7.1,291)+2.95,291)
   arrowWrap.position.copy(from.lerp(dest,f));arrowWrap.lookAt(dest)
  }
  rope.visible=c.stage<9||arrowWrap.visible
  wedge.visible=c.stage>=8
  cart.rotation.z=c.stage<9||arrowWrap.visible?-.34:0
  cart.position.y=height(-9,293)+(c.stage<9||arrowWrap.visible?.23:0)

  // Distance-cull heavy guard model (36k tris) when far from the caravan ledge
  const nearCart=dist(p,guardBase)<22
  drawActor(guard,nearCart?(c.stage>=7&&!c.rescued?{...guardBase,dir:1.6,moving:false}:c.rescued?{x:-8.5,z:296.3,dir:1.3,moving:false}:null):null,dt,isSquire)
  chest.visible=!c.secret;marker.visible=c.loot
  for(let i=0;i<enemies.length;i++){
   const foe=foes.find(o=>o.id===i&&o.hp>0&&dist(p,o)<22)
   drawActor(enemies[i],foe,dt,isSquire)
  }
  // Mobile 21: ground helper ring ONLY on Squire difficulty!
  guide.visible=isSquire&&!!goal
  if(guide.visible)at(guide,goal.x,goal.z,.08)
  renderer.render(scene,camera)
 }
 function projection(o,y){const v=V(o.x,height(o.x,o.z)+y,o.z).project(camera);return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2,v.z<1]}
 function unload(){
  for(const wall of roadWalls){const i=blocks.indexOf(wall);if(i>=0)blocks.splice(i,1)}
  const geometries=new Set(),materials=new Set(),textures=new Set()
  scene.traverse(o=>{
   if(o.geometry)geometries.add(o.geometry)
   if(o.material)for(const m of [].concat(o.material))materials.add(m)
   o.skeleton?.dispose()
   o.dispose?.()
  })
  for(const m of materials){
   for(const v of Object.values(m))if(v?.isTexture)textures.add(v)
   m.dispose()
  }
  for(const t of textures)t.dispose()
  for(const g of geometries)g.dispose()
  scene.clear();grass.dispose();dirt.dispose();groundTex.dispose();dirtTex.dispose()
 }
 return {key:'hogback',names,renderer,doors:[],render,projection,burst(){},unload}
}
