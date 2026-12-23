import {move,dist,free} from './land.js'
export const face=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export const near=(p,arr)=>arr.filter(v=>v.hp>0).sort((a,b)=>dist(a,p)-dist(b,p))[0]
export const state=()=>({dir:Math.PI,moving:false,dash:0,guard:0,guardCool:0,inv:0,combo:0,chain:0,swing:0,weaponTime:0,stagger:0,dig:0,reuse:0,wind:0,windTime:0,count:0,cool:0,hit:false})
export function wave(hp){
 return [[-109,-165],[-104,-160],[-111,-169]].map(([x,z],i)=>({...state(),x,z,hp,max:hp,side:i===1?-1:1,cool:i*.6,wake:false}))
}
export function tick(o,dt){
 for(let k of ['inv','guard','guardCool','dash','swing','chain','reuse','stagger','cool','dig'])o[k]=Math.max(0,o[k]-dt)
}
export function guard(p,hold=false){
 if(p.stagger||p.dash)return false
 if(!hold&&p.guardCool)return false
 p.guard=hold?.35:.65
 if(!hold)p.guardCool=.9
 p.swing=0
 return true
}
export function roll(p,stick){
 if(p.reuse||p.stagger)return false
 p.reuse=1.3;p.dash=.27;p.inv=.45;p.swing=0
 p.rollDir=Math.hypot(stick.x,stick.z)>.12?Math.atan2(stick.x,stick.z):p.dir+Math.PI
 return true
}
export function strike(p,targets){
 if(p.swing||p.stagger||p.dash)return false
 let foe=near(p,targets)
 if(foe&&dist(p,foe)<3.65)p.dir=face(p,foe)
 p.combo=p.chain&&p.combo<3?p.combo+1:1;p.chain=1.23
 p.duration=p.combo===3?.59:.43;p.swing=p.duration;p.hit=false
 p.weaponTime=10
 return true
}
function shove(o,a,d){move(o,Math.sin(a)*d,Math.cos(a)*d)}
export function battle(dt,p,stick,foes,stats,level,effect){
 tick(p,dt)
 let speed=7.15*(p.boots?1.1:1)*(1+stats[5]*.006)
 p.moving=false
 if(p.dash)shove(p,p.rollDir,13*dt)
 else if(!p.stagger){
  if(Math.hypot(stick.x,stick.z)>.09){
   p.moving=true
   if(!p.swing)p.dir=Math.atan2(stick.x,stick.z)
   const v=dt*speed*(p.swing?.44:1)
   move(p,stick.x*v,stick.z*v)
  }
  if(p.swing&&!p.hit&&p.swing<=p.duration*.59){
   p.hit=true
   for(let e of foes){
    if(e.hp<=0||dist(p,e)>2.65||Math.cos(face(p,e)-p.dir)<.28)continue
    let heavy=p.combo===3,damage=Math.round((heavy?37:18)*(1+(p.meleeBonus||0))*(p.armed?1.45:1)*(1+stats[0]*.02)*(Math.random()<.004*stats[1]?1.7:1))
    if(e.guard&&!heavy){damage=4;effect(e,'Guarded','#c6e8ff')}
    else effect(e,heavy?'Crush  '+damage:'−'+damage,'#ffdd88')
    e.hp-=damage
    if(!e.dummy){
     if(heavy||(!e.wind&&!e.swing)){if(heavy)e.swing=0;e.stagger=heavy?.46:.14;e.wind=0;e.guard=0}
     shove(e,p.dir,heavy?1.5:.24)
    }
   }
  }
 }
 for(let [i,e] of foes.entries()){
  if(e.dummy||e.hp<=0)continue
  tick(e,dt);e.moving=false
  let d=dist(e,p)
  if(d<9)e.wake=true
  if(!e.wake||e.stagger){e.moving=!e.wake&&!!e.home;continue}
  if(e.wind>0){
   e.wind=Math.max(0,e.wind-dt)
   if(!e.wind){
    e.swing=.56;e.hit=false;e.count++;e.cool=1.58-level*.12
   }
   continue
  }
  if(e.swing){
   if(!e.hit){
    // Commit to the direction shown during the wind-up.
    if(d>1.18)shove(e,e.dir,Math.min(d-1.18,dt*(e.wolf?10:5.5)))
    if(e.swing<=.32){
     e.hit=true
     if(dist(e,p)<(e.wolf?1.95:2.48)&&Math.cos(face(e,p)-e.dir)>(e.wolf?.55:.22)&&!p.inv){
      const raw=Math.round((e.wolf?16:20)*(p.apron?.85:1)*[.7,1,1.3,1.6][level]*(1-.008*stats[4]))
      if(p.guard>0){
       const dmg=Math.max(1,Math.round(raw*.25))
       p.hp-=dmg;p.inv=.42;p.guard=0
       shove(p,e.dir,.22);effect(p,'Blocked −'+dmg,'#a8e6ff')
      }else{
       p.hp-=raw;p.inv=.56;p.stagger=.17
       shove(p,e.dir,e.wolf?.85:.63);effect(p,'−'+raw,'#ff8972')
      }
     }else effect(e,'Miss','#c2ebff')
    }
   }
   continue
  }
  e.dir=face(e,p)
  if(d<(e.wolf?4.05:3.25)&&!e.cool){
   e.wind=e.windTime=[.94,.69,.6,.51][level]+(e.wolf?.08:0)
   e.guard=0;effect(e,'!','#ff834b');continue
  }
  if(!e.wolf&&e.cool>.38&&e.count%2===1)e.guard=.24
  let a=e.dir+(d>3&&d<7?e.side*.38:0),v=((e.wolf?4.55:3.55)+level*.32)*dt
  if(e.cool>.12&&d<3.5){
   shove(e,e.dir+e.side*1.92,v*.68)
   e.moving=true;continue
  }
  if(d>1.48){
   let x=e.x,z=e.z;shove(e,a,v)
   if(Math.hypot(e.x-x,e.z-z)<v*.32)shove(e,a+e.side*1.4,v)
   e.moving=true
  }else if(d<1.15)shove(e,e.dir,-v)
  for(let other of foes)if(other!==e&&other.hp>0&&dist(e,other)<1.24)shove(e,face(other,e),v*.96)
 }
}
