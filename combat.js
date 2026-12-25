import {move,dist,free} from './land.js'
import {WEAPON_STATS} from './weapon3d.js'
export const face=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export const near=(p,arr)=>arr.filter(v=>v.hp>0).sort((a,b)=>dist(a,p)-dist(b,p))[0]
export const state=()=>({dir:Math.PI,moving:false,dash:0,guard:0,guardCool:0,parryWin:0,counterWin:0,inv:0,combo:0,chain:0,swing:0,weaponTime:0,stagger:0,poiseCool:0,flash:0,dig:0,reuse:0,wind:0,windTime:0,count:0,cool:0,followUp:0,hit:false})
export function wave(hp){
 return [[-109,-165],[-104,-160],[-111,-169]].map(([x,z],i)=>({...state(),x,z,hp,max:hp,side:i===1?-1:1,cool:i*.5,wake:false}))
}
export function tick(o,dt){
 for(let k of ['inv','guard','guardCool','parryWin','counterWin','dash','swing','chain','reuse','stagger','poiseCool','flash','cool','dig','weaponTime'])o[k]=Math.max(0,(o[k]||0)-dt)
}
export function guard(p,hold=false,level=1){
 if(p.stagger||p.dash)return false
 if(!hold&&p.guardCool)return false
 const fresh=p.guard<=.06
 p.guard=hold?.36:.62
 if(fresh)p.parryWin=[.34,.28,.24,.20][level]??.28
 if(!hold)p.guardCool=.88
 p.swing=0
 p.weaponTime=Math.max(p.weaponTime||0,7.0)
 return true
}
export function roll(p,stick,level=1){
 if(p.reuse||p.stagger)return false
 p.reuse=[1.15,1.32,1.40,1.48][level]??1.32
 p.dash=.26
 p.inv=[.46,.38,.34,.30][level]??.38
 p.swing=0
 p.rollDir=Math.hypot(stick.x,stick.z)>.12?Math.atan2(stick.x,stick.z):p.dir+Math.PI
 return true
}
export function strike(p,targets){
 if(p.swing||p.stagger||p.dash)return false
 const ws=WEAPON_STATS[p.weaponId||(p.armed?'cudgel':'stick')]||WEAPON_STATS.stick
 let foe=near(p,targets)
 if(foe&&dist(p,foe)<ws.reach+1.25)p.dir=face(p,foe)
 p.combo=p.chain&&p.combo<3?p.combo+1:1;p.chain=1.22
 p.duration=(p.combo===3?.56:.40)*ws.speed;p.swing=p.duration;p.hit=false
 p.weaponTime=7.0
 return true
}
function pickAttackTell(e){
 if(e.followUp>0)return e.isGrokthar?'Follow-up Cleave':'Backhand Smash'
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
   const isCounter=p.counterWin>0
   let spentCounter=false
   for(let e of foes){
    if(e.hp<=0||dist(p,e)>ws.reach||Math.cos(face(p,e)-p.dir)<.26)continue
    const heavy=p.combo===3
    const crit=Math.random()<(0.004*stats[1]+ws.crit)
    const counterMult=isCounter?1.32:1
    let damage=Math.round((heavy?34:17)*(1+(p.meleeBonus||0))*ws.dmg*(1+stats[0]*.02)*counterMult*(crit?1.55:1))
    if(e.guard&&!heavy&&!isCounter){damage=Math.max(4,Math.round(damage*.25));effect(e,'Guarded '+damage,'#c6e8ff')}
    else if(isCounter){spentCounter=true;effect(e,'COUNTER '+damage+'!','#7ef6ff')}
    else if(crit){effect(e,'CRIT '+damage+'!','#7ef6ff')}
    else effect(e,heavy?'Crush '+damage:'−'+damage,'#ffdd88')
    e.hp-=damage;e.flash=.16
    if(!e.dummy){
     const isBoss=!!(e.isGrokthar||e.isTravis)
     const isElite=!!(isBoss||e.brute||e.alpha)
     const midAttack=!!(e.wind>0||e.swing>0)
     if(heavy&&!isBoss&&(!isElite||!midAttack)){
      if(!isElite){e.swing=0;e.wind=0;e.attackTell=''}
      e.stagger=(isElite?.22:.42)*ws.stagger*[1.15,1,.85,.72][level]
      e.poiseCool=1.5;e.guard=0
     }else if(!heavy&&!isElite&&!midAttack&&e.poiseCool<=0){
      e.stagger=.13*ws.stagger*[1.15,1,.82,.65][level]
      e.poiseCool=1.35;e.guard=0
     }
     shove(e,p.dir,(heavy?1.25:.18)*(isBoss?.32:isElite?.52:1))
    }
   }
   if(spentCounter)p.counterWin=0
  }
 }
 for(let [i,e] of foes.entries()){
  if(e.dummy||e.hp<=0){e.attackTell='';continue}
  tick(e,dt);e.moving=false
  let d=dist(e,p)
  if(d<(e.isGrokthar||e.isTravis||e.brute||e.alpha?14.5:10.5))e.wake=true
  if(!e.wake||e.stagger){e.attackTell='';e.moving=!e.wake&&!!e.home;continue}
  const enraged=!!(e.isGrokthar&&e.phase===2)
  if(e.wind>0){
   e.wind=Math.max(0,e.wind-dt)
   if(!e.wind){
    e.swing=e.brute||e.isGrokthar||e.isTravis?.58:.50;e.hit=false;e.count++
    const baseCool=enraged?.76:e.alpha?.90:e.isGrokthar?1.02:e.brute||e.isTravis?1.18:1.05
    e.cool=Math.max(.35,baseCool-level*.12)
   }
   continue
  }
  if(e.swing){
   if(!e.hit){
    // Commit to the direction shown during the wind-up.
    const lungeSpeed=e.alpha?12.2:e.wolf?10.6:e.isGrokthar?7.6:e.brute||e.isTravis?6.6:6.2
    if(d>1.15)shove(e,e.dir,Math.min(d-1.15,dt*lungeSpeed))
    if(e.swing<=.30){
     e.hit=true;e.attackTell=''
     const hitReach=e.isGrokthar?3.1:e.brute||e.isTravis?2.9:e.alpha?2.5:e.wolf?2.1:2.6
     const inArc=dist(e,p)<hitReach&&Math.cos(face(e,p)-e.dir)>(e.wolf?.45:.18)
     if(inArc&&!p.inv){
      const baseDmg=enraged?56:e.isGrokthar?44:e.isTravis||e.brute?46:e.alpha?40:e.wolf?26:32
      const armorMult=p.jerkin?.75:p.apron?.85:1
      const raw=Math.round(baseDmg*armorMult*[.65,1,1.35,1.75][level]*(1-.008*stats[4]))
      if(p.guard>0){
       if(p.parryWin>0){
        p.inv=.52;p.guard=0;p.parryWin=0;p.counterWin=1.6
        e.stagger=1.15*[1.15,1,.85,.72][level];e.swing=0;e.wind=0;e.followUp=0;e.attackTell='';e.flash=.24
        shove(e,face(p,e),1.35)
        effect(p,'PARRY!','#7ef6ff')
       }else{
        const blockCut=p.shield>0?p.shield:.50
        const dmg=Math.max(2,Math.round(raw*(1-blockCut)))
        p.hp-=dmg;p.inv=.34;p.guard=0
        shove(p,e.dir,p.shield>0?.16:.30);effect(p,(p.shield>0?'Shield Block −':'Blocked −')+dmg,'#a8e6ff')
       }
      }else{
       p.hp-=raw;p.inv=.42;p.stagger=.20
       shove(p,e.dir,e.brute||e.isGrokthar||e.isTravis?1.05:e.wolf?.9:.68);effect(p,'−'+raw,'#ff8972')
      }
     }else if(inArc&&p.dash>0){
      p.counterWin=1.4
      effect(p,'EVADE!','#7ef6ff')
     }else effect(e,'Miss','#c2ebff')
     // Multi-hit follow-up for enraged Grokthar and Travis on heavy slams
     if((enraged||e.isTravis)&&e.followUp===0&&e.count%2===1&&dist(e,p)<4.2){
      e.followUp=1
     }else if(e.followUp>0){
      e.followUp=0
     }
    }
   }
   if(e.swing<=0.02&&e.followUp>0&&dist(e,p)<4.5){
    e.swing=0;e.dir=face(e,p)
    e.wind=e.windTime=[.52,.40,.34,.29][level]??.40
    e.attackTell=pickAttackTell(e);e.enemyTitle=enemyTitle(e);effect(e,'!!','#ff5533')
   }
   continue
  }
  e.dir=face(e,p)
  const triggerDist=e.alpha?4.7:e.wolf?4.2:e.isGrokthar?4.05:e.brute||e.isTravis?3.75:3.4
  if(d<triggerDist&&!e.cool){
   const baseWind=[.92,.62,.52,.43][level]
   e.wind=e.windTime=Math.max(.30,baseWind+(e.brute||e.isTravis?.14:e.isGrokthar?(enraged?-.08:.08):e.wolf?.04:0))
   e.attackTell=pickAttackTell(e);e.enemyTitle=enemyTitle(e);e.guard=0;effect(e,'!','#ff834b');continue
  }
  if(!e.wolf&&!e.brute&&!e.isTravis&&!e.isGrokthar&&e.cool>.28&&e.count%2===1)e.guard=.28
  const moveBase=e.alpha?5.45:e.wolf?4.85:enraged?4.65:e.isGrokthar?4.15:e.brute||e.isTravis?3.75:3.9
  let a=e.dir+(d>2.8&&d<7.5?e.side*.42:0),v=(moveBase+level*.38)*dt
  if(e.cool>.10&&d<3.3){
   shove(e,e.dir+e.side*1.85,v*.76)
   e.moving=true;continue
  }
  if(d>1.42){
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
