import {move,dist,free} from './land.js'
import {WEAPON_STATS} from './weapon3d.js'
export const face=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export const near=(p,arr)=>arr.filter(v=>v.hp>0).sort((a,b)=>dist(a,p)-dist(b,p))[0]
export const state=()=>({dir:Math.PI,moving:false,dash:0,guard:0,guardCool:0,parryWin:0,inv:0,combo:0,chain:0,swing:0,weaponTime:0,stagger:0,flash:0,dig:0,reuse:0,wind:0,windTime:0,count:0,cool:0,hit:false})
export function wave(hp){
 return [[-109,-165],[-104,-160],[-111,-169]].map(([x,z],i)=>({...state(),x,z,hp,max:hp,side:i===1?-1:1,cool:i*.6,wake:false}))
}
export function tick(o,dt){
 for(let k of ['inv','guard','guardCool','parryWin','dash','swing','chain','reuse','stagger','flash','cool','dig','weaponTime'])o[k]=Math.max(0,(o[k]||0)-dt)
}
export function guard(p,hold=false){
 if(p.stagger||p.dash)return false
 if(!hold&&p.guardCool)return false
 const fresh=p.guard<=.06
 p.guard=hold?.36:.65
 if(fresh)p.parryWin=.34
 if(!hold)p.guardCool=.85
 p.swing=0
 p.weaponTime=Math.max(p.weaponTime||0,7.0)
 return true
}
export function roll(p,stick){
 if(p.reuse||p.stagger)return false
 p.reuse=1.22;p.dash=.27;p.inv=.46;p.swing=0
 p.rollDir=Math.hypot(stick.x,stick.z)>.12?Math.atan2(stick.x,stick.z):p.dir+Math.PI
 return true
}
export function strike(p,targets){
 if(p.swing||p.stagger||p.dash)return false
 const ws=WEAPON_STATS[p.weaponId||(p.armed?'cudgel':'stick')]||WEAPON_STATS.stick
 let foe=near(p,targets)
 if(foe&&dist(p,foe)<ws.reach+1.25)p.dir=face(p,foe)
 p.combo=p.chain&&p.combo<3?p.combo+1:1;p.chain=1.26
 p.duration=(p.combo===3?.56:.40)*ws.speed;p.swing=p.duration;p.hit=false
 p.weaponTime=7.0
 return true
}
function pickAttackTell(e){
 if(e.isGrokthar)return e.phase===2?'Warhammer Slam':(e.count%2===0?'Heavy Cleave':'Warhammer Slam')
 if(e.isTravis||e.brute)return e.count%2===0?'Troll Swing':'Warhammer Slam'
 if(e.alpha)return 'Alpha Lunge'
 if(e.wolf)return 'Timberfang Lunge'
 return ['Goblin Lunge','Spear Thrust','Heavy Cleave'][e.count%3]
}
function enemyTitle(e){
 if(e.isGrokthar)return 'Grokthar'
 if(e.isTravis)return 'Travis'
 if(e.brute)return 'Brute'
 if(e.alpha)return 'Timberfang Alpha'
 if(e.wolf)return 'Timberfang'
 return 'Goblin Raider'
}
function shove(o,a,d){move(o,Math.sin(a)*d,Math.cos(a)*d)}
export function battle(dt,p,stick,foes,stats,level,effect){
 tick(p,dt)
 const ws=WEAPON_STATS[p.weaponId||(p.armed?'cudgel':'stick')]||WEAPON_STATS.stick
 let speed=7.15*(p.boots?1.1:1)*(1+stats[5]*.006)
 p.moving=false
 if(p.dash)shove(p,p.rollDir,13.2*dt)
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
    if(e.hp<=0||dist(p,e)>ws.reach||Math.cos(face(p,e)-p.dir)<.26)continue
    const heavy=p.combo===3
    const crit=Math.random()<(0.004*stats[1]+ws.crit)
    let damage=Math.round((heavy?38:19)*(1+(p.meleeBonus||0))*ws.dmg*(1+stats[0]*.02)*(crit?1.65:1))
    if(e.guard&&!heavy){damage=Math.max(4,Math.round(damage*.25));effect(e,'Guarded '+damage,'#c6e8ff')}
    else if(crit){effect(e,'CRIT '+damage+'!','#7ef6ff')}
    else effect(e,heavy?'Crush '+damage:'−'+damage,'#ffdd88')
    e.hp-=damage;e.flash=.16
    if(!e.dummy){
     const canStagger=heavy||(!e.wind&&!e.swing&&!e.brute&&!e.isGrokthar)
     if(canStagger){if(heavy&&!e.isGrokthar)e.swing=0;e.stagger=(heavy?.48:.15)*ws.stagger;e.wind=heavy&&!e.isGrokthar?0:e.wind;e.guard=0}
     shove(e,p.dir,(heavy?1.45:.24)*(e.brute||e.isGrokthar?.55:1))
    }
   }
  }
 }
 for(let [i,e] of foes.entries()){
  if(e.dummy||e.hp<=0){e.attackTell='';continue}
  tick(e,dt);e.moving=false
  let d=dist(e,p)
  if(d<(e.isGrokthar||e.brute||e.alpha?13:9))e.wake=true
  if(!e.wake||e.stagger){e.attackTell='';e.moving=!e.wake&&!!e.home;continue}
  const enraged=!!(e.isGrokthar&&e.phase===2)
  if(e.wind>0){
   e.wind=Math.max(0,e.wind-dt)
   if(!e.wind){
    e.swing=e.brute||e.isGrokthar?.62:.54;e.hit=false;e.count++
    e.cool=(enraged?1.12:e.alpha?1.24:e.brute?1.68:1.54)-level*.11
   }
   continue
  }
  if(e.swing){
   if(!e.hit){
    // Commit to the direction shown during the wind-up.
    const lungeSpeed=e.alpha?11.5:e.wolf?10:e.isGrokthar?6.8:e.brute?5.8:5.5
    if(d>1.18)shove(e,e.dir,Math.min(d-1.18,dt*lungeSpeed))
    if(e.swing<=.32){
     e.hit=true;e.attackTell=''
     const hitReach=e.isGrokthar?2.95:e.brute?2.75:e.alpha?2.35:e.wolf?1.95:2.48
     if(dist(e,p)<hitReach&&Math.cos(face(e,p)-e.dir)>(e.wolf?.5:.22)&&!p.inv){
      const baseDmg=enraged?32:e.isGrokthar?26:e.brute?28:e.alpha?24:e.wolf?16:20
      const armorMult=p.jerkin?.75:p.apron?.85:1
      const raw=Math.round(baseDmg*armorMult*[.7,1,1.3,1.6][level]*(1-.008*stats[4]))
      if(p.guard>0){
       if(p.parryWin>0){
        p.inv=.55;p.guard=0;p.parryWin=0
        e.stagger=1.15;e.swing=0;e.wind=0;e.attackTell='';e.flash=.22
        shove(e,face(p,e),1.35)
        effect(p,'PARRY!','#7ef6ff')
       }else{
        const blockCut=p.shield>0?p.shield:.50
        const dmg=Math.max(1,Math.round(raw*(1-blockCut)))
        p.hp-=dmg;p.inv=.42;p.guard=0
        shove(p,e.dir,p.shield>0?.14:.26);effect(p,(p.shield>0?'Shield Block −':'Blocked −')+dmg,'#a8e6ff')
       }
      }else{
       p.hp-=raw;p.inv=.56;p.stagger=.17
       shove(p,e.dir,e.brute||e.isGrokthar?.95:e.wolf?.85:.63);effect(p,'−'+raw,'#ff8972')
      }
     }else effect(e,'Miss','#c2ebff')
    }
   }
   continue
  }
  e.dir=face(e,p)
  const triggerDist=e.alpha?4.55:e.wolf?4.05:e.isGrokthar?3.85:e.brute?3.55:3.25
  if(d<triggerDist&&!e.cool){
   const baseWind=[.94,.69,.6,.51][level]
   e.wind=e.windTime=baseWind+(e.brute?.18:e.isGrokthar?(enraged?-.08:.12):e.wolf?.06:0)
   e.attackTell=pickAttackTell(e);e.enemyTitle=enemyTitle(e);e.guard=0;effect(e,'!','#ff834b');continue
  }
  if(!e.wolf&&!e.brute&&e.cool>.38&&e.count%2===1)e.guard=.24
  const moveBase=e.alpha?5.1:e.wolf?4.55:enraged?4.3:e.isGrokthar?3.85:e.brute?3.35:3.55
  let a=e.dir+(d>3&&d<7?e.side*.38:0),v=(moveBase+level*.32)*dt
  if(e.cool>.12&&d<3.5){
   shove(e,e.dir+e.side*1.92,v*.68)
   e.moving=true;continue
  }
  if(d>1.48){
   let x=e.x,z=e.z;shove(e,a,v)
   if(Math.hypot(e.x-x,e.z-z)<.01)shove(e,e.dir+e.side*1.2,v)
   e.moving=true
  }
  for(let j=i+1;j<foes.length;j++){
   let o=foes[j];if(o.hp<=0)continue
   let gap=dist(e,o);if(gap>0&&gap<1.6)shove(o,face(e,o),(1.6-gap)/2)
  }
 }
}
