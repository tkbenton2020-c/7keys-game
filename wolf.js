import * as T from './vendor/three.module.js'
// The Meshy wolf is a quadruped in its bind pose, but the source has humanoid
// walk/run clips. Bake the original four-paw silhouette; animate a diagonal
// quadruped trot and a forward low bite without rearing up.
export function quadruped(source,h=1.25){
 const g=new T.Group(),m=new T.Group(),p=new T.Vector3()
 source.scene.updateMatrixWorld(true)
 const uniforms={time:{value:0},gait:{value:0},bite:{value:0},crouch:{value:0}}
 const box=new T.Box3().setFromObject(source.scene,true)
 const scale=h/(box.max.y-box.min.y)
 source.scene.traverse(o=>{
  if(!o.isMesh)return
  const geo=o.geometry.clone(),pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
   o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld)
   pos.setXYZ(i,p.x,p.y-box.min.y,p.z)
  }
  geo.computeVertexNormals();geo.computeBoundingSphere()
  const mat=o.material.clone()
  mat.onBeforeCompile=shader=>{
   shader.uniforms.wolfTime=uniforms.time;shader.uniforms.wolfGait=uniforms.gait
   shader.uniforms.wolfBite=uniforms.bite;shader.uniforms.wolfCrouch=uniforms.crouch
   shader.vertexShader='uniform float wolfTime,wolfGait,wolfBite,wolfCrouch;\n'+shader.vertexShader
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float front=smoothstep(-.16,.04,position.z);
    float side=position.x<-.045?-1.:1.;
    float phase=wolfTime+((side*(front>.5?1.:-1.))>0.?0.:3.14159);
    float leg=1.-smoothstep(.12,.50,position.y);
    leg*=smoothstep(-.70,-.47,position.z)*(1.-smoothstep(.35,.48,position.z));
    transformed.z+=leg*wolfGait*.135*sin(phase);
    transformed.y+=leg*wolfGait*.095*max(0.,cos(phase));
    float torso=smoothstep(.1,.70,position.y);
    transformed.y-=wolfCrouch*.14*torso;
    float head=smoothstep(.25,.68,position.z)*smoothstep(.32,.72,position.y);
    transformed.z+=head*.16*wolfBite;transformed.y-=head*.10*wolfBite;
   `)
  }
  mat.customProgramCacheKey=()=> 'quadwolf-v1'
  const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;m.add(mesh)
 })
 m.scale.setScalar(scale);g.add(m)
 let t=0
 function gait({moving=false,wind=0,attack=0,dt=0}){
  t+=dt*(attack?15:10)
  uniforms.time.value=t
  uniforms.gait.value=moving||attack?1:0
  uniforms.bite.value=attack?Math.sin(Math.PI*attack):0
  uniforms.crouch.value=Math.max(wind,uniforms.bite.value*.65)
 }
 return {g,m,gait,play(){}}
}
