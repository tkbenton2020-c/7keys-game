import * as T from './vendor/three.module.js'
import {asset,actor,makeInstancedPool} from './view.js'
import {height,dist,obstacle,blocks} from './land.js'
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

export async function createBrokenHills(canvas,hero,progress,key,previous){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.1,118)
 const renderer=previous?.isWebGLRenderer?previous:new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 scene.background=new T.Color(0xd2b394);scene.fog=new T.FogExp2(0xd2b394,.011)
 scene.add(new T.HemisphereLight(0xffe7c2,0x5a3e2c,1.02))
 const sun=new T.DirectionalLight(0xffbe7b,3.05);sun.position.set(-22,28,16);scene.add(sun)

 // Real 3D models for Grokthar, Charli, Goblin Raiders, Watchtower, Raid Tents, Crates, Cart & Chest
 const names=[
  hero,'mel_villager','grokthar','charli','goblin_scavenger',
  'q_watchtower','prop_tent','prop_crates_stacked','barrel_crate_cluster',
  'supply_cart','storage_chest','campfire_stones','timber_fence',
  'q_pine_1','q_oak_3','mossy_boulder','shrub_02','fern_02',
  'wooden_signpost','tree_stump_logs','hunting_bow'
 ]
 const sources={};let loaded=0
 await Promise.all(names.map(async n=>{const g=await asset(n);const box=new T.Box3().setFromObject(g.scene);sources[n]={...g,box,size:box.getSize(new T.Vector3())};progress(++loaded,names.length)}))

 const texLoader=new T.TextureLoader()
 const [grass,dirt]=await Promise.all(['terrain-grass','terrain-dirt'].map(n=>texLoader.loadAsync('art/'+n+'.webp')))
 for(const t of [grass,dirt]){t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4}
 const groundTex=dirt.clone();groundTex.repeat.set(28,52);groundTex.needsUpdate=true
 const roadTex=dirt.clone();roadTex.repeat.set(1,1);roadTex.needsUpdate=true

 // Broken Hills terrain (92x168m covering z: 462..630) tinted warm dry ochre/terracotta
 const terrain=new T.PlaneGeometry(92,168,32,56);terrain.rotateX(-Math.PI/2);terrain.translate(0,0,546)
 const attr=terrain.attributes.position
 for(let i=0;i<attr.count;i++)attr.setY(i,height(attr.getX(i),attr.getZ(i)))
 terrain.computeVertexNormals()
 scene.add(new T.Mesh(terrain,new T.MeshStandardMaterial({map:groundTex,color:0xb98a63,roughness:.96,metalness:0})))

 // Dirt canyon trail
 const pos=[],uv=[],idx=[];let d=0
 for(let i=1;i<bhPath.length;i++){
  const [a,b]=bhPath[i-1],[c,e]=bhPath[i],L=Math.hypot(c-a,e-b),nx=(b-e)/L*2.55,nz=(c-a)/L*2.55,n=Math.max(2,Math.ceil(L/2.2))
  for(let k=0;k<=n;k++){
   const t=k/n,x=a+(c-a)*t,z=b+(e-b)*t,base=pos.length/3
   pos.push(x-nx,height(x-nx,z)+.065,z-nz,x+nx,height(x+nx,z)+.065,z+nz)
   uv.push(0,(d+L*t)/3.6,1,(d+L*t)/3.6)
   if(k)idx.push(base-2,base-1,base,base-1,base+1,base)
  }
  d+=L
 }
 const roadGeo=new T.BufferGeometry()
 roadGeo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 roadGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 roadGeo.setIndex(idx);roadGeo.computeVertexNormals()
 scene.add(new T.Mesh(roadGeo,new T.MeshStandardMaterial({map:roadTex,color:0x9c724f,roughness:.97,metalness:0})))

 const bhWalls=[]
 const addWall=(x,z,w,d=w)=>{const b=obstacle(x,z,w,d);bhWalls.push(b);return b}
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
 const addInst=(name,x,z,w,yaw=0,wall=0,y=0)=>{
  let list=instBuckets.get(name)
  if(!list){list=[];instBuckets.set(name,list)}
  list.push({x,z,w,yaw})
  if(wall)addWall(x,z,wall)
  if(name==='q_pine_1'||name==='q_oak_3'||name==='mossy_boulder')staticShadowItems.push({x,z,sx:w*.85,sz:w*1.15})
 }

 // === 1. Watchtower & Hanging Brass Alarm Bell (Camp Entrance Overlook, z: 514) ===
 const towerX=-8.2,towerZ=516.5
 const wt=prop('q_watchtower',towerX,towerZ,4.2,.18,2.2)
 wt.traverse(m=>{if(m.isMesh&&m.material){m.material=m.material.clone();m.material.color.setHex(0x6e4a2e)}})
 // Hanging brass alarm bell & taut rope on the watchtower's east beam facing the camp gate
 const bellAnchor=V(towerX+2.05,height(towerX,towerZ)+5.35,towerZ+.4)
 const bellHangY=height(towerX,towerZ)+3.85
 const bellRope=new T.Mesh(new T.CylinderGeometry(.04,.04,1.55,6),new T.MeshStandardMaterial({color:0xd8b16a,roughness:.9}))
 bellRope.position.set(bellAnchor.x,bellAnchor.y-.78,bellAnchor.z);scene.add(bellRope)
 const bellGroup=new T.Group()
 const brassMat=new T.MeshStandardMaterial({color:0xe5b74a,metalness:.55,roughness:.35})
 const bellBody=new T.Mesh(new T.ConeGeometry(.44,.64,12),brassMat)
 bellBody.position.y=.12;bellGroup.add(bellBody)
 const bellRim=new T.Mesh(new T.CylinderGeometry(.46,.52,.12,12),brassMat)
 bellRim.position.y=-.18;bellGroup.add(bellRim)
 bellGroup.position.set(bellAnchor.x,bellHangY,bellAnchor.z)
 scene.add(bellGroup)

 // === 2. Grokthar's Goblin Raid Camp (z: 526..568) ===
 // Camp palisade framing the entrance (wide 9m open gate at x: -4.5..4.5)
 for(const fx of [-16,-13,-10,-7,7,10,13,16]){
  addInst('timber_fence',fx,522,3.1,0,.45)
 }
 // Real 3D Raid Tents
 prop('prop_tent',-12.5,538,4.6,.55,2.4)
 prop('prop_tent',13.0,535,4.8,-.65,2.5)
 prop('prop_tent',10.5,551,4.2,-1.1,2.2)
 // Central crackling campfire + warm fire light
 prop('campfire_stones',0,541.5,1.8,0,.95)
 const fireFlame=new T.Mesh(new T.ConeGeometry(.42,1.15,7),new T.MeshBasicMaterial({color:0xff9838,transparent:true,opacity:.88}))
 at(fireFlame,0,541.5,.62);scene.add(fireFlame)
 // Stolen Pour Farm crates, barrels, and the Ledger Cart + Chest (10.5, 556)
 prop('prop_crates_stacked',-7.8,546,2.2,.35,1.3)
 prop('barrel_crate_cluster',6.8,532,1.8,-.5,1.1)
 prop('prop_crates_stacked',-9.2,531,1.9,.8,1.2)
 prop('supply_cart',12.5,558.5,4.0,-.75,2.2)
 prop('storage_chest',10.5,556.0,1.55,-.4,.9)
 // Warm golden glow marker over the stolen ledger chest when stage === 15
 const ledgerGlow=new T.Mesh(new T.OctahedronGeometry(.28,0),new T.MeshBasicMaterial({color:0xffdf75}))
 at(ledgerGlow,10.5,556.0,1.45);ledgerGlow.visible=false;scene.add(ledgerGlow)
 // Grokthar's raid banner pole (shows Thragmar's troll mark)
 const bannerPole=new T.Group()
 const poleM=new T.MeshStandardMaterial({color:0x4a3120,roughness:.9})
 const clothM=new T.MeshStandardMaterial({color:0x8c2420,roughness:.85,side:T.DoubleSide})
 const pole=new T.Mesh(new T.CylinderGeometry(.07,.09,4.2,7),poleM);pole.position.y=2.1;bannerPole.add(pole)
 const flag=new T.Mesh(new T.PlaneGeometry(1.3,1.8),clothM);flag.position.set(.7,3.1,0);bannerPole.add(flag)
 at(bannerPole,-4.2,547.5);scene.add(bannerPole);addWall(-4.2,547.5,.45)

 // === 3. Charli's Schoolhouse & Records Room (separate stop on the route to Sawmill Creek, z: 586..603) ===
 {
  const sx=-12.5, sz=594, sy=height(sx,sz)
  const school=new T.Group()
  const wallM=new T.MeshStandardMaterial({color:0xd8c3a0,roughness:.92})
  const timberM=new T.MeshStandardMaterial({color:0x593a23,roughness:.88})
  const roofM=new T.MeshStandardMaterial({color:0x5b3b2c,roughness:.85})
  const stoneM=new T.MeshStandardMaterial({color:0x7e776d,roughness:.95})
  const winM=new T.MeshStandardMaterial({color:0xffd88c,emissive:0xffa942,emissiveIntensity:.55,roughness:.4})
  const brassM=new T.MeshStandardMaterial({color:0xd8a63c,roughness:.35,metalness:.65})
  // Stone foundation & main schoolroom walls
  const found=new T.Mesh(new T.BoxGeometry(7.2,.6,9.2),stoneM);found.position.set(0,.3,0);school.add(found)
  const body=new T.Mesh(new T.BoxGeometry(6.8,3.3,8.6),wallM);body.position.set(0,2.2,0);school.add(body)
  // Timber corner posts & trim
  for(const [px,pz] of [[-3.38,-4.28],[3.38,-4.28],[-3.38,4.28],[3.38,4.28]]){
   const post=new T.Mesh(new T.BoxGeometry(.26,3.4,.26),timberM);post.position.set(px,2.2,pz);school.add(post)
  }
  // Pitched gabled roof
  const roofL=new T.Mesh(new T.BoxGeometry(4.4,.22,9.4),roofM);roofL.position.set(-1.8,4.75,0);roofL.rotation.z=.52;school.add(roofL)
  const roofR=new T.Mesh(new T.BoxGeometry(4.4,.22,9.4),roofM);roofR.position.set(1.8,4.75,0);roofR.rotation.z=-.52;school.add(roofR)
  // Schoolhouse belfry bell-tower & brass schoolbell
  const belfry=new T.Mesh(new T.BoxGeometry(1.5,1.4,1.5),timberM);belfry.position.set(1.2,6.0,0);school.add(belfry)
  const cap=new T.Mesh(new T.ConeGeometry(1.3,1.0,4),roofM);cap.position.set(1.2,7.15,0);cap.rotation.y=Math.PI/4;school.add(cap)
  const sbell=new T.Mesh(new T.ConeGeometry(.24,.36,8),brassM);sbell.position.set(1.2,5.85,0);school.add(sbell)
  // East-facing front porch, steps & Records Room doorway facing the Sawmill Creek road
  const porch=new T.Mesh(new T.BoxGeometry(2.0,.28,4.6),timberM);porch.position.set(4.3,.45,0);school.add(porch)
  const step=new T.Mesh(new T.BoxGeometry(.7,.18,2.4),timberM);step.position.set(5.45,.16,0);school.add(step)
  const door=new T.Mesh(new T.BoxGeometry(.18,2.3,1.35),timberM);door.position.set(3.42,1.72,0);school.add(door)
  const signBoard=new T.Mesh(new T.BoxGeometry(.14,.46,2.5),timberM);signBoard.position.set(3.52,3.25,0);school.add(signBoard)
  // Warm glowing schoolhouse windows (east front & north/south sides)
  for(const wz of [-2.4,2.4]){
   const wf=new T.Mesh(new T.BoxGeometry(.12,1.1,1.1),winM);wf.position.set(3.42,2.15,wz);school.add(wf)
  }
  for(const wx of [-1.4,1.4]){
   const wn=new T.Mesh(new T.BoxGeometry(1.1,1.1,.12),winM);wn.position.set(wx,2.15,-4.32);school.add(wn)
   const ws=new T.Mesh(new T.BoxGeometry(1.1,1.1,.12),winM);ws.position.set(wx,2.15,4.32);school.add(ws)
  }
  school.position.set(sx,sy,sz)
  scene.add(school)
  addWall(sx,sz,4.2,4.8)
  staticShadowItems.push({x:sx,z:sz,sx:9.5,sz:11.5})
  // Schoolyard sign & fence framing the roadside pull-off
  prop('wooden_signpost',-3.6,588.5,1.25,.5,.35)
  addInst('timber_fence',-10.5,586.8,3.1,0,.45)
  addInst('timber_fence',-14.0,586.8,3.1,0,.45)
  addInst('timber_fence',-10.5,601.2,3.1,0,.45)
  addInst('timber_fence',-14.0,601.2,3.1,0,.45)
 }

 // Road signs
 prop('wooden_signpost',3.8,482,1.2,-.3,.35)
 prop('wooden_signpost',8.0,611,1.2,.25,.35)
 prop('tree_stump_logs',-14.5,563,2.0,.4,1.1)

 // Scattered Broken Hills boulders, scrub pines, bushes & ferns (instanced)
 let seed=911
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(let i=0;i<210;i++){
  const x=rnd()*72-36,z=475+rnd()*140
  if(pathDistance(x,z,bhPath)<4.6)continue
  if(Math.hypot(x,z-544)<19.5)continue // keep raid camp arena clear
  if(Math.hypot(x-towerX,z-towerZ)<6||Math.hypot(x+11,z-594)<11.5)continue
  const kind=rnd()<.42?'mossy_boulder':rnd()<.68?'q_pine_1':rnd()<.82?'q_oak_3':rnd()<.92?'shrub_02':'fern_02'
  const w=kind==='q_pine_1'||kind==='q_oak_3'?4.8+rnd()*3.8:kind==='mossy_boulder'?1.8+rnd()*2.2:.85+rnd()*.9
  addInst(kind,x,z,w,rnd()*6.28,kind==='mossy_boulder'?w*.48:kind==='q_pine_1'||kind==='q_oak_3'?.7:0)
 }

 const instPools=[]
 for(const [name,list] of instBuckets){
  const pool=makeInstancedPool(scene,name,sources[name].scene,list,-0.08)
  instPools.push(pool)
 }
 const updateBHPerimeter=await buildPerimeter(scene,'brokenhills')

 // Actors: Hero, Mel (with hunting_bow), Grokthar (real 3D boss!), Charli (real 3D!), 2 Goblin Raiders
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
 createSecretProp(scene,24,534,height(24,534),{yaw:-Math.PI*.5,locked:true})
 const mel=actor(sources.mel_villager,1.72,false)
 const grokthar=actor(sources.grokthar,2.42,false)
 const charli=actor(sources.charli,1.72,false)
 charli.g.visible=false // appears at camp road once Grokthar is defeated (keeps combat tris <115k!)
 mel.g.visible=(activeHeroKey!=='mel_playable');scene.add(lead.g,mel.g,grokthar.g,charli.g)

 const bow=sources.hunting_bow.scene.clone()
 bow.scale.setScalar(.92/Math.max(1e-3,sources.hunting_bow.size.x,sources.hunting_bow.size.y,sources.hunting_bow.size.z))
 bow.rotation.set(0,Math.PI/2,Math.PI/2)
 mel.g.add(bow);bow.position.set(.26,1.15,.22)

 // Flying arrow when Mel severs the alarm bell rope
 const arrow=new T.Group()
 const shaft=new T.Mesh(new T.CylinderGeometry(.022,.022,.92,6),new T.MeshBasicMaterial({color:0xe8c488}))
 shaft.rotation.x=Math.PI/2;arrow.add(shaft)
 const fletch=new T.Mesh(new T.ConeGeometry(.075,.18,4),new T.MeshBasicMaterial({color:0xff7b42}))
 fletch.rotation.x=-Math.PI/2;fletch.position.z=-.44;arrow.add(fletch)
 arrow.visible=false;scene.add(arrow)

 // Squire-only ground helper / boss telegraph ring (NEVER shown on Normal/Warrior/Hero!)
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

  // Campfire flicker
  fireFlame.scale.set(1+.12*Math.sin(time*11),1+.18*Math.cos(time*14),1+.12*Math.sin(time*9))

  // Hero & Mel
  const heroWielding=Boolean(p.weaponTime>0||p.swing>0||p.guard>0||foes.some(e=>e.hp>0&&dist(e,p)<12))
  placeActor(lead,p,dt,heroWielding)
  heroWeapon.update(lead,p,dt,s.gear?.hand||'stick',height(p.x,p.z),heroWielding,s.gear?.offhand||null)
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

  // Flying arrow for Mel's bell shot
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
   // Clear visual windup silhouette on Normal/Hero (leans back & shakes before heavy smash)
   grokthar.g.rotation.x=gFoe.wind>0?-.24:gFoe.swing>0?.28:0
   grokthar.g.rotation.z=gFoe.wind>0?Math.sin(time*24)*.12:0
   bossRing.visible=isSquire&&(gFoe.wind>0||gFoe.swing>0)
   if(bossRing.visible)at(bossRing,gFoe.x,gFoe.z,.12)
  }else{
   grokthar.g.visible=false
   bossRing.visible=false
  }

  // Goblin raiders
  for(let i=0;i<raiders.length;i++){
   const rf=foes.find(f=>f.id===i&&f.hp>0)
   raiders[i].g.visible=!!rf
   if(!rf)continue
   placeActor(raiders[i],rf,dt)
   raiders[i].g.rotation.z=rf.wind>0?Math.sin(time*22)*.14:0
  }

  // Charli waits at her Schoolhouse (-6.8, 594), a separate stop on the route to Sawmill Creek
  charli.g.visible=Math.hypot(p.x-(-6.8),p.z-594)<44
  if(charli.g.visible){
   at(charli.g,-6.8,594)
   charli.g.rotation.y=Math.atan2(p.x-(-6.8),p.z-594)
  }

  // Ledger chest glow marker
  ledgerGlow.visible=c.stage===15
  if(ledgerGlow.visible){
   ledgerGlow.position.y=height(10.5,556)+1.45+Math.sin(time*4)*.16
   ledgerGlow.rotation.y=time*2
  }

  // Squire-only ground helper ring
  ring.visible=!!(isSquire&&goal&&goal.z>=460)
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
  updateBHPerimeter.update(p.x,p.z)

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
  if(grokthar.g.visible)pushShadow(grokthar.g.position.x,grokthar.g.position.z,3.1,4.4)
  if(charli.g.visible)pushShadow(-6.8,594,1.8,2.6)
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
  const v=V(o.x,height(o.x,o.z)+y,o.z).project(camera)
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
  scene.clear();grass.dispose();dirt.dispose();groundTex.dispose();roadTex.dispose()
 }
 return {key:'brokenhills',names,renderer,doors:[],render,projection,burst,unload,setHero,get lead(){return lead},heroWeapon,get heroGear(){return heroGear}}
}
