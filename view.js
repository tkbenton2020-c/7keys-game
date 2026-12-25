import { buildApproach, buildCoopChickens, buildFarmRidges, farmViewWeight, paintFarmApproach } from './farm/approach.js?v=20261224l'
import {quadruped} from './wolf.js'
import {getDetailMaterials,makeTexBuilder} from './farm/building_detail.js?v=20261221b'
import {dressTrails,terrainGrain,createCastShadowTexture,SUN_SHADOW_YAW,SUN_SHADOW_DIR} from './world_detail.js'
import {createTools} from './tools3d.js'
import {area,quests,scenery} from './regions.js'
import {landmarks} from './landmarks.js'
import {rig,folk} from './life.js'
import {homes,obstacle,blocks} from './land.js'
import {buildWalkableFarmhouse,buildWalkableBarn,createBuildingMaterials} from './farm/buildings.js?v=20261224l'
import {foxBaitSpot} from './chapter1-progress.js'
import {buildPerimeter} from './perimeter.js'
import {createHeroWeapon,createSecretProp} from './weapon3d.js'
import {createHeroGear} from './gear3d.js'
const baseCount=blocks.length
import * as T from './vendor/three.module.js'
import {GLTFLoader} from './vendor/addons/GLTFLoader.js'
import {MeshoptDecoder} from './vendor/addons/meshopt_decoder.module.js'
import {clone} from './vendor/addons/SkeletonUtils.js'
import {height,modelList,routes,rand,clamp,dist,spots,road} from './land.js'
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const loaded=new Map()
// Mobile 21: use the real lightweight q_pine_1 (439 tris), q_oak_3 (786 tris), q_autumn_1 (562 tris) GLBs directly
export function asset(name){
 if(!loaded.has(name))loaded.set(name,loader.loadAsync('models/'+name+'.glb').catch(err=>{loaded.delete(name);throw err}))
 return loaded.get(name)
}
const vector=(...args)=>new T.Vector3(...args)
function place(g,x,z,off=0){g.position.set(x,height(x,z)+off,z);return g}
function texture(size,draw){
 const c=document.createElement('canvas');c.width=c.height=size
 draw(c.getContext('2d'),size)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
const meadowCache=new Map()
function meadow(yard){
 const ck=yard?'yard':'farm'
 if(meadowCache.has(ck))return meadowCache.get(ck)
 const t=texture(1024,(g,n)=>{
 g.scale(n/480,n/480);g.translate(240,240);g.fillStyle=yard?'#819369':'#789e55';g.fillRect(-240,-240,480,480)
 const blotchCols=['#cace6338','#20635238','#5697523a','#b1bb5338']
 for(let k=0;k<4;k++){
  g.fillStyle=blotchCols[k]
  g.beginPath()
  for(let i=0;i<500;i++){
   const x=rand()*480-240,z=rand()*480-240,r=rand()*5.5+1.2
   g.moveTo(x+r,z);g.arc(x,z,r,0,Math.PI*2)
  }
  g.fill()
 }
 function circle(x,z,r,c){g.beginPath();g.arc(x,z,r,0,Math.PI*2);g.fillStyle=c;g.fill()}
 for(let i=0;i<21;i++){g.fillStyle=i%2?'#b28642':'#dfba52';g.fillRect(-25,-44+i,52,1)}
 g.lineJoin=g.lineCap='round'
 for(let [width,color] of [[5,'#99834955'],[4,'#b3985f99'],[3.15,'#c5975b'],[2.4,'#d8ac72']]){
  g.lineWidth=width*1.55;g.strokeStyle=color
  for(let route of routes){g.beginPath();route.forEach(([x,z])=>g.lineTo(x,z));g.stroke()}
  circle(0,157,6+width/2,color);circle(-40,-52,3+width/2,color)
 }
 for(let pass=0;pass<2;pass++){
  g.fillStyle=pass?'#3d321c22':'#fff3b02d'
  g.beginPath()
  for(let i=0;i<2200;i++){
   const x=rand()*480-240,z=rand()*480-240,r=rand()*.24+.06
   g.moveTo(x+r,z);g.arc(x,z,r,0,Math.PI*2)
  }
  g.fill()
 }
 // Mobile 40: rutted wagon tracks + cobbled stone courtyard pads (Training Yard & Pour Farm) + wildflower speckles
 g.lineWidth=1.15;g.strokeStyle='#7a5a3248'
 for(let route of routes){
  for(const off of [-.75,.75]){
   g.beginPath();route.forEach(([x,z],i)=>i?g.lineTo(x+off,z+off*.5):g.moveTo(x+off,z+off*.5));g.stroke()
  }
 }
 // Warm cobbled stone pad around Training Yard dummy & Ed's forge (0..9, 151..162) and Pour Farm yard (-43..-33, -55..-45)
 const pads=yard?[{x:2.5,z:156,rx:9.5,rz:7.2}]:[{x:-38,z:-50,rx:8.5,rz:6.8}]
 for(const pad of pads){
  g.save();g.translate(pad.x,pad.z)
  const grd=g.createRadialGradient(0,0,1.2,0,0,pad.rx)
  grd.addColorStop(0,'#b69e76cc');grd.addColorStop(.72,'#9c856099');grd.addColorStop(1,'#81725400')
  g.fillStyle=grd;g.beginPath();g.ellipse(0,0,pad.rx,pad.rz,0,0,Math.PI*2);g.fill()
  for(let i=0;i<95;i++){
   const ang=rand()*Math.PI*2,rad=Math.sqrt(rand())
   const sx=Math.cos(ang)*rad*(pad.rx-1.1),sz=Math.sin(ang)*rad*(pad.rz-1.0)
   g.fillStyle=i%3===0?'#8d806c99':i%3===1?'#a5978288':'#6e645677'
   g.beginPath();g.ellipse(sx,sz,.45+rand()*.35,.32+rand()*.25,rand()*3,0,Math.PI*2);g.fill()
  }
  g.restore()
 }
 // Wildflower speckles in meadows
 for(const [fc,cnt] of [['#fff3a844',520],['#f5c47a3a',360],['#c8d8ff34',240]]){
  g.fillStyle=fc;g.beginPath()
  for(let i=0;i<cnt;i++){const x=rand()*480-240,z=rand()*480-240,r=.22+rand()*.16;g.moveTo(x+r,z);g.arc(x,z,r,0,Math.PI*2)}
  g.fill()
 }
 if(!yard)paintFarmApproach(g)
 let shore=g.createLinearGradient(-144,0,-129,0);shore.addColorStop(0,'#ebce92');shore.addColorStop(1,'#e4ce9000');g.fillStyle=shore;g.fillRect(-240,-240,111,480)
 for(const b of modelList){
  if(!/^q_(pine|oak|autumn)/.test(b.name))continue
  g.save();g.translate(b.x+b.w*.38,b.z-b.w*.24);g.rotate(-.58);g.scale(b.w*.82,b.w*.35)
  g.fillStyle='#13263c55';g.beginPath();g.arc(0,0,.92,0,Math.PI*2);g.fill();g.restore()
 }
 g.fillStyle='#15232258'
 g.beginPath()
 for(let b of modelList){
  const r=b.w*.46
  g.moveTo(b.x+r,b.z);g.arc(b.x,b.z,r,0,Math.PI*2)
 }
 g.fill()
 })
 t.userData.cached=true
 meadowCache.set(ck,t)
 return t
}
export function actor(source,h,noCull=false){
 const g=new T.Group(),m=clone(source.scene);if(noCull)m.traverse(o=>{if(o.isMesh)o.frustumCulled=false});m.updateMatrixWorld(true);const box=new T.Box3().setFromObject(m,true)
 const sz=box.getSize(vector()),c=box.getCenter(vector())
 const unit=h/sz.y
 g.add(m);m.scale.multiplyScalar(unit);m.position.sub(vector(c.x,box.min.y,c.z).multiplyScalar(unit))
 const mixer=new T.AnimationMixer(m),actions={}
 for(let clip of source.animations){
  const a=clip.clone()
  for(let track of a.tracks)if(/Hips.position$/.test(track.name)){
   const v=track.values
   for(let i=3;i<v.length;i+=3){v[i]=v[0];v[i+2]=v[2]}
  }
  actions[a.name.toLowerCase()]=mixer.clipAction(a)
 }
 const arms=['Left','Right'].flatMap((side,index)=>{
  const joint=m.getObjectByName('mixamorig'+side+'Arm')||m.getObjectByName(side+'Arm')
  const wrist=m.getObjectByName('mixamorig'+side+'Hand')||m.getObjectByName(side+'Hand')
  return joint&&wrist?[{joint,wrist,outward:index===0?1:-1,base:new T.Quaternion(),adjusted:false}]:[]
 })
 // Build anatomical palm-grip socket in rest pose BEFORE first animation update
 g.updateMatrixWorld(true)
 const hand=m.getObjectByName('mixamorigRightHand')||m.getObjectByName('mixamorig:RightHand')||m.getObjectByName('RightHand')
 let handSocket=null
 if(hand){
  handSocket=new T.Object3D()
  handSocket.name='WeaponHandSocket'
  const m4=m.getObjectByName('mixamorigRightHandMiddle4')||m.getObjectByName('mixamorig:RightHandMiddle4')||m.getObjectByName('RightHandMiddle4')
  const i1=m.getObjectByName('mixamorigRightHandIndex1')||m.getObjectByName('RightHandIndex1')
  const p1=m.getObjectByName('mixamorigRightHandPinky1')||m.getObjectByName('RightHandPinky1')
  const m1=m.getObjectByName('mixamorigRightHandMiddle1')||m.getObjectByName('RightHandMiddle1')
  const wPos=hand.getWorldPosition(new T.Vector3())
  let gripWorld=null, worldQuat=null
  const isMaleFist=Boolean(m.getObjectByName('male_warrior'))
  const isFemaleFist=Boolean(m.getObjectByName('female_warrior'))
  if(isMaleFist||isFemaleFist){
   // Exact sculpted closed-fist grip cavity in RightHand bone-local space (Mobile 32)
   if(isMaleFist){
    handSocket.position.set(-0.03152,0.08800,0.03696)
    handSocket.quaternion.set(0.69099,0.69099,0.15011,0.15011).normalize()
   }else{
    handSocket.position.set(-0.00562,0.07234,0.06114)
    handSocket.quaternion.set(0.70700,0.70700,0.01248,0.01248).normalize()
   }
  }else if(m4 && !i1){
   const fPos=m4.getWorldPosition(new T.Vector3())
   const handLen=fPos.distanceTo(wPos)
   const fing=fPos.clone().sub(wPos).normalize()
   const bladeY=new T.Vector3(0,0,1).addScaledVector(fing,-fing.z).normalize()
   const palmIn=new T.Vector3().crossVectors(bladeY,fing).normalize()
   gripWorld=wPos.clone().addScaledVector(fing,handLen*0.52).addScaledVector(palmIn,0.019)
   const edgeX=fing.clone().addScaledVector(bladeY,-fing.dot(bladeY)).normalize()
   const flatZ=new T.Vector3().crossVectors(edgeX,bladeY).normalize()
   worldQuat=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(edgeX,bladeY,flatZ))
  }else if(i1&&p1&&m1){
   const iPos=i1.getWorldPosition(new T.Vector3())
   const pPos=p1.getWorldPosition(new T.Vector3())
   const mPos=m1.getWorldPosition(new T.Vector3())
   const fing=mPos.clone().sub(wPos).normalize()
   const bladeY=iPos.clone().sub(pPos).normalize()
   // Palm-inward is bladeY x fing (opposite of back-of-hand fing x bladeY)
   const palmIn=new T.Vector3().crossVectors(bladeY,fing).normalize()
   gripWorld=iPos.clone().add(pPos).multiplyScalar(.5).addScaledVector(palmIn,.032).addScaledVector(fing,.012)
   const edgeX=fing.clone().addScaledVector(bladeY,-fing.dot(bladeY)).normalize()
   const flatZ=new T.Vector3().crossVectors(edgeX,bladeY).normalize()
   worldQuat=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(edgeX,bladeY,flatZ))
    }else{
   const rfa=m.getObjectByName('mixamorigRightForeArm')||m.getObjectByName('mixamorig:RightForeArm')||m.getObjectByName('RightForeArm')
   if(rfa){
    const ePos=rfa.getWorldPosition(new T.Vector3())
    const fing=wPos.clone().sub(ePos).normalize()
    const bladeY=new T.Vector3(0,0,1).addScaledVector(fing,-fing.z).normalize()
    const palmIn=new T.Vector3().crossVectors(bladeY,fing).normalize()
    gripWorld=wPos.clone().addScaledVector(fing,0.082).addScaledVector(palmIn,0.016)
    const edgeX=fing.clone().addScaledVector(bladeY,-fing.dot(bladeY)).normalize()
    const flatZ=new T.Vector3().crossVectors(edgeX,bladeY).normalize()
    worldQuat=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(edgeX,bladeY,flatZ))
   }
  }
  if(gripWorld && worldQuat){
   const handWorldQuat=hand.getWorldQuaternion(new T.Quaternion())
   handSocket.position.copy(hand.worldToLocal(gripWorld))
   handSocket.quaternion.copy(handWorldQuat.invert().multiply(worldQuat))
  }
  hand.add(handSocket)
 }
 // Build anatomical left-arm shield socket & left-hand bow socket in rest pose (Mobile 33)
 const leftForeArm=m.getObjectByName('mixamorigLeftForeArm')||m.getObjectByName('mixamorig:LeftForeArm')||m.getObjectByName('LeftForeArm')
 const leftHand=m.getObjectByName('mixamorigLeftHand')||m.getObjectByName('mixamorig:LeftHand')||m.getObjectByName('LeftHand')
 let leftArmSocket=null,leftHandSocket=null
 if(leftForeArm&&leftHand){
  leftArmSocket=new T.Object3D();leftArmSocket.name='LeftShieldSocket'
  const faWorldQuat=leftForeArm.getWorldQuaternion(new T.Quaternion())
  const ePos=leftForeArm.getWorldPosition(new T.Vector3())
  const wPos=leftHand.getWorldPosition(new T.Vector3())
  const armDir=wPos.clone().sub(ePos).normalize()
  // Outer dorsal/lateral face of the left forearm (away from body/chest, boss facing outward & slightly forward in combat stance)
  const rawOut=new T.Vector3(-0.92,0,-0.39).normalize().applyQuaternion(faWorldQuat)
  const outDir=rawOut.addScaledVector(armDir,-rawOut.dot(armDir)).normalize()
  const sideX=new T.Vector3().crossVectors(armDir,outDir).normalize()
  const shieldWorldPos=ePos.clone().lerp(wPos,0.62).addScaledVector(outDir,0.088)
  const shieldWorldQuat=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(sideX,armDir,outDir))
  leftArmSocket.position.copy(leftForeArm.worldToLocal(shieldWorldPos))
  leftArmSocket.quaternion.copy(faWorldQuat.clone().invert().multiply(shieldWorldQuat))
  leftForeArm.add(leftArmSocket)
 }
 if(leftHand){
  leftHandSocket=new T.Object3D();leftHandSocket.name='LeftBowSocket'
  const wPos=leftHand.getWorldPosition(new T.Vector3())
  const ePos=leftForeArm?leftForeArm.getWorldPosition(new T.Vector3()):wPos.clone().add(new T.Vector3(-0.25,0,0))
  const armDir=wPos.clone().sub(ePos).normalize()
  const bowUp=new T.Vector3(0,0,1).addScaledVector(armDir,-armDir.z).normalize()
  const bowFwd=new T.Vector3().crossVectors(armDir,bowUp).normalize()
  const bowSide=new T.Vector3().crossVectors(bowUp,bowFwd).normalize()
  const bowWorldPos=wPos.clone().addScaledVector(armDir,0.055)
  const bowWorldQuat=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(bowSide,bowUp,bowFwd))
  const lhWorldQuat=leftHand.getWorldQuaternion(new T.Quaternion())
  leftHandSocket.position.copy(leftHand.worldToLocal(bowWorldPos))
  leftHandSocket.quaternion.copy(lhWorldQuat.invert().multiply(bowWorldQuat))
  leftHand.add(leftHandSocket)
 }
 const from=vector(),to=vector(),wrist=vector()
 const rotation=new T.Quaternion(),inverseParent=new T.Matrix4(),correction=new T.Quaternion()
 const hasNativeMeshy=Boolean(actions.combat_idle)
 let current,relax=0
 const animState={activeClip:'idle'}
 function play(key,dt,progress,combat=false){
  const resolvedKey=(key==='idle'&&combat&&actions.combat_idle)?'combat_idle':key
  animState.activeClip=resolvedKey
  for(const arm of arms){
   if(arm.adjusted){arm.joint.quaternion.copy(arm.base);arm.adjusted=false}
  }
  let a=actions[resolvedKey]||actions[key]||actions.idle||actions.walk||Object.values(actions)[0]
  const isOneShot=['slash','attack_high','heavy','combo','block','dodge','cast','cast_heavy','shoot','impact','jump','dig'].includes(resolvedKey)
  if(a&&(current!==a||(isOneShot&&resolvedKey!=='block'&&a.time>=a.getClip().duration*.95))){
   if(current&&current!==a)current.fadeOut(.08)
   a.reset().fadeIn(.08).play()
   if(isOneShot){
    a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true
    const dur=resolvedKey==='heavy'?.62:resolvedKey==='combo'?.72:resolvedKey==='block'?.36:resolvedKey==='dodge'?.46:resolvedKey==='cast'||resolvedKey==='cast_heavy'||resolvedKey==='shoot'?.58:.46
    a.setDuration(dur)
   }
   current=a
  }
  if(progress!=null&&current){
   current.stopFading().setEffectiveWeight(1)
   current.time=current.getClip().duration*progress
   mixer.update(0)
  }else mixer.update(dt)
  // Native Meshy Idle already has natural relaxed arms; only use arm-relax fallback on legacy NPC rigs
  relax=(!hasNativeMeshy&&resolvedKey==='idle'&&!combat)?(dt>0?Math.min(1,relax+dt*7):relax):0
  if(!relax)return
  g.getWorldQuaternion(rotation)
  for(const arm of arms){
   const {joint,wrist:handBone,outward,base}=arm
   joint.getWorldPosition(from)
   handBone.getWorldPosition(wrist)
   from.negate().add(wrist).normalize()
   to.set(outward*.23,-.96,.15).normalize().applyQuaternion(rotation)
   inverseParent.copy(joint.parent.matrixWorld).invert()
   from.transformDirection(inverseParent)
   to.transformDirection(inverseParent)
   correction.setFromUnitVectors(from,to)
   base.copy(joint.quaternion)
   joint.quaternion.premultiply(correction).slerp(base,1-relax*.86)
   arm.adjusted=true
  }
 }
 play('idle',.12)
 const bones={
  leftArm:m.getObjectByName('mixamorigLeftArm')||m.getObjectByName('LeftArm'),
  rightArm:m.getObjectByName('mixamorigRightArm')||m.getObjectByName('RightArm'),
  leftLeg:m.getObjectByName('mixamorigLeftUpLeg')||m.getObjectByName('LeftUpLeg'),
  rightLeg:m.getObjectByName('mixamorigRightUpLeg')||m.getObjectByName('RightUpLeg'),
  spine:m.getObjectByName('mixamorigSpine1')||m.getObjectByName('mixamorigSpine')||m.getObjectByName('Spine')
 }
 return {g,m,play,hand,handSocket,leftForeArm,leftHand,leftArmSocket,leftHandSocket,bones,animState}
}

