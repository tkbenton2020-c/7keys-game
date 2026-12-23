import * as T from './vendor/three.module.js'
import {height,road,routes,homes} from './land.js'
function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296}
export function terrainGrain(mat){
 const loader=new T.TextureLoader()
 const dirt=loader.load('art/terrain-dirt.webp'),grass=loader.load('art/terrain-grass.webp')
 for(const tex of [dirt,grass]){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4}
 mat.onBeforeCompile=shader=>{
  shader.uniforms.roadGrain={value:dirt};shader.uniforms.vegetationGrain={value:grass}
  shader.fragmentShader='uniform sampler2D roadGrain,vegetationGrain;\n'+shader.fragmentShader
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float roadness=smoothstep(-.01,.055,diffuseColor.r-diffuseColor.g);
    vec3 dirtGrain=texture2D(roadGrain,vMapUv*120.).rgb;
    vec3 leafGrain=texture2D(vegetationGrain,vMapUv*120.).rgb;
    vec3 grain=mix(leafGrain,dirtGrain,roadness);
    float l=dot(grain,vec3(.299,.587,.114));
    diffuseColor.rgb*=clamp(.43+l*1.5,.47,1.27);
   `)
 }
 mat.customProgramCacheKey=()=> 'terrain-grain-v1'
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
