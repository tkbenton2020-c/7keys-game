import * as T from './vendor/three.module.js'
import {height,road,routes,homes} from './land.js'
function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296}

// Sun is at (-15, 21, 10) / (-20, 30, 15) -> shadows cast toward (+X, -Z)
export const SUN_SHADOW_DIR={x:0.832,z:-0.555}
export const SUN_SHADOW_YAW=Math.atan2(SUN_SHADOW_DIR.x,SUN_SHADOW_DIR.z)

let _grassTex=null,_dirtTex=null,_normTex=null,_castTex=null

function makePeriodicNoise(grid,seed){
 const r=rng(seed),vals=new Float32Array(grid*grid)
 for(let i=0;i<vals.length;i++)vals[i]=r()
 return (u,v)=>{
  const x=((u%grid)+grid)%grid,y=((v%grid)+grid)%grid
  const x0=x|0,y0=y|0,x1=(x0+1)%grid,y1=(y0+1)%grid
  const fx=x-x0,fy=y-y0,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy)
  const a=vals[y0*grid+x0],b=vals[y0*grid+x1],e=vals[y1*grid+x0],f=vals[y1*grid+x1]
  return (a+(b-a)*sx)+(e+(f-e)*sx-(a+(b-a)*sx))*sy
 }
}

function getGrassDetail(){
 if(_grassTex)return _grassTex
 const sz=256,c=document.createElement('canvas');c.width=c.height=sz
 const g=c.getContext('2d'),img=g.createImageData(sz,sz),d=img.data
 const r=rng(7103),s1=makePeriodicNoise(16,7109),s2=makePeriodicNoise(32,7121)
 // Organic mottled meadow base (warm olive/golden tufts + deeper moss/clover pockets)
 for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){
  const u=x/sz,v=y/sz
  const patch=s1(u*16,v*16)*.65+s2(u*32,v*32)*.35
  const micro=(r()-.5)*.14
  const k=Math.max(0,Math.min(1,patch+micro))
  // Rich variation from shaded moss (#47622b) to sunlit meadow tuft (#b6c86c)
  const rr=Math.round(70+k*118),gg=Math.round(98+k*108),bb=Math.round(42+k*64)
  const idx=(y*sz+x)*4
  d[idx]=rr;d[idx+1]=gg;d[idx+2]=bb;d[idx+3]=255
 }
 g.putImageData(img,0,0)
 // Paint hundreds of crisp wrapped grass-blade clusters & clover flecks
 for(let i=0;i<900;i++){
  const bx=r()*sz,by=r()*sz,len=4+r()*8,ang=-Math.PI/2+(r()-.5)*1.25
  const bright=r()>.42
  g.strokeStyle=bright?(r()>.5?'rgba(218,232,132,0.58)':'rgba(175,204,96,0.55)'):'rgba(38,62,24,0.62)'
  g.lineWidth=1+r()*1.2
  for(const ox of [-sz,0,sz])for(const oy of [-sz,0,sz]){
   if(bx+ox<-12||bx+ox>sz+12||by+oy<-12||by+oy>sz+12)continue
   g.beginPath();g.moveTo(bx+ox,by+oy);g.lineTo(bx+ox+Math.cos(ang)*len,by+oy+Math.sin(ang)*len);g.stroke()
  }
 }
 // Subtle scattered wildflower/soil flecks for organic scale
 for(let i=0;i<140;i++){
  const px=r()*sz,py=r()*sz,rad=.8+r()*1.6
  g.fillStyle=r()>.7?'rgba(226,214,142,0.45)':'rgba(66,54,36,0.45)'
  g.beginPath();g.arc(px,py,rad,0,6.28);g.fill()
 }
 const tex=new T.CanvasTexture(c)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 _grassTex=tex
 return tex
}