// Helper: build dynamic distance-culled InstancedMesh groups from a GLB asset
export function makeInstancedPool(scene, name, srcScene, items, yOff=-0.08, tint=null){
 srcScene.updateMatrixWorld(true)
 const box=new T.Box3().setFromObject(srcScene)
 const sz=box.getSize(vector()), mid=box.getCenter(vector())
 const maxDim=Math.max(sz.x,sz.y,sz.z)||1
 const subs=[]
 srcScene.traverse(m=>{
  if(m.isMesh){
   let mat=m.material
   if(tint!=null){
    mat=Array.isArray(mat)?mat.map(x=>{const c=x.clone();c.color.set(tint);return c}):(()=>{const c=mat.clone();c.color.set(tint);return c})()
   }
   const im=new T.InstancedMesh(m.geometry,mat,Math.max(1,items.length))
   im.count=0;im.frustumCulled=false;scene.add(im)
   subs.push({im,localMat:m.matrixWorld.clone()})
  }
 })
 const normMat=new T.Matrix4(), groupMat=new T.Matrix4(), rotY=new T.Matrix4(), tmp=new T.Matrix4()
 const prepared=items.map(it=>{
  const k=it.w/maxDim
  normMat.makeTranslation(-mid.x*k,-box.min.y*k,-mid.z*k).multiply(tmp.makeScale(k,k,k))
  groupMat.makeTranslation(it.x,height(it.x,it.z)+yOff,it.z).multiply(rotY.makeRotationY(it.yaw||0))
  const baseMat=groupMat.clone().multiply(normMat)
  return {x:it.x,z:it.z,w:it.w,h:sz.y*k,baseMat,isTree:/^q_(pine|oak|autumn)/.test(name)}
 })
 return {name,subs,prepared}
}

