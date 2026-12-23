import {drawLite} from './motion.js'
// Alternative rendering only. All input, state, encounters and travel use explore.js.
import {barrels,blocks,obstacle,homes,modelList,routes} from './land.js'
import {folk,rig} from './life.js'
import {quests,area} from './regions.js'
const permanent=blocks.length
function building(h,i){
 const {x,z,w,d}=h,front=z+d/2
 obstacle(x,z-d/2,w,.6)
 for(const side of [-1,1]){
  obstacle(x+side*w/2,z,.6,d)
  obstacle(x+side*(w+3)/4,front,(w-3)/2,.6)
 }
 const gate=obstacle(x,front,3,.48)
 return {i,h,doorWorld:{x,z:front},isOpen:false,toggle(){this.isOpen=!this.isOpen;gate.enabled=!this.isOpen;return this.isOpen},isHeroInside:(u,v)=>Math.abs(u-x)<w/2&&Math.abs(v-z)<d/2}
}
export async function create(canvas,hero,progress,key,previous){
 const c=canvas.getContext('2d'),art=previous?.art||{}
 const names=[hero,'goblin_scavenger','dummy','aaron','eddie','leslie','mel_villager','timber_fence','lantern_post','storage_chest','barrel_crate_cluster','q_hay','stone_wishing_well','tree_stump_logs']
 let count=0
 await Promise.all(names.map(async n=>{
  if(!art[n]){
   const img=new Image()
   await new Promise((ok,fail)=>{img.onload=ok;img.onerror=fail;img.src='sprites/'+n+(n===hero?'-unarmed.webp':'.webp')})
   art[n]=img
  }
  progress(++count,names.length)
 }))
 blocks.length=permanent
 const doors=key==='farm'?homes.map(building):[]
 const props=modelList.filter(b=>area(b)===key)
 let scale,sn,cs,p,time=0
 function projection(o,y=0){
  const dx=o.x-p.x,dz=o.z-p.z
  return [innerWidth/2+scale*(cs*dx-sn*dz),innerHeight*.53+scale*(.71*(sn*dx+cs*dz)-y*.83),true]
 }
 function oval(x,y,w,h,color){
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill()
 }
 function render(player,s,foes,dt,shake,goal){
  p=player;time+=dt
  const w=innerWidth,h=innerHeight,r=Math.min(1.5,devicePixelRatio)
  if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){canvas.width=Math.round(w*r);canvas.height=Math.round(h*r)}
  c.setTransform(r,0,0,r,0,0)
  sn=Math.sin(rig.yaw);cs=Math.cos(rig.yaw);scale=Math.min(w,h)/15/rig.zoom
  const night=(s.step>=6&&s.step<10)||[15,16].includes(s.step)
  c.fillStyle=night?'#354b51':key==='yard'?'#99a564':'#82a363';c.fillRect(0,0,w,h)
  c.save();c.translate(w/2,h*.53);c.scale(scale,.71*scale);c.rotate(rig.yaw);c.translate(-p.x,-p.z)
  c.fillStyle='#367e8d';c.fillRect(-300,-240,158,480)
  for(let j=0;j<11;j++){c.fillStyle='#c8994b';c.fillRect(-25,-44+j*2,52,1.55)}
  c.lineJoin=c.lineCap='round'
  for(const [width,color] of [[5.2,'#967944'],[4.8,night?'#796956':'#d1a765']]){
   c.lineWidth=width;c.strokeStyle=color
   for(const path of routes){c.beginPath();for(const t of path)c.lineTo(...t);c.stroke()}
  }
  for(const d of doors){
   const {x,z,w,d:depth}=d.h
   c.fillStyle='#a77a4d';c.fillRect(x-w/2,z-depth/2,w,depth)
   c.strokeStyle='#583421';c.lineWidth=.42;c.strokeRect(x-w/2,z-depth/2,w,depth)
   if(!d.isHeroInside(p.x,p.z)&&!d.isOpen){
    c.fillStyle=d.i?'#873f29':'#334963';c.fillRect(x-w/2,z-depth/2,w,depth)
    c.fillStyle='#d6ae69';c.fillRect(x-w/2,z-.12,w,.24)
   }
   c.fillStyle=d.isOpen?'#efd791':'#352719';c.fillRect(x-1.5,d.doorWorld.z-.42,3,.84)
  }
  if(goal){
   c.lineWidth=.13;c.strokeStyle=s.track?'#299eff':'#ffdf76';c.beginPath();c.arc(goal.x,goal.z,1.2,0,7);c.stroke()
  }
  c.restore()
  const draw=[]
  function queue(o,name,size,icon){
   const [x,y]=projection(o),a=size*scale
   if(x< -a||x>w+a||y< -a||y>h+a)return
   draw.push({y,paint(){
    const img=art[name]
    oval(x,y,.27*a,.095*a,'#13231355')
    if(img&&img.naturalWidth>900){
     const angle=Math.atan2(Math.sin(o.dir-rig.yaw),Math.cos(o.dir-rig.yaw))
     const row=Math.round(Math.abs(angle)*4/Math.PI)
     const isHero=o===p
     const swingProgress=isHero&&o.swing?1-o.swing/o.duration:0
     const frame=isHero
      ?o.swing?7+Math.min(5,Math.floor(swingProgress*6)):o.moving?1+Math.floor(time*12)%6:0
      :o.moving?1+Math.floor(time*14)%9:0
     c.save();c.translate(x,y);if(angle<0)c.scale(-1,1)
     c.drawImage(img,frame*184,row*184,184,184,-a/2,-a*.81,a,a)
     if(isHero&&!o.perform){
      const drawn=o.weaponTime>0||o.swing>0
      // From the front the body occludes the holstered weapon.
      if(drawn||row>=2){
       const gripX=(drawn?.13:-.08)*a,gripY=(drawn?-.34:-.21)*a
       const tilt=drawn?-.65+swingProgress*2.6:-.52
       c.save()
       c.translate(gripX,gripY)
       c.rotate(tilt)
       c.strokeStyle='#53331f';c.lineWidth=a*.035;c.lineCap='round'
       c.beginPath();c.moveTo(0,a*.04);c.lineTo(0,-a*.31);c.stroke()
       if(s.gear.hand==='cudgel'){
        c.strokeStyle='#6b4027';c.lineWidth=a*.068
        c.beginPath();c.moveTo(0,-a*.25);c.lineTo(0,-a*.34);c.stroke()
       }
       c.restore()
      }
     }
     c.restore()
    }else if(img)c.drawImage(img,x-a/2,y-a*.82,a,a)
    else if(icon){c.font=a*.7+'px sans-serif';c.textAlign='center';c.fillText(icon,x,y)}
    else{
     c.fillStyle='#60452f';c.fillRect(x-a*.06,y-a*.41,a*.12,a*.41)
     oval(x,y-a*.45,a*.32,a*.31,name==='q_autumn_1'?'#b66032':'#375932')
     oval(x-a*.06,y-a*.56,a*.24,a*.22,name==='q_autumn_1'?'#d59843':'#538442')
    }
   }})
  }
  for(const b of props){
   if(b.cache&&!b.cache.wall.enabled||b.tag==='box'||b.tag==='hay'&&s.step>=9)continue
   if(Math.abs(b.x-p.x)+Math.abs(b.z-p.z)>100)continue
   queue(b,b.name,Math.min(5,b.w*1.28),{supply_cart:'🛒',wooden_signpost:'🪧',mossy_boulder:'🪨'}[b.name])
  }
  for(const [x,z] of barrels)queue({x,z},'barrel_crate_cluster',1.65)
  for(const a of folk)queue(a,a.model,a.h*1.85,{chicken:'🐓',cow:'🐄',murphy:'🐎',hawk_meshy:'🦅'}[a.model])
  for(const n of quests[key].nodes)if(!s.trails[key].ids.includes(n.i))queue(n,null,1.8,key==='yard'?'🛡️':'🪺')
  queue({x:0,z:156},'dummy',2.7)
  for(const a of foes)if(a.hp>0){
   queue(a,a.wolf?null:'goblin_scavenger',2.9,'🐺')
   if(!a.wind&&!a.swing)continue
   const [x,y]=projection(a),facing=Math.PI/2-a.dir+rig.yaw
   const radius=(a.wolf?4:3.3)*scale,angle=a.wolf?.56:1.14
   c.save();c.translate(x,y);c.scale(1,.71)
   c.fillStyle=a.wind?'#ef321f60':'#ff682990'
   c.beginPath();c.moveTo(0,0);c.arc(0,0,radius,facing-angle,facing+angle);c.closePath();c.fill();c.restore()
   draw.push({y:y+1,paint(){
    const t=a.wind?0:Math.min(1,(.56-a.swing)/.24)
    const arc=facing+(a.count%2?1:-1)*(a.wind?1.25:1.25-t*1.95)
    c.save();c.translate(x,y-scale);c.rotate(arc)
    if(!a.wolf){
     c.fillStyle='#592b14';c.fillRect(0,-.06*scale,1.65*scale,.12*scale)
     c.fillStyle='#c7cdd6';c.fillRect(1.48*scale,-.23*scale,.4*scale,.46*scale)
    }
    if(a.swing){
     c.strokeStyle='#ffce85';c.lineWidth=5;c.beginPath();c.arc(0,0,scale*1.85,-.75,.75);c.stroke()
    }
    c.restore()
   }})
  }
  queue(p,hero,3.55)
  draw.sort((a,b)=>a.y-b.y).forEach(item=>item.paint())
  drawLite(c,p,s,projection,scale)
  if(p.swing){
   const [x,y]=projection(p,.7),angle=Math.PI/2-p.dir+rig.yaw
   c.strokeStyle='#ffe489';c.lineWidth=4;c.beginPath();c.arc(x,y,scale*1.85,angle-1,angle+1);c.stroke()
  }
 }
 return {doors,key,names,render,projection,renderer:{art},burst(){},unload(){}}
}