function getDirtDetail(){
 if(_dirtTex)return _dirtTex
 const sz=256,c=document.createElement('canvas');c.width=c.height=sz
 const g=c.getContext('2d'),img=g.createImageData(sz,sz),d=img.data
 const r=rng(8311),s1=makePeriodicNoise(16,8317),s2=makePeriodicNoise(32,8329)
 // Packed earth soil with warm ochre streaks & dark damp crevices
 for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){
  const u=x/sz,v=y/sz
  const n=s1(u*16,v*16)*.58+s2(u*32,v*32)*.42
  const streak=s1(u*16,v*4)*.24-.12
  const grit=(r()-.5)*.22
  const k=Math.max(0,Math.min(1,n+streak+grit))
  const rr=Math.round(92+k*118),gg=Math.round(68+k*96),bb=Math.round(44+k*66)
  const idx=(y*sz+x)*4
  d[idx]=rr;d[idx+1]=gg;d[idx+2]=bb;d[idx+3]=255
 }
 g.putImageData(img,0,0)
 // Crisp scattered pebbles & dark soil pits (wrapped seamlessly)
 for(let i=0;i<520;i++){
  const px=r()*sz,py=r()*sz,rx=1.2+r()*3.1,ry=rx*(.55+r()*.5),rot=r()*3.14
  const light=r()>.45
  g.fillStyle=light?(r()>.5?'rgba(232,212,174,0.68)':'rgba(196,174,136,0.62)'):'rgba(48,34,22,0.65)'
  for(const ox of [-sz,0,sz])for(const oy of [-sz,0,sz]){
   if(px+ox<-8||px+ox>sz+8||py+oy<-8||py+oy>sz+8)continue
   g.beginPath();g.ellipse(px+ox,py+oy,rx,ry,rot,0,6.28);g.fill()
  }
 }
 const tex=new T.CanvasTexture(c)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 _dirtTex=tex
 return tex
}

export function getGroundNormalMap(){
 if(_normTex)return _normTex
 const sz=256,h=new Float32Array(sz*sz)
 const r=rng(9109),s1=makePeriodicNoise(24,9127),s2=makePeriodicNoise(48,9133)
 for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){
  const u=x/sz,v=y/sz
  h[y*sz+x]=s1(u*24,v*24)*.55+s2(u*48,v*48)*.30+(r()-.5)*.28
 }
 // Add raised pebble bumps into heightfield
 for(let i=0;i<320;i++){
  const cx=Math.floor(r()*sz),cy=Math.floor(r()*sz),rad=2+Math.floor(r()*4),amp=.35+r()*.4
  for(let dy=-rad;dy<=rad;dy++)for(let dx=-rad;dx<=rad;dx++){
   const dist2=dx*dx+dy*dy
   if(dist2>rad*rad)continue
   const xx=(cx+dx+sz)%sz,yy=(cy+dy+sz)%sz
   h[yy*sz+xx]+=amp*(1-Math.sqrt(dist2)/rad)
  }
 }
 const c=document.createElement('canvas');c.width=c.height=sz
 const g=c.getContext('2d'),img=g.createImageData(sz,sz),d=img.data
 const strength=3.4
 for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){
  const xm=(x-1+sz)%sz,xp=(x+1)%sz,ym=(y-1+sz)%sz,yp=(y+1)%sz
  const dx=(h[y*sz+xp]-h[y*sz+xm])*strength
  const dy=(h[yp*sz+x]-h[ym*sz+x])*strength
  const inv=1/Math.hypot(dx,dy,1)
  const idx=(y*sz+x)*4
  d[idx]=Math.round((-dx*inv*.5+.5)*255)
  d[idx+1]=Math.round((-dy*inv*.5+.5)*255)
  d[idx+2]=Math.round((inv*.5+.5)*255)
  d[idx+3]=255
 }
 g.putImageData(img,0,0)
 const tex=new T.CanvasTexture(c)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 _normTex=tex
 return tex
}

