import {icon} from './inventory.js'
const cards=new Set(['gloves','cap','pants','copperRing','locket','band','stick','cudgel','boots','apron'])
export function gearArt(id){
 return cards.has(id)?'<img class="relic" alt="" src="./art/gear/'+id+'.png">':icon(id)
}
// The unlocks follow the existing prologue, including saves from earlier builds.
// Mel's Ranger's Bow is a companion call-in skill, NOT hero ranged equipment.
export const slots={
 head:['Head',['cap']], shoulders:['Shoulders',[]],
 chest:['Body',['plain','apron']],hands:['Hands',['gloves']],
 legs:['Legs',['pants']],feet:['Feet',['shoes','boots']],
 hand:['Melee',['stick','cudgel']],ranged:['Ranged',[]],magic:['Magic',[]],
 ring1:['Ring 1',['copperRing','band']],neck:['Necklace',['locket']],ring2:['Ring 2',['copperRing','band']],
 pin:['Badge',['watch']]
}
const starter={chest:'plain',feet:'shoes',hand:'stick',pin:'none'}
export const equipment={
 cap:['Iron cap','+5 maximum health','',s=>s.step>=17],
 pants:['Traveler’s wool pants','+4 maximum health','',s=>s.step>=4],
 gloves:['Work gloves','+5% melee damage','',s=>s.step>=6],
 copperRing:['Copper farm ring','+4 maximum health','',s=>s.broken?.length>=3],
 band:['Iron militia band','+6% melee damage','',s=>s.trails.yard.done],
 locket:['Sea glass locket','+8 maximum health','',s=>s.solved],
 stick:['Aaron’s practice stick','Standard damage'],
 cudgel:['Goblin cudgel','+45% weapon damage','Recover the scavenger’s cudgel',s=>s.step>=17],
 plain:['Plain clothes','No armor bonus'],
 apron:['Troll-hide work apron','15% less damage taken','Finish the harvest supper',s=>s.step>=6],
 shoes:['Worn shoes','Standard speed'],
 boots:['Trail boots','+10% walking speed','Pass Aaron’s trial',s=>s.step>=4],
 none:['No badge','No health bonus'],
 watch:['Watch badge','+12 maximum health','Complete The Last Watch',s=>s.trails.yard.done]
}
export const owned=(s,id)=>!!equipment[id]&&(!equipment[id][3]||equipment[id][3](s))
export function options(s,slot){
 return slots[slot][1].filter(id=>owned(s,id)&&(!Object.values(s.gear).includes(id)||s.gear[slot]===id))
}
export function loadGear(s){
 s.gear??={hand:s.step>=17?'cudgel':'stick',pin:s.trails.yard.done?'watch':'none'}
 // Migrate legacy Mobile 20 saves that placed melBow in hero ranged gear.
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
 body.innerHTML=`<svg viewBox="0 0 184 184" aria-hidden="true">
 <g stroke="#402313" stroke-width="1.1" stroke-linejoin="round">
 ${g.chest==='apron'?'<path fill="#93542d" d="M83 60h17l2 22 7 28-18 4-16-5 7-27Z"/><path fill="#542d20" d="M79 82h26v5H79z"/><path fill="#c08c45" d="M87 83h8v4h-8z"/><path fill="#764021" d="M84 94h14v7H84z"/>':''}
 ${g.feet==='boots'?'<path fill="#6d3923" d="M77 125h11v23H73l4-7zm19 0h10l1 16 4 7H96z"/><path stroke="#eebd75" d="M77 129h10m10 0h9"/>':''}
 ${g.pin==='watch'?'<path fill="#ffca5c" d="M95 65h10v6l-5 4-5-4Z"/><path stroke="#795329" d="M100 67v5"/>':''}
 <path stroke="#321b13" stroke-width="4.6" stroke-linecap="round" d="M67 116 53 57"/>
 <path stroke="#c48546" stroke-width="2" d="M67 116 53 57"/>
 ${g.hand==='cudgel'?'<path fill="#5f3b22" d="M47 45q8-6 14 2l-2 23-10 3-4-24Z"/><path fill="#c7b59a" d="M49 52l4-1m-3 7l5-1m-4 7l4-1"/>':''}
 </g></svg>`
 panel.append(body)
 for(const slot of Object.keys(slots)){
  const [name]=slots[slot],id=s.gear[slot],list=options(s,slot),item=equipment[id]
  const button=document.createElement('button')
  button.className='wear '+slot
  button.disabled=!list.length
  if(list.length>1||(list.length&&(!id||id==='none')))button.dataset.ready='1'
  button.innerHTML='<small>'+name+'</small>'+(id&&id!=='none'?gearArt(id):'')+'<span>'+(item?item[0]:'Empty')+'</span>'
  if(list.length>1)button.innerHTML+='<strong>⇄</strong>'
  button.onclick=()=>select(slot)
  panel.append(button)
 }
 box.insertBefore(panel,box.querySelector('button:last-of-type'))
 if(s.chapter1?.mel){
  const strip=document.createElement('div')
  strip.className='companion-strip'
  strip.innerHTML='<img src="art/facemel.webp" alt="Mel"><div><strong>Companion Call-In · Mel’s Ranger’s Bow</strong>Mel carries her own bow. Call on her when a high shot or snag needs a steady hand.</div>'
  box.insertBefore(strip,box.querySelector('button:last-of-type'))
 }
}
