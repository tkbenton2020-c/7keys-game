import {icon} from './inventory.js'
const cards=new Set(['gloves','cap','pants','copperRing','locket','band','stick','cudgel','boots','apron'])
export function gearArt(id){
 return cards.has(id)?'<img class="relic" alt="" src="./art/gear/'+id+'.png">':icon(id)
}
// The unlocks follow the existing prologue & chapter 1 progression, including saves from earlier builds.
// Mel's Ranger's Bow is a companion call-in skill, NOT hero ranged equipment.
export const slots={
 head:['Head',['cap']], shoulders:['Shoulders',[]],
 chest:['Body',['plain','apron','jerkin']],hands:['Hands',['gloves']],
 legs:['Legs',['pants']],feet:['Feet',['shoes','boots']],
 hand:['Melee',['stick','cudgel','longsword','tideBlade','raiderCleaver']],offhand:['Off-Hand',['grandyShield','militiaBuckler','huntersBow']],ranged:['Ranged',[]],magic:['Magic',[]],
 ring1:['Ring 1',['copperRing','band','tollRing']],neck:['Necklace',['locket']],ring2:['Ring 2',['copperRing','band','tollRing']],
 pin:['Badge',['watch']]
}
const starter={chest:'plain',feet:'shoes',hand:'stick',pin:'none'}
export const equipment={
 cap:['Iron cap','+5 maximum health','Buy at Ed’s Armory',s=>false],
 pants:['Traveler’s wool pants','+4 maximum health','Claim Mel’s Pour Farm Bounty',s=>!!s.chapter1?.bounties?.includes('farm')],
 gloves:['Work gloves','+5% melee damage','Buy at Ed’s Armory',s=>false],
 copperRing:['Copper farm ring','+4 maximum health','Smash 3 supply crates',s=>s.broken?.length>=3],
 band:['Iron militia band','+6% melee damage','Claim Mel’s Hogback Bounty',s=>!!s.chapter1?.bounties?.includes('hogback')],
 tollRing:['Old Tollhouse Signet','+12% melee damage · +8 max HP','Buy at Charli’s Gatehouse or find Tollhouse Vault',s=>!!s.secrets?.includes('tollhouse')],
 locket:['Sea glass locket','+8 maximum health','Claim Mel’s Sea-Cove Alpha Bounty',s=>!!(s.chapter1?.bounties?.includes('alpha')||s.secrets?.includes('seacove'))],
 stick:['Practice stick','Standard reach & damage'],
 cudgel:['Ed’s Forged Cudgel','+45% weapon damage · Heavy stagger','Starter weapon from Ed at the Training Yard',s=>!!(s.chapter1?.edKit||s.chapter1?.stage>=1)],
 longsword:['Militia longsword','+85% weapon damage · Extended reach','Buy at Ed’s Armory or beat Travis on Hogback Road',s=>!!(s.longsword||s.chapter1?.travisFight1)],
 tideBlade:['Smuggler’s Tide-Steel Shortblade','+105% weapon damage · Fast +20% crit','Buy at Charli’s Gatehouse or find Sea-Cove',s=>!!s.secrets?.includes('seacove')],
 raiderCleaver:['Grokthar’s Raider Cleaver','+125% weapon damage · Brutal stagger','Defeat Grokthar in Broken Hills',s=>!!s.chapter1?.groktharDefeated],
 plain:['Plain clothes','No armor bonus'],
 apron:['Troll-hide work apron','15% less damage taken','Buy at Ed’s Armory',s=>false],
 jerkin:['Padded jerkin','25% less damage taken · +10 max HP','Buy at Charli’s Gatehouse or find Split-Rock Hollow',s=>!!s.secrets?.includes('splitrock')],
 shoes:['Worn shoes','Standard speed'],
 boots:['Trail boots','+10% walking speed','Buy at Ed’s Armory',s=>false],
 none:['No badge','No health bonus'],
 watch:['Watch badge','+12 maximum health','Complete The Last Watch',s=>!!s.trails?.yard?.done],
 grandyShield:['Grandy’s Round Shield','70% block reduction · +6 max HP','Buy at Charli’s Gatehouse Vault',s=>false],
 militiaBuckler:['Militia Buckler','65% block reduction · +4% melee','Starter shield from Ed at the Training Yard',s=>!!(s.chapter1?.edKit||s.chapter1?.stage>=1)],
 huntersBow:['Ashwood Shortbow','Left-hand bow grip · +10% crit','Claim Mel’s Pour Farm Bounty',s=>!!s.chapter1?.bounties?.includes('farm')]
}
export const owned=(s,id)=>!!equipment[id]&&(!equipment[id][3]||!!(s?.owned?.includes(id)||s?.bought?.includes(id))||equipment[id][3](s))
export function options(s,slot){
 return slots[slot][1].filter(id=>owned(s,id)&&(!Object.values(s.gear).includes(id)||s.gear[slot]===id))
}
export function loadGear(s){
 s.gear??={hand:s.step>=17?'cudgel':'stick',pin:s.trails?.yard?.done?'watch':'none'}
 if(s.gear.ranged==='melBow')s.gear.ranged=null
 for(const [slot,[,ids]] of Object.entries(slots)){
  if(!ids.includes(s.gear[slot])||!owned(s,s.gear[slot]))s.gear[slot]=starter[slot]??null
 }
 if(s.gear.ring1===s.gear.ring2)s.gear.ring2=null
}
export function wear(s,slot,id){
 if(!Object.hasOwn(slots,slot))return false
 if(id==null||id==='none'&&slot==='pin'){
  s.gear[slot]=starter[slot]??null
  return true
 }
 if(!options(s,slot).includes(id))return false
 s.gear[slot]=id
 return true
}
export function dress(box,s,select){
 const panel=document.createElement('section')
 panel.className='outfit'
 const body=document.createElement('div')
 body.className='figure'
 body.style.backgroundImage='url(sprites/'+s.hero+'.webp)'
 body.setAttribute('role','img')
 body.setAttribute('aria-label',s.name+' · '+Object.values(s.gear).filter(id=>id&&id!=='none').map(id=>equipment[id][0]).join(', '))
 const g=s.gear
 const wepCol=g.hand==='raiderCleaver'?'#c9493b':g.hand==='tideBlade'?'#49e2d6':g.hand==='longsword'?'#dce4ec':g.hand==='cudgel'?'#a8703c':'#c48546'
 body.innerHTML=`<svg viewBox="0 0 184 184" aria-hidden="true">
 <g stroke="#402313" stroke-width="1.1" stroke-linejoin="round">
 ${g.chest==='jerkin'?'<path fill="#5d4230" d="M81 58h22l4 24 6 28-21 5-18-5 5-28Z"/><path stroke="#d4a44a" d="M84 68h16m-17 10h18m-17 10h16"/>':g.chest==='apron'?'<path fill="#93542d" d="M83 60h17l2 22 7 28-18 4-16-5 7-27Z"/><path fill="#542d20" d="M79 82h26v5H79z"/><path fill="#c08c45" d="M87 83h8v4h-8z"/><path fill="#764021" d="M84 94h14v7H84z"/>':''}
 ${g.feet==='boots'?'<path fill="#6d3923" d="M77 125h11v23H73l4-7zm19 0h10l1 16 4 7H96z"/><path stroke="#eebd75" d="M77 129h10m10 0h9"/>':''}
 ${g.pin==='watch'?'<path fill="#ffca5c" d="M95 65h10v6l-5 4-5-4Z"/><path stroke="#795329" d="M100 67v5"/>':''}
 <path stroke="#321b13" stroke-width="4.6" stroke-linecap="round" d="M67 116 53 57"/>
 <path stroke="${wepCol}" stroke-width="2.4" d="M67 116 53 57"/>
 ${g.hand==='cudgel'?'<path fill="#8e522d" d="M47 46 57 44 62 67 51 69Z"/><path stroke="#c4c4b2" d="M49 52l9-2m-8 8l9-2"/>':''}
 </g></svg>`
 panel.append(body)
 const list=document.createElement('div')
 list.className='slots'
 for(const [slot,[label]] of Object.entries(slots)){
  const id=s.gear[slot],item=equipment[id]
  const button=document.createElement('button')
  button.type='button'
  button.innerHTML=gearArt(id||'none')+'<span><small>'+label+'</small><b>'+(item?item[0]:'Empty')+'</b><i>'+(item?item[1]:'No gear yet')+'</i></span>'
  button.onclick=()=>select(slot)
  list.append(button)
 }
 panel.append(list)
 box.append(panel)
}