// Elongated sun-angled cast shadow texture: dark crisp contact base + soft feathered directional tail
export function createCastShadowTexture(){
 if(_castTex)return _castTex
 const sz=128,c=document.createElement('canvas');c.width=c.height=sz
 const g=c.getContext('2d')
 g.clearRect(0,0,sz,sz)
 // Elongated directional cast tail (neutral warm-charcoal so it looks natural on both dirt and grass, never blue!)
 g.save()
 g.translate(sz*.5,sz*.63)
 g.scale(.68,1.18)
 const tail=g.createRadialGradient(0,0,2,0,0,sz*.35)
 tail.addColorStop(0,'rgba(14,11,8,0.62)')
 tail.addColorStop(0.52,'rgba(14,11,8,0.34)')
 tail.addColorStop(1,'rgba(14,11,8,0)')
 g.fillStyle=tail;g.beginPath();g.arc(0,0,sz*.35,0,6.28);g.fill()
 g.restore()
 // Crisp dark contact shadow anchored right under the feet/trunk base
 g.save()
 g.translate(sz*.5,sz*.35)
 g.scale(.92,.72)
 const core=g.createRadialGradient(0,0,2,0,0,sz*.27)
 core.addColorStop(0,'rgba(10,8,6,0.90)')
 core.addColorStop(0.55,'rgba(10,8,6,0.54)')
 core.addColorStop(1,'rgba(10,8,6,0)')
 g.fillStyle=core;g.beginPath();g.arc(0,0,sz*.27,0,6.28);g.fill()
 g.restore()
 const tex=new T.CanvasTexture(c)
 tex.anisotropy=2
 _castTex=tex
 return tex
}