export async function create(canvas,hero,progress,key='yard',previous){
 const yard=key==='yard'
 const residents=folk.filter(f=>area(f)===key)
 const models=modelList.filter(b=>yard?b.z>65:b.z<127).concat(scenery(key))
 for(const n of quests[key].nodes)models.push({name:yard?'shield':'q_hay',x:n.x,z:n.z,w:yard?1.35:1.12,yaw:.25,node:n})

 const renderer=previous||new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),tools=createTools(scene),camera=new T.PerspectiveCamera(47,1,.15,165)
 const hemi=new T.HemisphereLight(0xfff3d8,0x446057,1.02),sun=new T.DirectionalLight(0xffd796,2.95)
 sun.position.set(-18,24,14);scene.add(sun,hemi)
 scene.background=new T.Color(0xf7d8a3);scene.fog=new T.FogExp2(0xf5dbb0,.0175)
 const fire=new T.PointLight(0xff7425,0,15,1.4);place(fire,60,-120,2);scene.add(fire)
 const names=[...new Set(['male',...residents.map(a=>a.model),'timberfang_wolf','goblin_scavenger',...(!yard?['fox']:[]),...models.map(b=>b.name)])]
 let done=0
 await Promise.all(names.map(async name=>{await asset(name);progress(++done,names.length)}))
 const start=yard?48:-240,end=yard?240:144
 const ground=new T.PlaneGeometry(480,end-start,240,(end-start)/2)
 ground.rotateX(-Math.PI/2);ground.translate(0,0,(start+end)/2)
 const uv=ground.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setY(i,(240-ground.attributes.position.getZ(i))/480)
 const animate=landmarks(scene,yard)
 const perimeter=await buildPerimeter(scene,key)
 const approach=yard?null:buildApproach(scene)
 const coopChickens=yard?null:buildCoopChickens(scene)
 const ridges=yard?null:buildFarmRidges(scene)
 const pos=ground.attributes.position
 for(let i=0;i<pos.count;i++)pos.setY(i,height(pos.getX(i),pos.getZ(i)))
 ground.computeVertexNormals()
 const map=meadow(yard);map.anisotropy=4
 const surface=new T.MeshStandardMaterial({map,roughness:.96,metalness:0})
 terrainGrain(surface)
 dressTrails(scene,yard)
 // Mobile 21: 48x48 terrain patches (cuts terrain draw calls 4x while preserving tight culling)
 const terrain=[]
 const rows=(end-start)/2
 for(let row=0;row<rows;row+=48){
  const rSpan=Math.min(48,rows-row)
  for(let col=0;col<240;col+=48){
   const cSpan=Math.min(48,240-col)
   const patch=new T.BufferGeometry(),ids=[]
   for(const [name,attr] of Object.entries(ground.attributes))patch.setAttribute(name,attr)
   for(let j=0;j<rSpan;j++){
    const k=((row+j)*240+col)*6
    ids.push(...ground.index.array.subarray(k,k+cSpan*6))
   }
   patch.setIndex(ids)
   const center=vector(col*2-240+cSpan,0,start+row*2+rSpan)
   patch.boundingSphere=new T.Sphere(center,68)
   const mesh=new T.Mesh(patch,surface)
   terrain.push({mesh,center,x0:col*2-240,x1:col*2-240+cSpan*2,z0:start+row*2,z1:start+(row+rSpan)*2});scene.add(mesh)
  }
 }
 const detail=new Image()
 detail.onload=()=>{
  const tex=new T.Texture(detail)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.repeat.set(160,160);tex.anisotropy=4;tex.needsUpdate=true
  surface.normalMap=tex;surface.normalScale.set(1.18,1.18);surface.needsUpdate=true
 }
 detail.src='art/grass_path_2_nor.webp'
 const sea=new T.Mesh(new T.PlaneGeometry(99,490),new T.MeshPhongMaterial({color:0x0c4459,shininess:80,specular:0x4f9fb4,fog:false}))
 sea.rotation.x=-Math.PI/2;sea.position.set(-182,-1.62,0);scene.add(sea)
 const waveMat=new T.MeshBasicMaterial({color:0xbfe6df,transparent:true,opacity:.42})
 let waves=[]
 for(let i=0;i<3;i++){
  let strip=new T.Mesh(new T.PlaneGeometry(.22,480),waveMat);strip.rotation.x=-Math.PI/2;strip.position.y=-1.55;scene.add(strip);waves.push(strip)
 }
 // Lush grass & wheat binned into 32m cells (fewer draw calls, tight 48m cull)
 const verts=[],colors=[]
 for(let i=0;i<8800;i++){
  let x=rand()*305-145,z=rand()*(end-start)+start
  if(x< -132||road(x,z)<1.7||Math.hypot(x,z-157)<8||homes.some(o=>Math.hypot(o.x-x,o.z-z)<7))continue
  const y=height(x,z)-.045,h=.11+rand()*.32
  const col=new T.Color(i%13===0?0xffdb73:i%19===0?0xb5a2fc:rand()>.6?0xacc85c:0x58944b)
  for(let j=0;j<2;j++){
   const a=rand()*Math.PI*2,dx=Math.cos(a)*.04,dz=Math.sin(a)*.04
   const bend=(rand()-.5)*.14
   verts.push(x-dx,y,z-dz,x+dx,y,z+dz,x+bend,y+h*(.68+rand()*.44),z+bend*.65)
   for(let k of [.5,.72,1.04])colors.push(col.r*k,col.g*k,col.b*k)
  }
 }
 for(let i=0;!yard&&i<2600;i++){
  const x=rand()*52-25,z=-43+2*(i%10)+rand()*.68
  if(road(x,z)<2.8)continue
  const y=height(x,z)-.06,h=.52+rand()*.48
  verts.push(x-.028,y,z,x+.028,y,z,x+.09,y+h,z+.035,x,y,z-.028,x,y,z+.028,x+.07,y+h,z)
  for(let j=0;j<2;j++)colors.push(.24,.14,.03,.62,.38,.035,1,.84,.22)
  const tx=x+.08,tz=z+.03
  verts.push(tx-.048,y+h*.75,tz,tx+.048,y+h*.75,tz,tx,y+h+.1,tz)
  colors.push(.62,.39,.08,.79,.54,.15,1,.82,.35)
 }
 const cells=new Map()
 for(let i=0;i<verts.length;i+=9){
  const cx=Math.floor(verts[i]/48),cz=Math.floor(verts[i+2]/48),id=cx+','+cz
  if(!cells.has(id))cells.set(id,{x:cx*48+24,z:cz*48+24,points:[],tints:[]})
  const cell=cells.get(id)
  for(let k=0;k<9;k++){cell.points.push(verts[i+k]);cell.tints.push(colors[i+k])}
 }
 const grass=[],blades=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 for(const {x,z,points,tints} of cells.values()){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  geo.computeBoundingSphere()
  const mesh=new T.Mesh(geo,blades)
  grass.push({mesh,x,z});scene.add(mesh)
 }
 cells.clear()

 const props=[],bounds=new Map(),staticBuckets=new Map()
 blocks.length=baseCount
 const mats=!yard&&createBuildingMaterials(),walls={addOrientedBox:obstacle}
 const doors=yard?[]:homes.map((h,i)=>{
  const root=new T.Group();scene.add(root)
  const door=i?buildWalkableBarn(root,walls,h,mats):buildWalkableFarmhouse(root,walls,h,null,mats)
  return Object.assign(door,{root,h,i})
 })

 // Separate dynamic props (breakable caches, quest nodes, story-tagged props) from static props (instanced!)
 for(const data of models){
  if(data.cache||data.node||data.tag){
   const {name,x,z,w,yaw}=data
   const src=(await asset(name)).scene
   if(!bounds.has(name))bounds.set(name,new T.Box3().setFromObject(src))
   const obj=src.clone(),b=bounds.get(name),sz=b.getSize(vector()),mid=b.getCenter(vector())
   const k=w/Math.max(sz.x,sz.y,sz.z)
   obj.scale.multiplyScalar(k);obj.position.sub(vector(mid.x,b.min.y,mid.z).multiplyScalar(k))
   const g=new T.Group();g.add(obj);place(g,x,z,-.08);g.rotation.y=yaw;g.updateMatrixWorld(true);g.matrixWorldAutoUpdate=false;scene.add(g)
   let band=null
   if(data.cache){
    // Squire-only ground highlight ring
    band=new T.Mesh(new T.TorusGeometry(w*.45,.032,5,24),new T.MeshBasicMaterial({color:0xffc657}))
    band.rotation.x=Math.PI/2;band.position.y=.24;g.add(band)
   }
   if(data.node&&!yard){
    obj.visible=false
    const nest=new T.Mesh(new T.TorusGeometry(.39,.125,7,18),new T.MeshLambertMaterial({color:0xb88037}))
    nest.rotation.x=Math.PI/2;nest.position.y=.22;g.add(nest)
    for(const side of [-1,1]){
     const egg=new T.Mesh(new T.SphereGeometry(.145,10,8),new T.MeshLambertMaterial({color:0xffefcc}))
     egg.scale.y=1.35;egg.position.set(.145*side,.31,0);g.add(egg)
    }
    g.updateMatrixWorld(true)
   }
   props.push({...data,g,band,h:sz.y*k})
  } else {
   if(!staticBuckets.has(data.name))staticBuckets.set(data.name,[])
   staticBuckets.get(data.name).push(data)
  }
 }

 // Build dynamic InstancedMesh pools for all static props (1 draw call per mesh primitive!)
 const instPools=[]
 for(const [name,list] of staticBuckets.entries()){
  const src=(await asset(name)).scene
  instPools.push(makeInstancedPool(scene,name,src,list,-.08,name==='q_autumn_1'?0xe2a96e:null))
 }
 const instTmp=new T.Matrix4()
 let lastPackX=1e9,lastPackZ=1e9,lastPackYaw=1e9
 function packInstances(px,pz,yaw){
  const sn=Math.sin(yaw),cs=Math.cos(yaw)
  for(const pool of instPools){
   const active=[]
   for(const it of pool.prepared){
    if(it.x<=-140)continue
    const u=it.x-px,v=it.z-pz
    if(u*u+v*v>(yard?1296:1024))continue // 36m/32m radius
    if(it.isTree&&it.h>2.5){
     const dx=u*cs-v*sn,dz=u*sn+v*cs
     if(dz>.3&&dz<it.h+2&&Math.abs(dx)<it.w*.39+.45)continue
    }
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
  lastPackX=px;lastPackZ=pz;lastPackYaw=yaw
 }

 // Chapter 1 coop + bait bundle + fox
 let coop,coopGate,coopBoard,fox,baitBundle,coopWall
 if(!yard){
  const M=getDetailMaterials(),B=makeTexBuilder();coop=new T.Group();scene.add(coop);place(coop,-25.2,-43.9)
  // Mobile 24: the coop is only drawn during Chapter 1 (coop.visible=!!s.chapter1); keep its collider in sync so the prologue never hits an invisible coop.
  coopWall=obstacle(-25.2,-43.9,3.1,2.4)
  B.box(M.barn,1.2,2.6,1.55,1.75,0,.95,0)
  B.box(M.shingle,1.2,1.8,.17,2.2,-.68,1.99,0,0,0,.43);B.box(M.shingle,1.2,1.8,.17,2.2,.68,1.99,0,0,0,-.43)
  for(const x of [-1.3,1.3])B.box(M.timber,.7,.17,1.85,.18,x,.9,.9)
  B.box(M.timber,.9,2.8,.18,.19,0,.31,.94)
  B.box(M.timber,.8,.73,.18,1.65,1.55,.25,1.05)
  for(let i=0;i<5;i++)B.box(M.timber,.75,.69,.12,.10,1.55,.32+i*.10,.55+i*.28)
  for(let j=0;j<5;j++){B.box(M.timber,.7,.11,1.12,.12,2.55,.54,-.75+j*.75);B.box(M.timber,.7,.11,1.12,.12,-.4,.54,1.8+j*.62)}
  B.box(M.timber,.9,.13,.14,3.2,2.55,.38,.8);B.box(M.timber,.9,.13,.14,3.2,2.55,.9,.8)
  B.build(coop,false)
  coopBoard=new T.Mesh(new T.BoxGeometry(1.12,.16,.13),M.timber);coop.add(coopBoard);coopBoard.position.set(0,.62,1.02)
  coopGate=new T.Mesh(new T.BoxGeometry(1.25,1,.12),M.timber);coop.add(coopGate);coopGate.position.set(1.0,.58,2.4)
  // Visible bait bundle on the fox trail
  baitBundle=new T.Group()
  const cloth=new T.Mesh(new T.SphereGeometry(.22,8,6),new T.MeshLambertMaterial({color:0xd8b475}))
  cloth.scale.set(1.2,.65,1.1);cloth.position.y=.14;baitBundle.add(cloth)
  const scrap=new T.Mesh(new T.BoxGeometry(.18,.12,.12),new T.MeshLambertMaterial({color:0xa8462c}))
  scrap.position.set(.08,.22,.05);baitBundle.add(scrap)
  place(baitBundle,foxBaitSpot.x,foxBaitSpot.z,.02);baitBundle.visible=false;scene.add(baitBundle)
  fox=actor(await asset('fox'),.67);scene.add(fox.g)
 }

 const shade=createCastShadowTexture()
 const shadowMat=new T.MeshBasicMaterial({map:shade,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 const shadowGeo=new T.PlaneGeometry(1,1);shadowGeo.rotateX(-Math.PI/2)
 const shadowSlots=[]
 const shadowMesh=new T.InstancedMesh(shadowGeo,shadowMat,48);shadowMesh.count=0;shadowMesh.frustumCulled=false;shadowMesh.renderOrder=2;scene.add(shadowMesh)
 const shadowDummy=new T.Object3D()
 function shadow(sx=2.1,sz=3.0){
  const slot={position:new T.Vector3(),visible:true,sx,sz}
  shadowSlots.push(slot);return slot
 }
 // Mobile 22: 1-draw-call directional cast shadow pool for trees, barrels, carts, fences, boulders, coop & buildings
 const propShadows=[]
 for(const data of models){
  const {name:n,x,z,w}=data
  if(n==='fern_02'||n==='shrub_02')continue
  const isTree=/pine|oak|autumn|tree/.test(n)
  const sx=isTree?w*.74:w*.92,sz=isTree?w*1.45:w*1.32
  propShadows.push({x,z,y:height(x,z)+.06,sx,sz})
 }
 if(yard){
  propShadows.push({x:0,z:155.5,y:height(0,155.5)+.06,sx:1.5,sz:2.6})
 }else{
  propShadows.push({x:-22,z:-36,y:height(-22,-36)+.06,sx:4.6,sz:6.0})
 }
 const propShadowMesh=new T.InstancedMesh(shadowGeo,shadowMat,Math.max(1,propShadows.length))
 propShadowMesh.count=0;propShadowMesh.frustumCulled=false;propShadowMesh.renderOrder=2;scene.add(propShadowMesh)
 function addActor(data,h,weapon=false,noCull=false){
  let a=actor(data,h,noCull);a.shade=shadow();scene.add(a.g)
  if(weapon){
   a.stick=new T.Mesh(new T.CylinderGeometry(.027,.046,1.14,9),new T.MeshStandardMaterial({color:0xb07137}));scene.add(a.stick)
  }
  return a
 }
 // Mobile 40: Ash is always the sole playable hero
 let lead=addActor(await asset('male'),1.94,false,true)
 const heroWeapon=createHeroWeapon(scene)
 let heroGear=createHeroGear(lead)
 lead.stick=heroWeapon.group
 async function setHero(){lead.g.visible=true;lead.shade.visible=true}
 const gob=await asset('goblin_scavenger')
 const wolfModel=await asset('timberfang_wolf')
 const foes=Array.from({length:3},()=>addActor(gob,1.3,true))
 const wolves=Array.from({length:2},()=>{
  const a=quadruped(wolfModel,1.02);a.shade=shadow();scene.add(a.g);return a
 })
 const locals=await Promise.all(residents.map(async f=>addActor(await asset(f.model),f.h)))
 let drawAmount=0
 const weaponBackPosition=vector(),weaponHandPosition=vector(),weaponBackRotation=new T.Quaternion(),weaponEuler=new T.Euler()
 const target=new T.Group()
 function part(parent,geo,color,x,y,z){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.85}))
  m.position.set(x,y,z);parent.add(m);return m
 }
 // Secret Area 3D props (NO ground rings on Normal/Hero)
 if(yard)createSecretProp(scene,34,162,height(34,162),{yaw:-Math.PI*.65})
 else createSecretProp(scene,-116,-98,height(-116,-98),{yaw:Math.PI*.35})
 const signals=new T.Group()
 if(!yard)doors[1].root.add(signals);signals.position.set(60,.12,-125.7)
 part(signals,new T.BoxGeometry(1.9,.72,.7),0x673716,0,.36,0)
 part(signals,new T.BoxGeometry(2,.09,.78),0xb37833,0,.74,0)
 for(let i=-1;i<=1;i++){
  part(signals,new T.CylinderGeometry(.095,.21,.27,14),0xe6ae4c,i*.57,.94,0)
  part(signals,new T.SphereGeometry(.062,10,6),0xf5cc74,i*.57,1.12,0)
 }
 part(target,new T.CylinderGeometry(.09,.15,2,10),0x744326,0,1,0)
 part(target,new T.CylinderGeometry(.085,.085,1.8,10),0x79462a,0,1.39,0).rotation.z=1.57
 part(target,new T.SphereGeometry(.28,12,9),0xd1a15c,0,1.91,0)
 for(let i=0;i<4;i++){let r=.51-i*.12;part(target,new T.CylinderGeometry(r,r,.085,24),i%2?0xc33823:0xffdf99,0,1.16,.15+i*.052).rotation.x=1.57}
 place(target,0,156);if(yard)scene.add(target)
 // Mobile 40: Ed's Blacksmith Forge & Anvil in the Training Yard (solid collider + flickering warm firelight)
 let forgeFlame=null,forgeLight=null
 if(yard){
  const forge=new T.Group()
  part(forge,new T.BoxGeometry(2.1,1.05,1.45),0x6b645c,0,.52,0)        // Stone hearth base
  part(forge,new T.BoxGeometry(1.9,1.25,.42),0x5a544d,0,1.62,-.5)      // Stone chimney back
  part(forge,new T.BoxGeometry(1.1,.95,.55),0x504a44,0,2.55,-.48)      // Chimney flue
  const embers=part(forge,new T.BoxGeometry(1.25,.16,.78),0xd84414,0,1.08,.06)
  embers.material.emissive=new T.Color(0xff5a18);embers.material.emissiveIntensity=1.2
  forgeFlame=part(forge,new T.ConeGeometry(.28,.62,7),0xffb838,0,1.42,.06)
  forgeFlame.material.emissive=new T.Color(0xff8c1a);forgeFlame.material.emissiveIntensity=1.4
  // Iron anvil beside hearth
  part(forge,new T.CylinderGeometry(.28,.34,.52,8),0x5c3d24,-1.45,.26,.35) // Timber stump
  part(forge,new T.BoxGeometry(.68,.24,.32),0x3c4148,-1.45,.64,.35)       // Anvil body
  part(forge,new T.ConeGeometry(.14,.34,6),0x484e56,-1.88,.66,.35).rotation.z=Math.PI/2
  place(forge,6.2,162.2);scene.add(forge)
  obstacle(6.2,162.2,2.6,1.9)
  forgeLight=new T.PointLight(0xff8c36,3.4,13,1.5)
  place(forgeLight,6.2,162.2,1.85);scene.add(forgeLight)
 }
 // Warm glowing wooden lantern posts along main Training Yard / Pour Farm paths
 const lanternSpots=yard?[[-7.5,152],[8.5,163],[-8.5,103],[18.5,208]]:[[-36,-42],[-44,-55],[-12,86],[-26,-34]]
 const postMat=new T.MeshStandardMaterial({color:0x5a3b22,roughness:.9})
 const glowMat=new T.MeshBasicMaterial({color:0xffe08a})
 for(const [lx,lz] of lanternSpots){
  const lp=new T.Group()
  const p1=new T.Mesh(new T.CylinderGeometry(.07,.09,2.5,6),postMat);p1.position.y=1.25;lp.add(p1)
  const arm=new T.Mesh(new T.BoxGeometry(.55,.07,.07),postMat);arm.position.set(.24,2.42,0);lp.add(arm)
  const bulb=new T.Mesh(new T.BoxGeometry(.22,.32,.22),glowMat);bulb.position.set(.46,2.22,0);lp.add(bulb)
  place(lp,lx,lz);scene.add(lp)
 }
 const torches=[]
 for(let i=0;i<18;i++){
  let o=part(scene,new T.IcosahedronGeometry(.32,0),0xff8424,0,0,0);o.material.emissive.setHex(i%3?0xf44c0b:0xffba11);torches.push(o)
 }
 const ring=(color,r)=>{let o=new T.Mesh(new T.RingGeometry(r-.065,r,36),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.9}));o.rotation.x=-Math.PI/2;scene.add(o);return o}
 const guide=ring(0xffeb87,1.18)
 const slash=new T.Mesh(new T.RingGeometry(1.86,2.09,32,1,-1.19,2.38),new T.MeshBasicMaterial({color:0xffe096,transparent:true,side:T.DoubleSide}))
 scene.add(slash);slash.rotation.order='YXZ';slash.rotation.x=-Math.PI/2
 const mark=part(scene,new T.OctahedronGeometry(.17),0xffdf79,0,0,0);mark.material.emissive.setHex(0xff9d18)
 const dig=[]
 for(let i=0;i<7;i++){let d=part(scene,new T.SphereGeometry(.35,8,5),0x68422b,0,0,0);d.scale.y=.44;place(d,-112+rand()*1.6-.8,-172+rand()-.5);dig.push(d)}
 const projection=(o,y)=>{const v=vector(o.x,height(o.x,o.z)+y,o.z).project(camera);return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2,v.z<1]}

 let time=0,night=0,lastW,lastH
 let quality=1,elapsed=0,frames=0,fast=0
 const dusk=new T.Color(0x25385e),sky=new T.Color(0x8fbcff),moon=new T.Color(0xa1baff)
 for(const a of [...foes,...wolves]){
  const wolf=!a.stick,angle=wolf?.56:1.14
  const mat=new T.MeshBasicMaterial({color:0xff4827,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide})
  a.warning=new T.Mesh(new T.RingGeometry(.28,wolf?4.1:3.4,28,1,-angle,2*angle),mat)
  a.warning.rotation.order='YXZ';a.warning.rotation.x=-Math.PI/2;scene.add(a.warning)
  if(!wolf){
   const blade=part(a.stick,new T.BoxGeometry(.31,.36,.082),0x949797,0,.61,0)
   blade.rotation.y=.32
   a.blade=blade
   a.arm=a.m.getObjectByName('RightArm')
  }
 }
 function aim(a,dir,lift,sweep){
  if(!a.arm||!a.hand)return
  const joint=a.arm.getWorldPosition(vector())
  const from=a.hand.getWorldPosition(vector()).sub(joint).normalize()
  const to=vector(Math.sin(dir+sweep),lift,Math.cos(dir+sweep)).normalize()
  const parent=a.arm.parent.getWorldQuaternion(new T.Quaternion())
  const turn=new T.Quaternion().setFromUnitVectors(from,to)
  a.arm.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent))
 }
 function drawActor(a,o,dt,isSquire=false,wielding=false){
  a.g.visible=a.shade.visible=!!o;if(a.stick)a.stick.visible=!!o
  if(a.warning)a.warning.visible=false
  if(!o)return
  place(a.g,o.x,o.z,o.dash>0?.12:0);place(a.shade,o.x,o.z,.065)
  const attack=o.swing>0,wind=o.wind>0
  const strikeTime=attack?clamp((.56-o.swing)/.24,0,1):0
  const ready=wind?1-o.wind/o.windTime:0
  const recover=attack?Math.min(1,o.swing/.32):1
  // Mobile 21: ground telegraph ring ONLY on Squire difficulty (s.level === 0).
  // On Normal/Warrior/Hero, rely on clear physical windup silhouette + weapon glint.
  if(a.warning&&(wind||attack)&&isSquire){
   a.warning.name=o.wolf?'Pounce':'Shovel'
   a.warning.visible=true;place(a.warning,o.x,o.z,attack?.89:.14)
   a.warning.rotation.y=o.dir-Math.PI/2
   a.warning.material.opacity=wind?.16+.27*ready:.65*recover
   a.warning.material.color.set(attack?0xff822d:0xed3016)
   a.warning.scale.setScalar(wind?1:.6)
  }
  if(a.blade){
   a.blade.material.emissive.setHex(wind?0xff6a24:0x000000)
   a.blade.material.emissiveIntensity=wind?.35+.55*ready:0
  }
  a.g.rotation.set(wind?-.28:o.stagger>0?.32:0,o.dir,0,'YXZ')
  if(o.wolf){
   const sc=o.alpha?1.28:1
   a.g.rotation.x=0;a.g.scale.set(sc,sc,sc)
   if(o.alpha&&!a.alphaTinted){
    a.alphaTinted=true
    a.g.traverse(ch=>{if(ch.isMesh&&ch.material){ch.material=ch.material.clone();ch.material.color.multiplyScalar(.56)}})
   }
   a.gait({moving:o.moving,wind:wind?ready:0,attack:attack?Math.max(.01,strikeTime):0,dt})
   return
  }
  if(o.perform){
   const {kind,t}=o.perform
   const repeat=['Dig','Repair','Pry'].includes(kind)
   const phase=repeat?Math.min(1.999,t*2.5)%1:t
   a.play(kind==='Dig'?'dig':repeat||kind==='Douse'||kind==='Pour'?'attack_high':'pickup',dt,phase)
   a.stick.visible=false
   return
  }
  a.play(o.wolf?(attack?'run':'walk'):o.dig>0?'dig':o.dash>0?'dodge':attack?o.combo===3?'heavy':o.combo===2?'attack_high':'slash':o.guard>0?'block':o.moving?'run':'idle',a.warning&&!o.moving&&!attack?0:dt,null,wielding)
  const sweep=(o.count%2===0?1:-1)*(wind?-.95*ready:(strikeTime*1.6-.5)*recover)
  if(a.warning&&(wind||attack)){
   a.g.rotation.x=wind?-.30*ready:.46*strikeTime*recover
   if(o.wolf)a.g.scale.y=wind?1-.32*ready:1
   else aim(a,o.dir,wind?ready*2.05:2.05-2.55*strikeTime,sweep)
  }else if(o.wolf)a.g.scale.y=1
  if(a.stick&&a!==lead){
   if(a.hand)a.hand.getWorldPosition(a.stick.position)
   else a.stick.position.copy(a.g.position).y+=1
   a.stick.rotation.set(wind?-.65:attack?1.56-o.swing*3.6:.88,o.dir,attack?-.35:0,'YXZ')
   if(a.warning&&(wind||attack)){
    a.stick.rotation.set(wind?-.42*ready:1.95*strikeTime-.42,o.dir+sweep,.14,'YXZ')
   }
   a.stick.translateY(.39)
  }
 }
 const chips=Array.from({length:12},(_,i)=>{
  const m=part(scene,new T.BoxGeometry(.08,.08,i%3?.34:.12),i%3?0x995229:0xffcc47,0,0,0)
  m.visible=false;return m
 })
 let brokenAt,age=2
 function burst(a){brokenAt=a;age=0}
 function render(p,s,enemies,dt,shake,goal){
  const isSquire=s.level===0
  time+=dt;animate(time,p)
  if(Math.hypot(p.x-lastPackX,p.z-lastPackZ)>3.5||Math.abs(rig.yaw-lastPackYaw)>.35){
   packInstances(p.x,p.z,rig.yaw)
   perimeter.update(p.x,p.z)
  }
  if(age<1){
   age+=dt
   chips.forEach((m,i)=>{
    const r=age*(1+i%4)
    m.visible=age<.83
    m.position.set(brokenAt.x+r*Math.cos(i*4),height(brokenAt.x,brokenAt.z)+.62+age*(3+i%4)-age*age*9,brokenAt.z+r*Math.sin(i*4))
    m.rotation.set(i+age*12,age*9,i)
   })
  }
  const n=s.step
  for(const t of terrain){const dx=Math.max(t.x0-p.x,0,p.x-t.x1),dz=Math.max(t.z0-p.z,0,p.z-t.z1);t.mesh.visible=dx*dx+dz*dz<46*46}
  for(const {mesh,x,z} of grass)mesh.visible=(x-p.x)**2+(z-p.z)**2<20*20
  if(dt>0){
   frames++;elapsed+=dt
   if(elapsed>=2){
    const fps=frames/elapsed
    fast=fps>53?fast+1:0
    const target=fps<32?Math.max(.7,quality-.1):fast>=3?Math.min(1,quality+.1):quality
    if(target!==quality){quality=target;lastW=0;fast=0}
    elapsed=frames=0
   }
  }
  if(lastW!==innerWidth||lastH!==innerHeight){
   lastW=innerWidth;lastH=innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio,Math.max(1,quality*Math.min(2,Math.sqrt(1900000/(lastW*lastH))))));renderer.setSize(lastW,lastH,false)
   camera.aspect=lastW/lastH;camera.updateProjectionMatrix()
  }
  if(coop){
   const c=s.chapter1;coop.visible=!!c
   if(coopWall)coopWall.enabled=!!c
   coopGate.rotation.y=c&&c.stage>=4?0:Math.PI/2
   coopBoard.position.set(c&&c.stage>=1?0:-1.9,c&&c.stage>=1?.62:.15,c&&c.stage>=1?1.02:1.35);coopBoard.rotation.z=c&&c.stage>=1?0:.32
   baitBundle.visible=!!c&&c.stage===3
   const scaredAge=c?.foxScaredAt?Date.now()-c.foxScaredAt:99999
   const bolting=!!c&&c.stage===4&&scaredAge<2600
   fox.g.visible=!!c&&((c.stage>=1&&c.stage<=3)||bolting)
   if(fox.g.visible){
    if(bolting){
     const b=Math.min(1,scaredAge/2600)
     const fx=foxBaitSpot.x+b*18, fz=foxBaitSpot.z+b*9
     place(fox.g,fx,fz);fox.g.rotation.y=1.1;fox.play('gallop',dt)
    }else if(c.stage===3&&c.foxCreeping){
     const f=Math.min(1,Math.max(0,(Date.now()-(c.foxCreepAt||Date.now()))/1600))
     const fx=-16.5+(foxBaitSpot.x+16.5)*f, fz=-38.5+(foxBaitSpot.z+38.5)*f
     place(fox.g,fx,fz);fox.g.rotation.y=-2.2;fox.play(f<1?'walk':'eating',dt)
    }else{
     place(fox.g,-16.5,-38.5);fox.g.rotation.y=-2.2;fox.play('idle_2_headlow',dt)
    }
   }
  }
  const dark=n>=6&&n<10||n===15||n===16
  night+=((dark?1:0)-night)*Math.min(1,dt*2.2)
  scene.fog.density=.016+night*.012;scene.fog.color.set(yard?0xffdfb6:0xc9e4ed).lerp(dusk,night);scene.background.copy(scene.fog.color)
  hemi.color.set(0xfff0d0).lerp(sky,night);hemi.intensity=.92-.34*night;sun.intensity=2.78-night*1.85
  sun.color.set(yard?0xffc588:0xffe6ba).lerp(moon,night)
  let indoor=false
  for(const d of doors){
   d.root.visible=dist(p,d.h)<36
   if(!d.root.visible)continue
   const dx=d.h.x-p.x,dz=d.h.z-p.z
   const behind=dx*Math.sin(rig.yaw)+dz*Math.cos(rig.yaw)
   if(!d.isHeroInside(p.x,p.z)&&behind>3&&behind<11&&Math.abs(dx*Math.cos(rig.yaw)-dz*Math.sin(rig.yaw))<4.9){
    d.root.visible=false;continue
   }
   d.update(dt,time,p,d.i===1?(n<6||n>7):(d.i===2&&!s.pried&&n<18))
   indoor ||= d.isHeroInside(p.x,p.z)
  }
  const sn=Math.sin(rig.yaw),cs=Math.cos(rig.yaw),zoom=rig.zoom*(camera.aspect<1?1.2:1)
  const close=yard||indoor?0:farmViewWeight(p)
  for(const d of doors)d.root.visible=dist(p,d.h)<95
  if(approach)approach.visible=dist(p,{x:-35,z:-43})<58
  if(coopChickens){coopChickens.mesh.visible=dist(p,{x:-29,z:-44})<42;if(coopChickens.mesh.visible)coopChickens.update(time)}
  if(ridges){
   const visibility=close*(1-night)
   ridges.visible=visibility>.01
   ridges.children.forEach((ridge,i)=>{
    ridge.material.opacity=visibility
    ridge.renderOrder=-10+i
   })
  }
  const reach=indoor?1.85:(10.5-3.6*close)*zoom
  const cameraHeight=indoor?8:(9.4-5.1*close)*zoom
  camera.position.set(p.x+sn*reach+shake*(rand()-.5),height(p.x,p.z)+cameraHeight,p.z+cs*reach)
  const lookAhead=1.25+close*1.95
  const focus=vector(p.x-sn*lookAhead,height(p.x,p.z)+.5+close*.9,p.z-cs*lookAhead)
  if(p.perform){
   const m=p.perform,ease=Math.sin(Math.PI*m.t)**2
   focus.lerp(vector((p.x+m.x)/2,height(p.x,p.z)+.65,(p.z+m.z)/2),ease)
  }
  camera.lookAt(focus);camera.updateMatrixWorld()
  for(const o of props){
   const u=o.x-p.x,v=o.z-p.z
   o.g.visible=(!o.cache?.wall || o.cache.wall.enabled)&&o.x>-140&&u*u+v*v<1024
   if(o.band)o.band.visible=isSquire
   if(o.node&&s.trails[key].ids.includes(o.node.i))o.g.visible=false
   if(!o.g.visible)continue
   if(o.tag==='box')o.g.visible=false
   if(o.tag==='hay')o.g.visible=n<9
   if(o.tag==='rail')o.g.visible=n<6||n>=12
  }
  const nearSea=p.x<-75;sea.visible=nearSea;for(let i=0;i<waves.length;i++){waves[i].visible=nearSea;if(nearSea)waves[i].position.x=-143-i*2.3+Math.sin(time+i)*1.25}
  for(let d of dig)d.visible=n>=10&&!s.unearthed&&n<20
  const nearThreat=n<4||enemies.some(e=>e.hp>0&&dist(e,p)<12)
  const heroWielding=Boolean(nearThreat||p.weaponTime>0||p.swing>0||p.guard>0)
  drawActor(lead,p,dt,isSquire,heroWielding)
  heroWeapon.update(lead,p,dt,s.gear?.hand||'stick',height(p.x,p.z),heroWielding,s.gear?.offhand||null)
  heroGear.update(s.gear,{hasBow:Boolean(s.chapter1?.mel)})
  tools(p,s)
  for(const [pool,wolf] of [[foes,false],[wolves,true]]){
   const group=enemies.filter(o=>!!o.wolf===wolf&&o.hp>0&&dist(o,p)<24)
   pool.forEach((a,i)=>drawActor(a,group[i],dt,isSquire))
  }
  locals.forEach((a,i)=>{
   if(residents[i].model==='mel_villager'&&false){a.g.visible=false;a.shade.visible=false;return}
   const f=residents[i],bird=f.model==='hawk_meshy',hen=f.model==='chicken'
   a.g.visible=dist(f,p)<15;a.shade.visible=a.g.visible&&!bird
   if(!a.g.visible)return
   place(a.g,f.x,f.z,bird?5+Math.sin(time):0);place(a.shade,f.x,f.z,.06)
   a.g.rotation.y=f.dir
   a.play(f.moving?hen?'run':'walk':hen?'idle_peck':f.name?'idle':'eating',dt)
  })
  target.rotation.z=p.swing>.08&&n<4?.13:0
  let burn=n===6||n===7||n===13
  const heat=(n===13?.4:1)*(p.perform&&[7,13].includes(n)?Math.min(1,(1-p.perform.t)*2):1)
  fire.intensity=burn?heat*(115+Math.sin(time*12)*19):0
  torches.forEach((m,i)=>{m.visible=burn;if(!burn)return;let t=(time*1.22+i*.378)%1;place(m,60+Math.sin(i*14)*2.8,-120+Math.cos(i),.5+3*t);m.scale.set(1-t,3*(1-t),1-t).multiplyScalar(heat)})
  slash.visible=false
  // Mobile 21: ground helper ring ONLY on Squire difficulty!
  guide.material.color.set(s.track?0x299eff:0xffeb87)
  guide.visible=isSquire&&!p.perform&&!!goal&&n!==15
  if(guide.visible)place(guide,goal.x,goal.z,.09)
  mark.visible=n===16&&!p.perform
  if(mark.visible)place(mark,s.drop.x,s.drop.z,.62+.13*Math.sin(time*4))
  let shCount=0
  for(const sl of shadowSlots){
   if(!sl.visible)continue
   shadowDummy.position.set(sl.position.x+SUN_SHADOW_DIR.x*(sl.sz*.16),sl.position.y,sl.position.z+SUN_SHADOW_DIR.z*(sl.sz*.16))
   shadowDummy.rotation.set(0,SUN_SHADOW_YAW,0)
   shadowDummy.scale.set(sl.sx,1,sl.sz)
   shadowDummy.updateMatrix()
   shadowMesh.setMatrixAt(shCount++,shadowDummy.matrix)
  }
  shadowMesh.count=shCount;shadowMesh.instanceMatrix.needsUpdate=true
  let pShCount=0
  for(const ps of propShadows){
   const dx=ps.x-p.x,dz=ps.z-p.z
   if(dx*dx+dz*dz>1849)continue
   shadowDummy.position.set(ps.x+SUN_SHADOW_DIR.x*(ps.sz*.18),ps.y,ps.z+SUN_SHADOW_DIR.z*(ps.sz*.18))
   shadowDummy.rotation.set(0,SUN_SHADOW_YAW,0)
   shadowDummy.scale.set(ps.sx,1,ps.sz)
   shadowDummy.updateMatrix()
   propShadowMesh.setMatrixAt(pShCount++,shadowDummy.matrix)
  }
  propShadowMesh.count=pShCount;propShadowMesh.instanceMatrix.needsUpdate=true
  renderer.render(scene,camera);window.__7kRenderer=renderer
 }
 function unload(keep=[]){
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
  for(const t of textures)if(!t.userData?.cached)t.dispose()
  for(const g of geometries)g.dispose()
  // Mobile 36: keep GLB assets cached in `loaded` Map for instant cross-zone transport!
  scene.clear()
 }
 return {key,names,unload,burst,doors,render,projection,renderer,setHero,get lead(){return lead},heroWeapon,get heroGear(){return heroGear},camera,scene}
}