export function terrainGrain(mat){
 const loader=new T.TextureLoader()
 const dirt=loader.load('art/terrain-dirt.webp'),grass=loader.load('art/terrain-grass.webp')
 for(const tex of [dirt,grass]){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4}
 const grassDet=getGrassDetail(),dirtDet=getDirtDetail()
 mat.onBeforeCompile=shader=>{
  shader.uniforms.roadGrain={value:dirt}
  shader.uniforms.vegetationGrain={value:grass}
  shader.uniforms.grassDetail={value:grassDet}
  shader.uniforms.dirtDetail={value:dirtDet}
  shader.fragmentShader='uniform sampler2D roadGrain,vegetationGrain,grassDetail,dirtDetail;\n'+shader.fragmentShader
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float roadness=smoothstep(-.01,.055,diffuseColor.r-diffuseColor.g);
    vec3 dirtGrain=texture2D(roadGrain,vMapUv*115.).rgb;
    vec3 leafGrain=texture2D(vegetationGrain,vMapUv*115.).rgb;
    vec3 macroGrain=mix(leafGrain,dirtGrain,roadness);
    float l=dot(macroGrain,vec3(.299,.587,.114));
    // Two non-harmonic tiling scales for crisp close-up grass blades, clover patches & packed dirt pebbles
    vec2 uvA=vMapUv*145.;
    vec2 uvB=vMapUv*343.+vec2(.37,.61);
    vec3 gA=texture2D(grassDetail,uvA).rgb;
    vec3 gB=texture2D(grassDetail,uvB).rgb;
    vec3 dA=texture2D(dirtDetail,uvA).rgb;
    vec3 dB=texture2D(dirtDetail,uvB).rgb;
    vec3 det=mix(mix(gA,gB,.44),mix(dA,dB,.46),roadness);
    float camDist=length(vViewPosition);
    float nearMask=smoothstep(48.,8.,camDist);
    // Rich, visibly readable albedo + micro-contrast modulation
    vec3 tinted=mix(diffuseColor.rgb,diffuseColor.rgb*(det*1.92),(.58+roadness*.14)*nearMask);
    float detL=dot(det,vec3(.299,.587,.114));
    diffuseColor.rgb=tinted*clamp(.52+l*1.12+(detL-.5)*.58*nearMask,.46,1.38);
   `)
 }
 mat.customProgramCacheKey=()=> 'terrain-grain-v3'
}

export function hogbackTerrainDetail(mat,isRoad=false){
 const detTex=isRoad?getDirtDetail():getGrassDetail()
 const norm=getGroundNormalMap().clone()
 norm.wrapS=norm.wrapT=T.RepeatWrapping
 norm.repeat.set(isRoad?2:26,isRoad?4:38)
 norm.needsUpdate=true
 mat.normalMap=norm
 mat.normalScale=new T.Vector2(isRoad?1.25:1.1,isRoad?1.25:1.1)
 mat.onBeforeCompile=shader=>{
  shader.uniforms.detailTex={value:detTex}
  shader.fragmentShader='uniform sampler2D detailTex;\n'+shader.fragmentShader
  if(isRoad){
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float edge=smoothstep(0.,.115,vMapUv.x)*smoothstep(0.,.115,1.-vMapUv.x);
      float nearMask=smoothstep(42.,6.,length(vViewPosition));
      vec3 d1=texture2D(detailTex,vMapUv*vec2(1.4,1.6)).rgb;
      vec3 d2=texture2D(detailTex,vMapUv*vec2(3.3,3.7)+vec2(.29,.71)).rgb;
      vec3 det=mix(d1,d2,.45);
      float detL=dot(det,vec3(.299,.587,.114));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(det*1.85),.68*nearMask)*clamp(.88+(detL-.5)*.62*nearMask,.62,1.38);
      diffuseColor.a*=edge;
   `)
  }else{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.24,.08),.22);
    float nearMask=smoothstep(52.,8.,length(vViewPosition));
    vec3 g1=texture2D(detailTex,vMapUv*1.15).rgb;
    vec3 g2=texture2D(detailTex,vMapUv*2.73+vec2(.41,.17)).rgb;
    vec3 det=mix(g1,g2,.44);
    float detL=dot(det,vec3(.299,.587,.114));
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(det*1.92),.72*nearMask)*clamp(.86+(detL-.5)*.64*nearMask,.60,1.38);
   `)
  }
 }
 mat.customProgramCacheKey=()=> isRoad?'hogback-path-edge-v3':'hogback-grass-v3'
}

// Sparse physical roadside objects, grouped into few instanced draws. No collision
// changes; stay outside doors and yards and keep the walking surface unobstructed.
export function dressTrails(scene,yard){
 const rand=rng(779),root=new T.Group();root.name='Trail detail';scene.add(root)
 const stones=[],tufts=[]
 for(const route of routes)for(let j=1;j<route.length;j++){
  const [ax,az]=route[j-1],[bx,bz]=route[j],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
  if(len<.1)continue
  for(let d=.9;d<len;d+=1.45+rand()*1.45){
   const side=rand()>.5?1:-1,edge=side*(2.0+rand()*1.5)
   const x=ax+dx*d/len-dz*edge/len,z=az+dz*d/len+dx*edge/len
   if((yard?z<80:z>120)||x< -130||homes.some(h=>Math.hypot(h.x-x,h.z-z)<9)||Math.hypot(x,z-157)<11)continue
   if(road(x,z)>1.6)stones.push([x,z,.06+rand()*.12,rand(),[0x7e7462,0xa0947c,0xb8ac92,0x6d7463][Math.floor(rand()*4)]])
   if(road(x,z)>2.5)tufts.push([x,z,.12+rand()*.25,rand(),[0x66824c,0x879b4a,0xa7b65a][Math.floor(rand()*3)]])
  }
 }
 const marker=new T.Object3D()
 for(const [list,geo,plant] of [[stones,new T.IcosahedronGeometry(1,0),false],[tufts,new T.ConeGeometry(.42,1,5),true]]){
  if(!list.length)continue
  const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:1}),list.length)
  list.forEach(([x,z,r,angle,col],i)=>{
   marker.position.set(x,height(x,z)+(plant?r*.34:.015),z)
   marker.scale.set(r*(plant?1:1.5),r*(plant?2:.48),r)
   marker.rotation.y=angle*6.28;marker.updateMatrix();mesh.setMatrixAt(i,marker.matrix);mesh.setColorAt(i,new T.Color(col))
  })
  mesh.computeBoundingSphere();root.add(mesh)
 }
 return root
}
