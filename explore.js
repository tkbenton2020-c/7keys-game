import {inChapter,hogback,brokenHills,inRoadZone,chapterGoal,advance,migrate,roadSpawn,brokenHillsSpawn,roadStops,bhStops,discoverRoad,foxBaitSpot,foxCoverSpot} from './chapter1-progress.js'
import { farmArrival } from './farm/approach.js?v=25'
import {sequence,particles as drawMotion} from './motion.js'
function expression(name,line){
 const index={
  Aaron:/Funny thing|passed/.test(line)?0:/stick|red paint/.test(line)?1:2,
  Mel:/Murphy|dance|packing pie/.test(line)?1:/quiet|Seven keys|well|roof/.test(line)?2:0,
  Leslie:/laughs|hens/.test(line)?0:/burn/.test(line)?1:2,
  Ed:/liked you/.test(line)?0:/fine rail|Roots|Loose ash|path by/.test(line)?2:1
 }[name]
 if(name==='Charli')return 'art/facecharli.webp'
 if(name==='Grokthar'||name==='Grokthar, Goblin Raider')return 'art/facegrokthar.webp'
 if(name==='Ed'&&/Under the table|light out|tracks beyond|Watch their/.test(line))return 'art/eddie-alert.webp'
 if(index!=null)return 'art/'+(name==='Ed'?'eddie':name.toLowerCase())+'-'+index+'.webp'
}
let complete
function perform(kind,done){
 if(p.perform)return
 closeCard()
 const target=inChapter(s)?goal():({Fill:{x:-96,z:-98},Douse:{x:60,z:-119},Pour:{x:60,z:-119},Dig:{x:-112,z:-173},Open:{x:-112,z:-173}})[kind]||goal()
 p.perform=sequence(p,kind,target)
 complete=done
 $('hud').classList.add('acting')
 $('objective').textContent=kind+'…'
}
function animateAction(dt){
 const m=p.perform,last=m.t
 m.t=Math.min(1,last+dt/m.length)
 const strike=['Dig','Repair','Pry'].includes(m.kind)
 for(const beat of strike?[.19,.59]:[.36]){
  if(last<beat&&m.t>=beat)sound(strike?155:390,.19,.06,strike?56:740)
 }
 if(m.t>=1){
  const done=complete
  complete=null;p.perform=null
  $('hud').classList.remove('acting')
  done()
 }
}
import {icon,supplies} from './inventory.js'
import {options,gearArt,equipment,slots,owned,loadGear,wear,dress} from './gear.js'
import * as T from './vendor/three.module.js'
import {actor,asset} from './view.js'
import {WEAPON_STATS,createHeroWeapon} from './weapon3d.js'
import {createHeroGear} from './gear3d.js'
import {caches,restore,refresh,nearby,smash} from './loot.js'
import {quests,area,titles,encounter,collect,localGoal} from './regions.js'
import {evidence,chimes,correct} from './mystery.js'
import {rig,folk,wander,packs,patrol} from './life.js'
const params=new URLSearchParams(location.search)
const lightMode=params.get('mode')==='light'
const farmVisit=params.get('visit')==='farm'
const loadGraphics=key=>key==='brokenhills'?import('./broken-hills-view.js').then(m=>({create:m.createBrokenHills})):key==='hogback'?import('./hogback-view.js').then(m=>({create:m.createRoad})):lightMode?import('./lite.js'):import('./view.js')
let wild=[],roadFoes=[],bhFoes=[]
const foes=()=>brokenHills(s)?bhFoes.filter(a=>a.hp>0&&dist(a,p)<38):hogback(s)?roadFoes.filter(a=>a.hp>0&&dist(a,p)<38):s.step===15?enemies:s.step<4?spar:wild.filter(a=>a.hp>0&&dist(a,p)<36)
const danger=()=>foes().some(e=>e.wake&&dist(e,p)<10)
const work=[[-21,-40,'Day one · Bind the grain in the gold field','Bind'],[76,-111,'Day two · Feed the horses east of the barn','Feed'],[-40,-59,'Day three · Go inside the farmhouse for supper','Dine']]
function task(){
 if(inChapter(s))return chapterGoal(s).task
 if(s.step===19&&s.unearthed)return 'Open the Leach box'
 if(s.step===5&&s.day)return work[s.day-1][2]
 if(s.step===18&&s.pried)return 'Walk inside and take the shovel'
 return goals[s.step]
}
const verb=()=>inChapter(s)?chapterGoal(s).label:s.step===19&&s.unearthed?'Open':s.step===5&&s.day?work[s.day-1][3]:s.step===18&&s.pried?'Take':labels[s.step]
import {stops,discover,destination,atlas,syncVisited} from './travel.js'
import {safePosition,spots,region,free,move,routes,dist,clamp,height,zones,zoneOf,perimeterState} from './land.js'
import {ensureExplored,revealAround,exploredPercent,paintFog,SECRETS,secretCount,isRevealed,paintTerrainBase,mapLabel,playerArrow,objectiveRing,gateDot,mapCompass} from './fog.js'
import {wave,state,battle,roll,strike,guard,near} from './combat.js'
const $=id=>document.getElementById(id),canvas=$('world'),fx=$('fx'),ctx=fx.getContext('2d')
const sources={faceaaron:'art/faceaaron.webp',faceed:'art/faceed.webp',facemel:'art/facemel.webp',facecharli:'art/facecharli.webp',facegrokthar:'art/facegrokthar.webp'}
const statNames=['Might','Aim','Arcana','Vigor','Guard','Swiftness']
const effects=['Melee damage','Critical hits and future bow damage','Spell power once you learn magic','Maximum health','Damage resistance','Movement speed']
let stats=[4,2,1,4,2,3],saveKey=farmVisit?'leach.farm-visit.1':'leach.explore.1',saved,saveOK=true,practiceMode=false,prePracticeSave=null
function setPracticeMode(on){
 practiceMode=!!on
 const badge=$('practiceBadge');if(badge)badge.hidden=!practiceMode
}
const goals=[
 'Step up to the red target and strike','Brace against the dummy','Evade sideways with the stick','Land three blows on the dummy',
 'Follow the road north to the fork','Find Mel on the farmhouse porch','Find water west of the farmhouse','Carry water to the east barn','Pull hay clear on the barn’s east side','Salvage tools from the cart south of the hay',
 'Find cut timber in the eastern woodlot','Patch the fence south of the barn','Return to the stone well','Cool the barn’s last embers','Meet Ed outside the farmhouse','Track three scavengers north of the well',
 'Recover the dropped cudgel','Return to Ed on the porch','Pry open the shed in the northeast','Search the ash grove past the well for claw marks','Bring the letter to Mel','Leave by the south road beyond the yard']
const talks={
0:['Aaron','We start everyone on a stick. Most of them stay on it.','Walk with the stick. Drag the world to turn, pinch or drag vertically to zoom. Stand close to the red target and tap Attack. Use Talk when you want a hint.'],
4:['Aaron','By the book, you passed. The book is very forgiving.','Here’s your Threat Log. Blank, obviously. The Pour Farm is hiring. Take the gate. Look at the shield by my rack if you have a minute. Open Tasks to pick a side story.'],

6:['Ed','Under the table! Leslie, get down!','Ed pulls Mel and Leslie under the table. The plume casts a dragon’s shadow across the farm. Far under the mountain, the Heart-Chain holds. Then the hay catches.'],
10:['Ed','See those scratches past the well? Goblins. They were looking for something.','Morning • The tool shed’s nailed shut. You want my father’s shovel? Help me get the fence up and the barn cool first.'],
15:['Ed','Put that light out. There’s one by the well. Two more down by the fence.','They’re digging north of the well. When a shovel goes up, step aside. Strike three times for a guard-breaking blow.'],
17:['Ed','I kept that shed nailed shut for years. I suppose the old man would’ve liked you.','Dawn • Ed holds out a split rail. “If you can get it out, it’s yours.”'],
20:['The keepers’ letter','“When the mountain wakes, bring this to the Pour Farm. Seven keys. One willing hand.”','Inside the Leach box, a soot-black map of the valley. A circle marks the caravan road.'],
21:['Mel','Dad says it’s a fairy tale. Mum’s already packing pie.','Mel reads the letter twice. “I’ve got a chicken coop to finish first.” She folds the map and slips it inside her coat.']}
let s,p,playing=false,muted=false,audio,world,loadedHero,loading=false
let enemies=[],spar=[],particles=[],shake=0,clock=0,toastTime=0,cooldown=0,stick={x:0,z:0},pointer=null,held=false,attackId=null,origin,freeze=0,trialHits=0
function goal(){
 if(inChapter(s))return chapterGoal(s)
 if(s.step===15)return near(p,enemies)
 if(s.step===5&&s.day){let [x,z]=work[s.day-1];return {x,z}}
 if(s.step===18)return {x:124,z:s.pried?-159:-155}
 return s.step===16?s.drop:spots[s.step]
}
const hasRing=id=>s.gear.ring1===id||s.gear.ring2===id
const maxHP=()=>100+(s.gear.head==='cap'?5:0)+(s.gear.legs==='pants'?4:0)+(s.gear.neck==='locket'?8:0)+(hasRing('copperRing')?4:0)+(hasRing('tollRing')?8:0)+(s.gear.chest==='jerkin'?10:0)+(s.gear.pin==='watch'?12:0)+(s.gear.offhand==='grandyShield'?6:0)+12*(s.stats[3]-1)
const foeHP=()=>Math.round(120*[.7,1,1.35,1.75][s.level])
const foeDamage=()=>Math.round(32*[.65,1,1.35,1.75][s.level]*(1-.008*s.stats[4]))
const difficulty=()=>['Squire','Knight','Warrior','Hero'][s.level]
try{saved=JSON.parse(localStorage.getItem(saveKey));if(!saved||!Number.isInteger(saved.step)||saved.step<0||saved.step>22||saved.stats?.length!==6)saved=null}catch{}
// Import the old standalone prologue only if no current game exists.
if(!saved)try{
 const old=JSON.parse(localStorage.getItem('leach.prologue.1'))
 if(old&&Number.isInteger(old.step)&&old.step>=0&&old.step<=22&&old.stats?.length===6){
  saved={step:old.step,name:old.name||'Ash',hero:old.hero==='female'?'female':'male',level:old.level??1,stats:old.stats,valley:2,pos:old.step>=5?{x:-40,z:-52}:{x:0,z:160}}
 }
}catch{}
const SLOT_KEYS=['leach.explore.slot.1','leach.explore.slot.2','leach.explore.slot.3']
const DIFF_NAMES=['Squire','Knight','Warrior','Hero']
function snapshotState(){
 if(p){s.pos={x:p.x,z:p.z};if(inChapter(s)&&Number.isFinite(p.hp))s.chapter1HP=Math.max(1,p.hp)}
 s.savedAt=Date.now()
 return JSON.parse(JSON.stringify(s))
}
function save(){
 if(practiceMode)return
 saved=snapshotState()
 try{localStorage.setItem(saveKey,JSON.stringify(saved))}catch{saveOK=false}
}
function readSlot(key){
 try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw):null}catch{return null}
}
function formatSavedAt(ts){
 if(!ts)return 'Earlier save'
 try{return new Date(ts).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}catch{return 'Saved'}
}
function describeSave(data){
 const zone=titles[area(data.pos||{z:160})]||'Militia Grounds'
 const diff=DIFF_NAMES[data.level??1]||'Knight'
 const stage=inChapter(data)?'Ch.1 · Stage '+(data.chapter1?.stage??0)+' / 18':'Prologue · Step '+(data.step??0)+' / 22'
 return {zone,diff,stage,time:formatSavedAt(data.savedAt)}
}
async function returnToMainSave(){
 if(loading)return
 const main=readSlot(saveKey)||prePracticeSave
 setPracticeMode(false)
 prePracticeSave=null
 if(!main){closeCard();toast('No main save found yet.',2.5);return}
 await loadState(main,{practice:false})
 toast('Returned to Main Save',2.5)
}
async function loadState(data,opts={}){
 if(!data||loading)return
 closeCard()
 if(!opts.practice)setPracticeMode(false)
 const nextData=JSON.parse(JSON.stringify(data))
 nextData.trails??={yard:{ids:[]},farm:{ids:[]}}
 loadGear(nextData)
 migrate(nextData)
 ensureExplored(nextData)
 s=nextData
 restore(s);s.clues??=[];s.cleared??=[];wild=packs(s);roadFoes=makeRoadFoes(s);bhFoes=makeBHFoes(s)
 const pos=safePosition(s.pos)||{x:0,z:160}
 p={...state(),...pos,hp:inChapter(s)&&Number.isFinite(s.chapter1HP)?clamp(s.chapter1HP,1,maxHP()):maxHP()}
 const targetKey=area(p)
 if(!opts.practice&&!practiceMode)save()
 if(!melUnlocked(s)&&s.activeHero==='mel')s.activeHero='ash'
 s.hero=activeHeroKey()
 syncPartyUI()
 if(!world||world.key!==targetKey){
  await crossing(targetKey)
 }else{
  if(world?.setHero)await world.setHero(s.hero)
  for(const d of world.doors){
   const open=!!(s.pos&&d.isHeroInside(s.pos.x,s.pos.z)||d.i===2&&s.pried)
   if(open!==d.isOpen)d.toggle()
  }
  if(targetKey==='hogback'||targetKey==='brokenhills'){rig.yaw=Math.PI;rig.zoom=.9;p.dir=0}
  world.render(p,s,[],0,0,bearing())
 }
 syncPartyUI()
 $('hud').classList.toggle('raised',!!s.raised)
 $('objective').textContent=task()
 toast('Loaded · '+titles[targetKey],2.5)
}
function buildJumpPreset(id){
 const base={
  name:s?.name||'Travis',hero:s?.hero||'male',mainHero:s?.mainHero||(s?.hero==='mel_playable'?'male':(s?.hero||'male')),mainName:s?.mainName||s?.name||'Ash',activeHero:s?.activeHero||(s?.hero==='mel_playable'?'mel':'ash'),level:s?.level??1,
  stats:s?.stats?.length===6?[...s.stats]:[4,2,1,4,2,3],
  raised:!!s?.raised,valley:2,
  gear:{weapon:'stick'},owned:['stick'],
  trails:{yard:{ids:[]},farm:{ids:[]}},clues:[],cleared:[]
 }
 if(id==='yard')return {...base,step:0,day:0,pos:{x:0,z:160},visited:['yard']}
 if(id==='explore-yard')return {...base,step:4,day:0,pos:{x:-10,z:106},visited:['yard']}
 if(id==='explore-farm')return {
  ...base,step:22,day:3,pried:true,pos:{x:-10,z:86},visited:['yard','farm'],
  chapter1:{stage:0,zone:'farm',mel:false,foxDone:false,rescued:false,loot:false,secret:false,scouts:[],bhFoes:[],seen:['gate'],bhSeen:['bhGate'],roadEntered:false,bhEntered:false,foxCreeping:false,foxAtBait:false,m25:true}
 }
 if(id==='explore-hogback')return {
  ...base,step:22,day:3,pried:true,pie:true,pos:{x:0,z:247.5},visited:['yard','farm','hogback'],
  chapter1:{stage:6,zone:'hogback',mel:true,foxDone:true,rescued:false,loot:false,secret:false,scouts:[],bhFoes:[],seen:['gate'],bhSeen:['bhGate'],roadEntered:true,bhEntered:false,travisFight1:false,travisBrawl:false,active:null,m25:true}
 }
 if(id==='explore-brokenhills')return {
  ...base,step:22,day:3,pried:true,pie:true,gear:{hand:'longsword',offhand:'grandyShield',feet:'boots',chest:'apron'},owned:['stick','cudgel','longsword','grandyShield','boots','apron'],
  pos:{x:0,z:477.5},visited:['yard','farm','hogback','brokenhills'],
  chapter1:{stage:13,zone:'brokenhills',mel:true,foxDone:true,rescued:true,loot:true,secret:false,scouts:[0,1],bhFoes:[],seen:['gate','ambush','birch','cart','cache','southgate'],bhSeen:['bhGate'],roadEntered:true,bhEntered:true,travisFight1:true,wagonBraced:true,active:null,m25:true}
 }
 if(id==='brokenhills-camp')return {
  ...base,step:22,day:3,pried:true,pie:true,gear:{hand:'longsword',offhand:'grandyShield',feet:'boots',chest:'apron'},owned:['stick','cudgel','longsword','grandyShield','boots','apron'],
  pos:{x:-2,z:506},visited:['yard','farm','hogback','brokenhills'],
  chapter1:{stage:13,zone:'brokenhills',mel:true,foxDone:true,rescued:true,loot:true,secret:false,scouts:[0,1],bhFoes:[],seen:['gate','ambush','birch','cart','cache','southgate'],bhSeen:['bhGate','overlook'],roadEntered:true,bhEntered:true,travisFight1:true,wagonBraced:true,active:null,m25:true}
 }
 if(id==='coop')return {
  ...base,step:22,day:3,pried:true,pos:{x:-29.5,z:-40.5},visited:['yard','farm'],
  chapter1:{stage:0,zone:'farm',mel:false,foxDone:false,rescued:false,loot:false,secret:false,scouts:[],bhFoes:[],seen:['gate'],bhSeen:['bhGate'],roadEntered:false,bhEntered:false,foxCreeping:false,foxAtBait:false,m25:true}
 }
 if(id==='birch')return {
  ...base,step:22,day:3,pried:true,pie:true,pos:{x:1.2,z:304.5},visited:['yard','farm','hogback'],
  chapter1:{stage:7,zone:'hogback',mel:true,foxDone:true,rescued:false,loot:false,secret:false,scouts:[],bhFoes:[],seen:['gate','ambush'],bhSeen:['bhGate'],roadEntered:true,bhEntered:false,travisFight1:false,travisBrawl:false,active:null,m25:true}
 }
 if(id==='wagon')return {
  ...base,step:22,day:3,pried:true,pie:true,pos:{x:-4.6,z:353.0},visited:['yard','farm','hogback'],
  chapter1:{stage:8,zone:'hogback',mel:true,foxDone:true,rescued:false,loot:false,secret:false,scouts:[0],bhFoes:[],seen:['gate','ambush','birch','cart'],bhSeen:['bhGate'],roadEntered:true,bhEntered:false,travisFight1:true,travisBrawl:false,wagonBraced:false,wagonMisses:0,active:null,m25:true}
 }
 return {
  ...base,step:22,day:3,pried:true,pie:true,pos:{x:8.5,z:403},visited:['yard','farm','hogback'],
  chapter1:{stage:11,zone:'hogback',mel:true,foxDone:true,rescued:true,loot:false,secret:false,scouts:[0],bhFoes:[],seen:['gate','ambush','birch','cart','cache'],bhSeen:['bhGate'],roadEntered:true,bhEntered:false,travisFight1:true,travisBrawl:false,wagonBraced:true,active:null,m25:true}
 }
}
async function jumpToScene(id,label){
 if(loading)return
 if(!practiceMode){
  prePracticeSave=readSlot(saveKey)||(s?snapshotState():null)
 }
 setPracticeMode(true)
 const preset=buildJumpPreset(id)
 trialHits=0;spar=wave(60)
 await loadState(preset,{practice:true})
 if(id==='birch'){rig.yaw=Math.PI;rig.zoom=.9;p.dir=0}
 else if(id==='wagon'){rig.yaw=Math.PI*.82;rig.zoom=.9;p.dir=-.6}
 else if(id==='scouts'){rig.yaw=Math.PI;rig.zoom=.9;p.dir=.3}
 else if(id==='coop'){rig.yaw=-Math.PI/2;rig.zoom=.76;p.dir=Math.PI/2}
 else if(id==='explore-yard'){rig.yaw=0;rig.zoom=.62;p.dir=Math.PI}
 else if(id==='explore-farm'){rig.yaw=Math.PI;rig.zoom=.62;p.dir=0}
 else if(id==='explore-hogback'){rig.yaw=Math.PI;rig.zoom=.85;p.dir=0}
 else if(id==='explore-brokenhills'||id==='brokenhills-camp'){rig.yaw=Math.PI;rig.zoom=.9;p.dir=0}
 else{rig.yaw=0;rig.zoom=.76;p.dir=Math.PI}
 world?.render(p,s,s.step<4?[]:foes(),0,0,bearing())
 toast('Practice Mode · '+label+' (Main save protected)',2.8)
}
function sceneJumpMenu(){
 if(p?.perform)return
 card('Scene Jump · Test only','Testing shortcut: pick any scene or free-roam area to try it right away.','Test only · Jump straight to any scene or free-roam area. Manual save slots stay untouched.',[['Back to pause',pause],['Resume',closeCard]])
 const box=$('card');box.classList.add('jumps')
 const list=document.createElement('div');list.className='jump-list'
 const presets=[
  ['explore-yard','Explore · Militia Grounds (Yard Gate)','Free-roam the fenced Militia Grounds from the north gate to Pour Farm'],
  ['explore-farm','Explore · Pour Farm (Farm Gate)','Free-roam Pour Farm inside its fences, hedges & cliffs from the south gate'],
  ['explore-hogback','Explore · Hogback Road (Road Gate)','Free-roam the rebuilt 200m Hogback Road pass from the north gate'],
  ['explore-brokenhills','Explore · Broken Hills (Camp Gate)','Free-roam Broken Hills from the north stone gate toward Grokthar’s camp'],
  ['brokenhills-camp','Broken Hills · Grokthar’s Raid Camp','Scout the watchtower alarm bell, fight Grokthar & win Charli’s Ring of Keys'],
  ['yard','Militia Grounds · Dummy Trial','Yard opening trial with Aaron & combat target'],
  ['coop','Pour Farm · Fox & Coop Beat','3-beat coop repair, feather tracks & fox bait scene'],
  ['birch','Hogback Road · Travis behind the Skinny Birch','Replay the birch hiding gag, brawl & wooden stool payoff'],
  ['wagon','Hogback Road · Hanging Wagon Rescue','Replay inspect, wheel brace & on-scene Call Mel bow shot'],
  ['scouts','Hogback Road · Goblin Scouts & Broken Hills Gate','Test combat, Dodge/Block & Broken Hills border sign']
 ]
 for(const [id,title,desc] of presets){
  const btn=document.createElement('button');btn.className='jump-btn';btn.dataset.jump=id
  btn.innerHTML='<strong>'+title+'</strong><small>'+desc+'</small>'
  btn.onclick=()=>{sound(540,.22,.05,820);jumpToScene(id,title)}
  list.append(btn)
 }
 box.insertBefore(list,box.querySelector('button'))
}
function saveLoadMenu(){
 if(p?.perform)return
 card('Save & Load','Manage your autosave and 3 manual slots.','Saves stay private on this device.',[['Back to pause',pause],['Resume',closeCard]])
 const box=$('card');box.classList.add('saves')
 const list=document.createElement('div');list.className='slot-list'
 const addRow=(title,key,isAuto)=>{
  const data=readSlot(key)
  const row=document.createElement('div');row.className='slot-row'+(isAuto?' auto':'')
  const head=document.createElement('div');head.className='slot-head'
  const meta=document.createElement('div');meta.className='slot-meta'
  if(data){
   const info=describeSave(data)
   head.innerHTML='<span>'+title+' · '+info.zone+'</span><span>'+info.time+'</span>'
   meta.textContent=info.stage+' · '+info.diff+(data.name?' · '+data.name:'')
  }else{
   head.innerHTML='<span>'+title+'</span><span>Empty</span>'
   meta.textContent='No save in this slot yet.'
  }
  const btns=document.createElement('div');btns.className='slot-btns'
  if(!isAuto){
   const sb=document.createElement('button');sb.className='gold';sb.textContent=data?'Overwrite':'Save'
   sb.disabled=danger()
   sb.onclick=()=>{
    try{localStorage.setItem(key,JSON.stringify(snapshotState()));sound(620,.25,.05,880);toast(title+' saved',2);saveLoadMenu()}
    catch{toast('Storage unavailable')}
   }
   btns.append(sb)
  }
  if(data){
   const lb=document.createElement('button');lb.textContent='Load'
   lb.onclick=()=>{sound(500,.25,.05,740);loadState(data)}
   btns.append(lb)
   if(!isAuto){
    const db=document.createElement('button');db.className='danger';db.textContent='Delete'
    db.onclick=()=>{try{localStorage.removeItem(key)}catch{};sound(200,.2,.04,120);toast(title+' cleared',2);saveLoadMenu()}
    btns.append(db)
   }
  }
  row.append(head,meta,btns);list.append(row)
 }
 addRow('Autosave',saveKey,true)
 SLOT_KEYS.forEach((key,i)=>addRow('Slot '+(i+1),key,false))
 box.insertBefore(list,box.querySelector('button'))
}
function home(){
 complete=null;if(p)p.perform=null;$('hud').classList.remove('acting')
 $('edition').textContent=lightMode?'Mobile 24 · Light':'Mobile 24 · 3D'
 $('offline').textContent=lightMode?'Switch to 3D':'Use lighter graphics'
 $('offline').href=(lightMode?'./?v=24':'./?v=24&mode=light')+(farmVisit?'&visit=farm':'')
 $('farmwalk').textContent=farmVisit?'Back to main game':'Walk Pour Farm'
 $('farmwalk').href=farmVisit?'./?v=24':'./?v=24&visit=farm'
 if(farmVisit)$('intro').textContent='Follow the cart tracks to the farmhouse. The front door opens when you get close and tap Open.'
 release();
 playing=false;$('cover').hidden=false;$('hud').hidden=$('veil').hidden=$('setup').hidden=true;$('title').hidden=false
 $('resume').hidden=!saved;$('resume').textContent=saved?.step===22?'Continue · Chapter 1':'Continue · '+(saved?.name||'')
 $('newgame').textContent=farmVisit?'Start farm walk':saved?'New hero':'Begin your story'
}
function showStats(){
 const left=16-stats.reduce((a,b)=>a+b,0)
 $('left').textContent=left+' points left';$('begin').disabled=!!left
 $('stats').replaceChildren()
 stats.forEach((n,i)=>{
  let el=document.createElement('div');el.className='stat'
  el.innerHTML='<span>'+statNames[i]+'</span><button aria-label="Reduce '+statNames[i]+'">−</button><b>'+n+'</b><button aria-label="Raise '+statNames[i]+'">+</button>'
  el.querySelectorAll('button').forEach((btn,j)=>{btn.disabled=j?!left:n===1;btn.onclick=()=>{stats[i]+=j?1:-1;showStats();$('hint').textContent=effects[i]}})
  $('stats').append(el)
 })
}
$('newgame').onclick=()=>{
 if(farmVisit)return start({step:5,day:0,name:'Ash',hero:saved?.hero||'female',level:1,stats:[4,2,1,4,2,3],valley:2,pos:{...farmArrival}})
 $('setup').hidden=false;$('title').hidden=true;showStats();$('begin').textContent=saved?'Replace save & enter':'Enter the yard'}
$('back').onclick=home
$('begin').onclick=()=>start({step:0,name:$('name').value.trim()||'Ash',hero:$('sex').value,level:$('level').selectedIndex,stats:[...stats]})
$('resume').onclick=()=>start(structuredClone(saved))
function sound(f=440,length=.14,v=.045,end=f,type='sine'){
 if(muted||!audio)return
 let t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain()
 o.type=type;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,t+length)
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+length)
 o.connect(g).connect(audio.destination);o.start();o.stop(t+length)
}
function trailTarget(){
 if(!s.track||hogback(s))return
 if(s.track==='bells')return evidence.find((q,i)=>!s.clues.includes(i))||{x:60,z:-125}
 return localGoal(s,s.track,folk)
}
function bearing(){return trailTarget()||goal()}
function side(){
 return s.step>=4&&!hogback(s)?encounter(s,p,folk):null
}
function clue(key){
 if(key==='bells')return s.clues.length===3?'Ring the bells inside the east barn':'Inspect '+trailTarget().site
 const q=quests[key],a=s.trails[key]
 if(a.done)return q.reward
 const next=localGoal(s,key,folk)
 return next.name?'Return to '+q.person:'Search '+next.hint
}
function trailBook(key){
 const a=s.trails[key],q=quests[key]
 const pages=a.ids.slice().sort().map(i=>q.nodes[i].text)
 const buttons=[['Task book',tasks],['Close',closeCard]]
 if(!a.done)buttons.unshift([s.track===key?'Follow main story':'Track this trail',()=>{
  follow(s.track===key?null:key)
 }])
 card(q.title,pages.join('\n\n')||'A local story you can follow whenever you like.',titles[key]+' · '+clue(key),buttons)
}
function investigate(node){
 const key=node.key,q=quests[key]
 collect(s,node)
 if(node.turnIn){
  if(key==='yard'){s.gear.pin='watch';p.hp=Math.min(maxHP(),p.hp+12)}
  if(s.track===key)s.track=null
  save();sound(500,.6,.08,900)
  return card(q.person,q.end,q.reward)
 }
 sound(640,.35,.06,920);save()
 card(q.title,node.text,clue(key),[['Track trail',()=>{s.track=key;save();closeCard()}],['Keep exploring',closeCard]])
}
async function crossing(forcedKey){
 const key=forcedKey||area(p)
 if(loading||!world||key===world.key)return
 loading=true;release();save()
 const screen=$('passage')
 screen.classList.remove('fade-out')
 screen.hidden=false;screen.className=key
 $('destination').textContent=titles[key]
 $('passnote').textContent=key==='brokenhills'?'Broken Hills · Grokthar’s Goblin Raid Camp. Watch the watchtower alarm bell.':key==='hogback'?'Chapter 1 · Hogback Road. Follow the caravan ambush trail south.':key==='yard'?'Look for the shields along the old watch route.':'Pour Farm · Home Hollows.'
 $('loadbar').value=0
 try{
  const {create}=await loadGraphics(key)
  await new Promise(resolve=>requestAnimationFrame(()=>resolve()))
  const next=await create(canvas,s.hero,(i,n)=>$('loadbar').value=i/n,key,world.renderer)
  world.unload(next.names)
  world=next
  if(key==='farm'&&s.pried&&world.doors[2]&&!world.doors[2].isOpen)world.doors[2].toggle()
  if(key==='brokenhills'){bhFoes=makeBHFoes(s);rig.yaw=Math.PI;rig.zoom=.9;p.dir=0}
  else if(key==='hogback'){roadFoes=makeRoadFoes(s);rig.yaw=Math.PI;rig.zoom=.9;p.dir=0}
  else if(key==='farm'&&inChapter(s)&&s.chapter1?.stage===0){rig.yaw=-Math.PI/2;rig.zoom=.76;p.dir=Math.PI/2}
  else{rig.zoom=.76}
  particles=[];shake=freeze=0
  world.render(p,s,[],0,0,bearing())
  $('objective').textContent=task()
  toast(key==='brokenhills'?'Broken Hills · Grokthar’s Raid Camp':key==='hogback'?'Hogback Road · Chapter 1':titles[key]+(quests[key]?' · '+quests[key].title+' in Tasks':''),3)
  screen.classList.add('fade-out')
  await new Promise(resolve=>setTimeout(resolve,120))
 }catch(e){
  console.error(e);world=null;home()
  window.__showErrorToast?.('Couldn’t load '+titles[key]+'. Your crossing is saved. Tap Continue to retry.')
 }finally{screen.hidden=true;screen.classList.remove('fade-out');loading=false}
}
async function start(data){
 if(loading)return
 setPracticeMode(false)
 try{audio??=new AudioContext();audio.resume()}catch{}
 loading=true
 let button=$(data===saved?'resume':$('setup').hidden?'resume':'begin')
 let old=button.textContent
 for(let b of document.querySelectorAll('#cover button'))b.disabled=true
 try{
  s=data
  s.trails??={yard:{ids:[]},farm:{ids:[]}}
  loadGear(s)
  if(!s.valley){
   for(let v of [s.pos,s.drop])if(v){v.x*=4;v.z=v.z>=36&&v.z<=44?v.z+117:v.z*4}
   s.valley=2
  }
  migrate(s)
  ensureExplored(s)
  const key=area(s.pos||{z:160})
  const loadingScreen=$('passage')
  if(params.get('region')&&inChapter(s)){
   loadingScreen.hidden=false;loadingScreen.className=key;$('cover').hidden=true
   $('destination').textContent=titles[key]
   $('passnote').textContent='Chapter 1 · The Bridge That Fell. Loading the next area. Your progress is saved.'
   $('loadbar').value=0
  }
  // Seamless in-place Hogback Road loading without page reload
  if(!melUnlocked(data)&&data.activeHero==='mel'){
   data.activeHero='ash';data.hero=data.mainHero||(data.hero==='mel_playable'?'male':(data.hero||'male'))
  }
  const desiredHero=(data.activeHero==='mel'&&melUnlocked(data))?'mel_playable':(data.mainHero||(data.hero==='mel_playable'?'male':(data.hero||'male')))
  if(!world||loadedHero!==desiredHero||world.key!==key){
   const {create}=await loadGraphics(key)
   const next=await create(canvas,desiredHero,(i,n)=>{button.textContent=titles[key]+' · '+Math.round(i/n*100)+'%';$('loadbar').value=i/n},key,world?.renderer)
   world?.unload(next.names);world=next
   loadedHero=desiredHero
  }
  s=data;if(!s.mainHero||s.mainHero==='mel_playable')s.mainHero=(s.hero&&s.hero!=='mel_playable')?s.hero:'male';if(!s.mainName)s.mainName=s.name||'Ash';if(!melUnlocked(s)&&s.activeHero==='mel')s.activeHero='ash';s.hero=activeHeroKey();playing=true;$('cover').hidden=true;$('hud').hidden=false;syncPartyUI()
  $('hud').classList.toggle('raised',!!s.raised)
  restore(s);s.clues??=[];s.cleared??=[];wild=packs(s);roadFoes=makeRoadFoes(s);bhFoes=makeBHFoes(s)
  if(!s.visited?.includes("yard")&&s.step>=4)(s.visited??=[]).push("yard")
  rig.yaw=key==='hogback'||key==='brokenhills'?Math.PI:0;rig.zoom=key==='hogback'||key==='brokenhills'?.9:.76
  for(const d of world.doors){
   const open=!!(s.pos&&d.isHeroInside(s.pos.x,s.pos.z)||d.i===2&&s.pried)
   if(open!==d.isOpen)d.toggle()
  }
  let pos=safePosition(s.pos)||{x:0,z:160}
  if(farmVisit&&dist(pos,farmArrival)<1)rig.yaw=Math.atan2(14,25)
  p={...state(),...pos,hp:inChapter(s)&&Number.isFinite(s.chapter1HP)?clamp(s.chapter1HP,1,maxHP()):maxHP()};if(key==='hogback'||key==='brokenhills')p.dir=0;else if(inChapter(s)&&s.chapter1.stage===0){rig.yaw=-Math.PI/2;p.dir=Math.PI/2}
  s.visited??=[]
  for(let d of discoveries){if(s.found?.includes(d.name))discover(s,d)}
  discover(s,p);enter(s.step,true)
 }catch(e){
  console.error(e);home();window.__showErrorToast?.('The scene could not start. Retry or switch graphics modes below.')
 }finally{$('passage').hidden=true;loading=false;button.textContent=old;for(let b of document.querySelectorAll('#cover button'))b.disabled=false}
}
let outside=null,downOutside=false
$('veil').onpointerdown=e=>{downOutside=e.target===$('veil')}
$('veil').onpointercancel=()=>{downOutside=false}
$('veil').onclick=e=>{
 const tap=downOutside&&e.target===$('veil')
 downOutside=false
 if(tap)outside?.()
}
function closeCard(){stopDollPreview();outside=null;$('card').classList.remove('travel');$('veil').hidden=true;release()}
function toast(msg,time=2){$('feedback').textContent=msg;toastTime=time}
function card(title,body,note,buttons=[['Continue',closeCard]]){
 outside=null;downOutside=false
 let box=$('card');box.classList.remove('travel','taskbook','bag','healing','dialogue','wardrobe');$('veil').hidden=false;release()
 box.replaceChildren()
 let portrait=expression(title,body)||sources['face'+title.toLowerCase()]
 if(portrait){box.classList.add('dialogue');let img=new Image();img.alt=title;img.onerror=()=>{img.onerror=null;img.src='art/face'+title.toLowerCase()+'.webp'};img.src=portrait;box.append(img)}
 for(let [tag,txt] of [['h2',title],['p',body],['p',note]]){let el=document.createElement(tag);el.textContent=txt;if(txt===note)el.className='note';box.append(el)}
 for(let [label,action] of buttons){let b=document.createElement('button');b.textContent=label;if(!box.querySelector('button'))b.className='gold';b.onclick=()=>{sound(490);action()};box.append(b)}
 box.scrollTop=0
}
function pause(){
 if(p?.perform)return
 if(!danger()&&!practiceMode)save()
 const note=practiceMode?'Practice Mode · Main autosave is protected and will not be overwritten.':(saveOK?'Autosave runs at each objective, or use Save & Load for manual slots.':'Storage unavailable. Progress lasts until this tab closes.')
 const btns=[['Resume',closeCard]]
 if(practiceMode)btns.push(['Return to Main Save',returnToMainSave])
 btns.push(['Save & Load',saveLoadMenu],['Scene Jump',sceneJumpMenu],['Face north',()=>{rig.yaw=0;rig.zoom=.76;closeCard()}],[s.raised?'Lower controls':'Raise controls',()=>{s.raised=!s.raised;$('hud').classList.toggle('raised',s.raised);save();closeCard()}],['Task book',tasks],[muted?'Sound on':'Mute',()=>{muted=!muted;pause()}],['Title',home])
 card(practiceMode?'At rest · Practice Mode':'At rest',task(),note,btns)
}
$('compass').onclick=()=>{rig.yaw=0;toast('Facing north',1)}
$('pause').onclick=pause
if($('partySwitch'))$('partySwitch').onclick=()=>switchPartyHero()
$('pack').onclick=journal
function evidenceNear(){
 return s.step>=4&&evidence.find(q=>dist(q,p)<2.9)
}
function follow(key){
 s.track=key;save();closeCard()
 toast(key?'Blue marker · '+(key==='bells'?'The Silent Bells':quests[key].title):'Gold marker · Main story')
}
function tasks(){
 if(inChapter(s))return card('Chapter 1 tasks',task(),(s.chapter1.secret?'Hidden camp cache found.':'Optional: investigate the smoke off the east trail.')+' · '+(s.chapter1.mel?'Mel recruited (Bow Call-In)':'Mel not yet recruited')+(s.chapter1.rescued?' · Caravan guard recruited':'')+(s.chapter1.travisFight1?' · Travis defeated 1/5':''),[['Map',openMap],['Close',closeCard]])
 const buttons=[[(!s.track?'◆  ':'')+'Main story · '+task(),()=>follow(null)]]
 if(s.step>=4){
  for(const key of ['yard','farm']){
   const a=s.trails[key]
   buttons.push([(s.track===key?'◆  ':'')+quests[key].title+' · '+(a.done?'Complete':a.ids.length+'/4'),()=>trailBook(key)])
  }
  buttons.push([(s.track==='bells'?'◆  ':'')+'The Silent Bells · '+(s.solved?'Complete':s.clues.length+'/3'),notebook])
 }
 buttons.push(['Close',closeCard])
 card('Task book',s.track?'Following '+(s.track==='bells'?'The Silent Bells':quests[s.track].title):'Following the main story',s.step<4?'Pass Aaron’s trial to unlock three side stories.':'Gold marks your main story. Blue marks the side task you choose.',buttons)
 const box=$('card')
 box.classList.add('taskbook')
 for(const b of box.querySelectorAll('button'))if(b.textContent.startsWith('◆'))b.className=s.track?'blue':'gold'
 else b.className=''
}
$('tasks').onclick=tasks
function pickGear(slot){
 const name=slots[slot][0],ids=options(s,slot)
 const back=()=>journal(true)
 const buttons=ids.map(id=>{
  const [title,bonus]=equipment[id]
  return [(id===s.gear[slot]?'Wearing · ':'Equip · ')+title+'\n'+bonus,()=>{
   if(!wear(s,slot,id))return back()
   p.hp=Math.min(p.hp,maxHP())
   save();back()
  }]
 })
 if(s.gear[slot]&& !['none','plain','shoes','stick'].includes(s.gear[slot])){
  buttons.push(['Remove '+equipment[s.gear[slot]][0],()=>{
   wear(s,slot,null);p.hp=Math.min(p.hp,maxHP());save();back()
  }])
 }
 buttons.push(['Back to equipment',back])
 card(name,ids.length>1?'Choose one item to wear.':'Your gear','',buttons)
 const box=$('card');box.classList.add('wardrobe')
 outside=closeCard
 const opts=box.querySelectorAll('button')
 ids.forEach((id,i)=>{
  const b=opts[i],active=s.gear[slot]===id
  const pic=document.createElement('span')
  pic.innerHTML=gearArt(id)
  const detail=document.createElement('span')
  const [title,bonus]=equipment[id]
  const state=document.createElement('small')
  state.textContent=active?'Equipped':'Tap to equip'
  const heading=document.createElement('strong')
  heading.textContent=title
  detail.append(state,heading,bonus)
  b.replaceChildren()
  b.append(pic,detail)
  b.disabled=active
  b.className='compare'+(active?' worn':'')
  b.setAttribute('aria-pressed',String(active))
 })

}
function notebook(){
 const notes=evidence.map((q,i)=>s.clues.includes(i)?q.who+' · “'+q.line+'”':q.site+' · Search nearby').join('\n\n')
 card('The silent bells',notes,s.solved?'The bell line is repaired. Leslie has packed an extra pie.':'Optional · Find the three tampered signals. Try the box inside the east barn.',[...(s.solved?[]:[[s.track==='bells'?'Follow main story':'Track this trail',()=>follow(s.track==='bells'?null:'bells')]]),['Task book',tasks],['Close',closeCard]])
}
function inspect(q){
 const i=evidence.indexOf(q)
 if(!s.clues.includes(i)){s.clues.push(i);save();sound(790,.4)}
 card(q.title,q.text,'Evidence '+s.clues.length+' / 3 · Ask '+q.who+' about it or read the witness notes in Tasks.',[['Read notes',notebook],['Leave',closeCard]])
}
function bells(seq=[],miss=false){
 if(s.solved)return card('The signal box','The repaired line hums in the wind. Below the three bells, Ed has carved a fourth little mark. Your initials.',task())
 if(s.clues.length<3)return card('The signal box','Three brass bells sit mute in the hay. A warning scratched into the lid reads “Play the last alarm to reset the line.”','Find the cut signals at Tide Pools, Cart Tracks and North Field.',[['Read notes',notebook],['Leave',closeCard]])
 if(seq.length===3){
  if(!correct(seq)){sound(135,.4);return bells([],true)}
  s.solved=true;if(s.track==='bells')s.track=null;s.pie=true;save();sound(520,.7,.1,1050)
  return card('A fourth sound','Three clear notes. Then a click. Inside the box lies a goblin’s wedge, wrapped in a strip of caravan canvas. Somebody wanted the caravan road quiet.','Ed frees the clapper. Mel runs a new line from the loft. Leslie slips a wrapped pie into your pack. Use it once to recover your health.')
 }
 const buttons=chimes.filter(c=>!seq.includes(c)).map(c=>[c,()=>{sound([660,523,392][chimes.indexOf(c)],.5);bells([...seq,c])}])
 card('The last alarm',miss?'The latch rattles and resets. Which two bells could never be neighbors?':seq.join('  •  ')||'Repeat the three sounds in the order the family heard them.',evidence.map(q=>q.who+' · '+q.line).join('\n\n'),[...buttons,['Reset',()=>bells()],['Leave',closeCard]])
}
function healthBar(box){
 const bar=document.createElement('div')
 bar.className='vitality'
 bar.setAttribute('aria-live','polite')
 bar.innerHTML='<i style="width:'+clamp(p.hp/maxHP()*100,0,100)+'%"></i><strong>Health '+Math.max(0,Math.ceil(p.hp))+' / '+maxHP()+'</strong>'
 box.insertBefore(bar,box.querySelector('p'))
}
function healing(key,used=false){
 const [name,verb,power]=supplies[key],count=Number(s[key]||0)
 const amount=Math.max(0,Math.min(power,maxHP()-p.hp))
 const canUse=count>0&&amount>0
 const question=!amount?'Health full':!count?'None left':used?'Use another?':'Are you sure?'
 const buttons=[]
 let committed=false
 if(canUse)buttons.push([verb+' · +'+amount+' HP',()=>{
  if(committed||!s[key]||p.hp>=maxHP())return
  committed=true
  if(key==='pie')s.pie=false
  else s[key]--
  p.hp=Math.min(maxHP(),p.hp+power)
  $('life').style.width=(p.hp/maxHP()*100)+'%'
  save();sound(470,.3,.04,820);healing(key,true)
 }])
 buttons.push([canUse?'Cancel':'Back to bag',journal],['Done',closeCard])
 card(name,question,count+' left in your bag',buttons)
 const box=$('card')
 box.classList.add('healing')
 const image=document.createElement('div');image.innerHTML=icon(key)
 box.insertBefore(image,box.querySelector('p'))
 healthBar(box)
 outside=closeCard
}
// ---- Mobile 31: Diablo-style Paper-Doll + Tabbed Grid Backpack ----
const gearFx={
 cap:{hp:5},pants:{hp:4},locket:{hp:8},copperRing:{hp:4},tollRing:{melee:12,hp:8},watch:{hp:12},
 gloves:{melee:5},band:{melee:6},cudgel:{weapon:45},longsword:{weapon:85},tideBlade:{weapon:105},raiderCleaver:{weapon:125},
 apron:{resist:15},jerkin:{resist:25,hp:10},boots:{speed:10},
 grandyShield:{block:70,hp:6},militiaBuckler:{block:65,melee:4},huntersBow:{crit:10}
}
const itemRarities={
 tideBlade:'epic',raiderCleaver:'epic',tollRing:'epic',
 longsword:'rare',jerkin:'rare',locket:'rare',watch:'rare',melBow:'rare',grandyShield:'rare',huntersBow:'rare',
 cudgel:'uncommon',apron:'uncommon',boots:'uncommon',cap:'uncommon',band:'uncommon',pie:'uncommon',militiaBuckler:'uncommon'
}
const rarityLabel={common:'Common',uncommon:'Uncommon',rare:'Rare',epic:'Epic'}
const itemRarity=id=>itemRarities[id]||'common'
const starters={chest:'plain',feet:'shoes',hand:'stick',pin:'none'}
let bagSel=null // {kind:'bag',id} | {kind:'worn',slot} | {kind:'item',key,name,desc,act} | {kind:'offhand',tab}
let bagTab=1 // 1 = Gear, 2 = Supplies & Quest, 3 = Relics & All
let offhandTab=1 // 1 = Ranged / Mel, 2 = Magic / Keys
const slotsForItem=id=>Object.keys(slots).filter(k=>slots[k][1].includes(id))
const isRing=id=>id==='band'||id==='copperRing'||id==='tollRing'
function bestSlot(id){
 const c=slotsForItem(id)
 if(!c.length)return null
 if(isRing(id))return c.find(k=>!s.gear[k])||c[0]
 return c[0]
}
function spareGear(){
 const out=new Map()
 for(const slot of Object.keys(slots))for(const id of options(s,slot))if(s.gear[slot]!==id&&!out.has(id))out.set(id,slot)
 return out
}
const signed=(d,suffix='')=>(d>0?'+':d<0?'−':'±')+(Math.abs(d)%1?Math.abs(d).toFixed(1):Math.abs(d))+suffix
function statProfile(id){
 const fx=gearFx[id]||{},out=[]
 const ws=WEAPON_STATS[id]
 if(ws){
  out.push({k:'dmg',label:'Damage',v:Math.round(ws.dmg*100),txt:Math.round(ws.dmg*100)+'%',better:1,suffix:'%'})
  out.push({k:'reach',label:'Reach',v:ws.reach,txt:ws.reach.toFixed(2)+' m',better:1,suffix:' m',dec:true})
  const spd=Math.round(100/ws.speed)
  out.push({k:'speed',label:'Speed',v:spd,txt:spd+'%',better:1,suffix:'%'})
  out.push({k:'crit',label:'Crit',v:Math.round(ws.crit*100),txt:Math.round(ws.crit*100)+'%',better:1,suffix:'%'})
  out.push({k:'stagger',label:'Stagger',v:Math.round(ws.stagger*100),txt:Math.round(ws.stagger*100)+'%',better:1,suffix:'%'})
  return out
 }
 if(fx.weapon)out.push({k:'weapon',label:'Weapon',v:fx.weapon,txt:'+'+fx.weapon+'%',better:1,suffix:'%'})
 if(fx.melee)out.push({k:'melee',label:'Melee',v:fx.melee,txt:'+'+fx.melee+'%',better:1,suffix:'%'})
 if(fx.block)out.push({k:'block',label:'Block',v:fx.block,txt:'−'+fx.block+'% dmg',better:1,suffix:'%'})
 if(fx.crit)out.push({k:'crit',label:'Crit',v:fx.crit,txt:'+'+fx.crit+'%',better:1,suffix:'%'})
 if(fx.resist)out.push({k:'resist',label:'Armor',v:fx.resist,txt:'−'+fx.resist+'% dmg',better:1,suffix:'%'})
 if(fx.hp)out.push({k:'hp',label:'Max HP',v:fx.hp,txt:'+'+fx.hp,better:1,suffix:''})
 if(fx.speed)out.push({k:'walk',label:'Speed',v:fx.speed,txt:'+'+fx.speed+'%',better:1,suffix:'%'})
 return out
}
function shortStat(id){
 const pr=statProfile(id)
 if(!pr.length)return ''
 const a=pr[0]
 if(a.k==='dmg')return a.txt
 if(a.k==='block')return '−'+a.v+'%'
 if(a.k==='resist')return '−'+a.v+'%'
 if(a.k==='hp')return '+'+a.v+' HP'
 return a.txt
}
function primaryScore(id){
 const pr=statProfile(id)
 if(!pr.length)return 0
 if(WEAPON_STATS[id])return pr[0].v
 return pr.reduce((t,r)=>t+r.v,0)
}
function upgradeMark(id){
 const slot=bestSlot(id);if(!slot)return ''
 const cur=s.gear[slot],curReal=cur&&cur!=='none'?cur:null
 if(isRing(id)){
  const others=slotsForItem(id).map(k=>s.gear[k]).filter(x=>x&&x!=='none')
  if(slotsForItem(id).some(k=>!s.gear[k]||s.gear[k]==='none'))return '<em class="up" title="Upgrade">▲</em>'
  return primaryScore(id)>Math.min(...others.map(primaryScore))?'<em class="up" title="Upgrade">▲</em>':''
 }
 if(!curReal||['plain','shoes','stick'].includes(curReal))return primaryScore(id)>primaryScore(curReal)?'<em class="up" title="Upgrade">▲</em>':''
 return primaryScore(id)>primaryScore(curReal)?'<em class="up" title="Upgrade">▲</em>':''
}
function statChipsHTML(id,curReal){
 const a=statProfile(id),b=curReal&&curReal!==id?statProfile(curReal):[]
 const keys=[...a.map(r=>r.k),...b.map(r=>r.k).filter(k=>!a.some(r=>r.k===k))]
 if(!keys.length)return '<span class="statchip same"><em>Bonus</em><b>No combat stats</b></span>'
 return keys.map(k=>{
  const ra=a.find(r=>r.k===k),rb=b.find(r=>r.k===k)
  const label=(ra||rb).label,suffix=(ra||rb).suffix||''
  const va=ra?ra.v:0,vb=rb?rb.v:0
  const valTxt=ra?ra.txt:'0'+suffix
  let deltaTxt='',cls='same'
  if(curReal&&curReal!==id){
   const d=Math.round((va-vb)*100)/100
   if(d!==0){
    const good=d>0
    cls=good?'better':'worse'
    deltaTxt='<i>'+signed(d,suffix)+'</i>'
   }
  }else if(ra&&va>0){cls='better'}
  return '<span class="statchip '+cls+'"><em>'+label+'</em><b>'+valTxt+'</b>'+deltaTxt+'</span>'
 }).join('')
}
function ensureAltWeapon(){
 const ownedWep=slots.hand[1].filter(id=>owned(s,id))
 if(!s.gear.hand2||s.gear.hand2===s.gear.hand||!owned(s,s.gear.hand2)){
  const alt=ownedWep.filter(id=>id!==s.gear.hand).sort((a,b)=>primaryScore(b)-primaryScore(a))[0]||null
  s.gear.hand2=alt
 }
 if(!s.gear.handSet)s.gear.handSet=1
 return s.gear.hand2
}
function swapWeaponSet(targetSet){
 const alt=ensureAltWeapon()
 const curSet=s.gear.handSet||1
 if(targetSet===curSet)return
 if(!alt){toast('Find a second weapon to use Swap I / II.',2);return}
 const prev=s.gear.hand
 s.gear.hand=alt
 s.gear.hand2=prev
 s.gear.handSet=targetSet
 save();sound(560,.18,.04,820)
 toast('Weapon set '+(targetSet===1?'I':'II')+' · '+equipment[s.gear.hand][0],2)
 bagSel={kind:'worn',slot:'hand'}
 journal()
}
function equipFromBag(id,slot){
 slot=slot||bestSlot(id)
 if(!slot||!slotsForItem(id).includes(slot)){toast('That doesn’t fit there.');return false}
 const prevHand=slot==='hand'?s.gear.hand:null
 if(!wear(s,slot,id))return false
 if(slot==='hand'&&prevHand&&prevHand!==id)s.gear.hand2=prevHand
 p.hp=Math.min(p.hp,maxHP());save();sound(520,.2,.04,760)
 bagSel={kind:'worn',slot}
 toast(equipment[id][0]+' equipped · '+slots[slot][0],2)
 return true
}
function unequipSlot(slot){
 const cur=s.gear[slot]
 if(!cur||cur==='none'||['plain','shoes','stick'].includes(cur))return false
 wear(s,slot,null);p.hp=Math.min(p.hp,maxHP());save();sound(380,.18,.04,260)
 bagSel={kind:'bag',id:cur}
 toast(equipment[cur][0]+' returned to bag',2)
 return true
}
function compareStripHTML(sel,spare,itemMap){
 if(!sel)return '<div class="dcmp-empty">Tap any item in your Bag or on your Hero cutout to compare stats &amp; equip.</div>'
 if(sel.kind==='item'){
  const it=itemMap.get(sel.key)
  if(!it)return '<div class="dcmp-empty">Select an item to inspect.</div>'
  const rar=itemRarity(it.key)
  return '<div class="dcmp-head"><div class="dcmp-ico rar-'+rar+'">'+icon(it.key)+'</div><div class="dcmp-meta"><div class="dcmp-top"><b class="rar-txt-'+rar+'">'+it.name+'</b><span class="dcmp-tag">'+it.desc+'</span></div><div class="dcmp-sub">'+it.detail+'</div></div></div>'
 }
 if(sel.kind==='offhand'){
  if(sel.tab===1){
   if(s.chapter1?.mel)return '<div class="dcmp-head"><div class="dcmp-ico rar-rare">'+icon('melBow')+'</div><div class="dcmp-meta"><div class="dcmp-top"><b class="rar-txt-rare">Mel’s Ranger’s Bow</b><span class="dcmp-tag">Call-in · Ranged</span></div><div class="dcmp-sub">Companion ranged skill · Call Mel to clear high shots &amp; snags.</div></div></div>'
   return '<div class="dcmp-head"><div class="dcmp-ico rar-common"><span class="eqempty">—</span></div><div class="dcmp-meta"><div class="dcmp-top"><b>Ranged / Companion Slot (I)</b><span class="dcmp-tag">Locked</span></div><div class="dcmp-sub">Meet Mel at Pour Farm to unlock her Ranger’s Bow call-in.</div></div></div>'
  }
  if(s.chapter1?.ringOfKeys)return '<div class="dcmp-head"><div class="dcmp-ico rar-epic">'+icon('watch')+'</div><div class="dcmp-meta"><div class="dcmp-top"><b class="rar-txt-epic">Charli’s Ring of Keys</b><span class="dcmp-tag">Magic / Relic (II)</span></div><div class="dcmp-sub">Unlocks sealed Chapter 1 hollows and ancient mechanisms.</div></div></div>'
  return '<div class="dcmp-head"><div class="dcmp-ico rar-common"><span class="eqempty">—</span></div><div class="dcmp-meta"><div class="dcmp-top"><b>Magic / Focus Slot (II)</b><span class="dcmp-tag">Empty</span></div><div class="dcmp-sub">Equip arcane relics or companion foci as you progress.</div></div></div>'
 }
 if(sel.kind==='worn'){
  const slot=sel.slot,cur=s.gear[slot],curReal=cur&&cur!=='none'?cur:null
  if(!curReal){
   return '<div class="dcmp-head"><div class="dcmp-ico rar-common"><span class="eqempty">—</span></div><div class="dcmp-meta"><div class="dcmp-top"><b>Empty '+slots[slot][0]+' Slot</b><span class="dcmp-tag">Paper-doll</span></div><div class="dcmp-sub">Tap or drag a '+slots[slot][0]+' item from the Bag to equip it.</div></div></div>'
  }
  const rar=itemRarity(curReal)
  return '<div class="dcmp-head"><div class="dcmp-ico rar-'+rar+'">'+gearArt(curReal)+'</div><div class="dcmp-meta"><div class="dcmp-top"><b class="rar-txt-'+rar+'">'+equipment[curReal][0]+'</b><span class="dcmp-tag">Equipped · '+slots[slot][0]+'</span><span class="dcmp-rar rar-txt-'+rar+'">'+rarityLabel[rar]+'</span></div><div class="dcmp-chips">'+statChipsHTML(curReal,curReal)+'</div></div></div>'
 }
 const id=sel.id,slot=bestSlot(id)
 if(!id||!slot||!equipment[id])return '<div class="dcmp-empty">Tap any item to compare.</div>'
 const cur=s.gear[slot],curReal=cur&&cur!=='none'?cur:null
 const curName=curReal?equipment[curReal][0]:(starters[slot]&&slot!=='pin'?equipment[starters[slot]][0]:'Empty')
 const rar=itemRarity(id)
 const vsNote=curReal===id?'Currently worn':'VS WORN: '+curName
 return '<div class="dcmp-head"><div class="dcmp-ico rar-'+rar+'">'+gearArt(id)+'</div><div class="dcmp-meta"><div class="dcmp-top"><b class="rar-txt-'+rar+'">'+equipment[id][0]+'</b><span class="dcmp-tag">'+slots[slot][0]+'</span><span class="dcmp-vs">'+vsNote+'</span></div><div class="dcmp-chips">'+statChipsHTML(id,curReal)+'</div></div></div>'
}


function melUnlocked(saveData=s){
 return !!(saveData&&inChapter(saveData)&&saveData.chapter1?.mel)
}
function activeHeroKey(){
 if(!s)return 'male'
 return (s.activeHero==='mel'&&melUnlocked(s))?'mel_playable':(s.mainHero||(s.hero==='mel_playable'?'male':(s.hero||'male')))
}
function activeHeroName(){
 if(!s)return 'Ash'
 return (s.activeHero==='mel'&&melUnlocked(s))?'Mel':(s.mainName||s.name||'Ash')
}
function syncPartyUI(){
 if(!s)return
 const unlocked=melUnlocked(s)
 if(!unlocked&&s.activeHero==='mel'){
  s.activeHero='ash'
  s.hero=activeHeroKey()
 }
 const isMel=unlocked&&s.activeHero==='mel'
 const who=$('who')
 if(who){
  who.innerHTML=(isMel?'<img class="hud-portrait" src="art/facemel.webp" alt="Mel">':'')+activeHeroName()
 }
 const btn=$('partySwitch')
 if(btn){
  btn.hidden=!unlocked
  btn.disabled=!unlocked
  btn.textContent=isMel?'Play Ash':'Play Mel'
  btn.classList.toggle('is-mel',isMel)
  btn.setAttribute('aria-label',isMel?'Switch active hero to Ash':'Switch active hero to Mel')
 }
}
let partySwitching=false
async function switchPartyHero(target){
 if(!s||!playing||partySwitching)return
 const next=target||(s.activeHero==='mel'?'ash':'mel')
 if(next==='mel'&&!melUnlocked(s)){
  toast('Win Mel’s help at Pour Farm first!',2.5)
  return
 }
 partySwitching=true
 try{
  if(!s.mainHero||s.mainHero==='mel_playable')s.mainHero=(s.hero&&s.hero!=='mel_playable')?s.hero:'male'
  if(!s.mainName)s.mainName=s.name||'Ash'
  s.activeHero=next
  s.hero=activeHeroKey()
  syncPartyUI()
  if(world?.setHero)await world.setHero(s.hero)
  save()
  sound(next==='mel'?580:460,.14,.035,next==='mel'?740:600)
  toast(next==='mel'?'Playing as Mel':'Playing as '+activeHeroName(),2.2)
  if($('card')?.classList.contains('diablo-bag'))showGear()
 }catch(err){
  console.warn('[partySwitch]',err)
 }finally{
  partySwitching=false
 }
}
window.__7kSwitchHero=switchPartyHero
function updateAttackTell(list){
 const el=$('attackTell')
 if(!el)return
 if(!playing||!$('veil')?.hidden||!list||!list.length){el.hidden=true;return}
 let active=null,bestD=12.5
 for(const e of list){
  if(!e||e.hp<=0||!e.attackTell)continue
  if(!(e.wind>0||(e.swing>0.28&&!e.hit)))continue
  const d=dist(e,p)
  if(d<bestD){bestD=d;active=e}
 }
 if(!active){el.hidden=true;return}
 el.querySelector('.tell-who').textContent=active.enemyTitle||'Foe'
 el.querySelector('.tell-name').textContent=active.attackTell
 const isHeavy=/Cleave|Swing|Slam/i.test(active.attackTell)
 el.classList.toggle('heavy',isHeavy)
 el.hidden=false
}

// ---- Mobile 33: Live Rotating 3D Hero Preview inside Diablo Paper-Doll (0 extra WebGL contexts!) ----
let dollPreviewActive = false, dollRaf = 0, dollYaw = 0.28, dollDragging = false, dollDragX = 0
let dollCache = null // { heroKey, scene, camera, rt, pixels, hero, gear3d, weapon3d, plinth, w, h }

function stopDollPreview() {
 dollPreviewActive = false
 if (dollRaf) { cancelAnimationFrame(dollRaf); dollRaf = 0 }
}

async function ensureDollCache(heroKey) {
 if (dollCache && dollCache.heroKey === heroKey) return dollCache
 if (dollCache) {
  dollCache.rt?.dispose()
  dollCache.scene?.clear()
  dollCache = null
 }
 const w = 256, h = 300
 const src = await asset(heroKey)
 const sc = new T.Scene()
 sc.add(new T.HemisphereLight(0xfff4e0, 0x56483b, 1.85))
 const keyLight = new T.DirectionalLight(0xfff0d4, 3.4)
 keyLight.position.set(2.0, 3.0, 3.6)
 sc.add(keyLight)
 const rimLight = new T.DirectionalLight(0x9ac8f4, 1.9)
 rimLight.position.set(-2.6, 2.6, -2.2)
 sc.add(rimLight)
 const fillLight = new T.DirectionalLight(0xffe0b8, 1.65)
 fillLight.position.set(-1.8, 1.6, 3.2)
 sc.add(fillLight)

 // Forged stone & bronze turntable plinth under hero's boots
 const plinth = new T.Group()
 const baseDisk = new T.Mesh(
  new T.CylinderGeometry(0.64, 0.72, 0.08, 24),
  new T.MeshStandardMaterial({ color: 0x26221e, roughness: 0.78, metalness: 0.25 })
 )
 baseDisk.position.y = -0.04
 const trimRing = new T.Mesh(
  new T.TorusGeometry(0.66, 0.018, 8, 28),
  new T.MeshStandardMaterial({ color: 0xc99c4a, roughness: 0.38, metalness: 0.65 })
 )
 trimRing.rotation.x = Math.PI / 2
 trimRing.position.y = -0.004
 plinth.add(baseDisk, trimRing)
 sc.add(plinth)

 const hero = actor(src, 1.76)
 sc.add(hero.g)
 const gear3d = createHeroGear(hero)
 const weapon3d = createHeroWeapon(sc)

 const cam = new T.PerspectiveCamera(35, w / h, 0.1, 20)
 cam.position.set(0, 0.98, 2.95)
 cam.lookAt(0, 0.88, 0)

 const rt = new T.WebGLRenderTarget(w, h, {
  minFilter: T.LinearFilter,
  magFilter: T.LinearFilter,
  format: T.RGBAFormat,
  type: T.UnsignedByteType,
  depthBuffer: true
 })
 const pixels = new Uint8Array(w * h * 4)
 dollCache = { heroKey, scene: sc, camera: cam, rt, pixels, hero, gear3d, weapon3d, plinth, w, h }
 return dollCache
}

function startDollPreview(stageEl, canvasEl) {
 stopDollPreview()
 if (!canvasEl || !world?.renderer?.isWebGLRenderer) return
 dollPreviewActive = true
 const ctx2d = canvasEl.getContext('2d')
 if (!ctx2d) return

 // Touch/mouse horizontal 360° drag rotation
 stageEl.onpointerdown = e => {
  if (e.button !== undefined && e.button > 0) return
  dollDragging = true
  dollDragX = e.clientX
  stageEl.classList.add('dragging')
  try { stageEl.setPointerCapture(e.pointerId) } catch {}
 }
 stageEl.onpointermove = e => {
  if (!dollDragging) return
  const dx = e.clientX - dollDragX
  dollDragX = e.clientX
  dollYaw += dx * 0.014
 }
 const endDrag = () => { dollDragging = false; stageEl.classList.remove('dragging') }
 stageEl.onpointerup = endDrag
 stageEl.onpointercancel = endDrag

 const heroKey = activeHeroKey()
 let lastT = performance.now()
 let imgData = null
 const savedClearCol = new T.Color()

 ensureDollCache(heroKey).then(cache => {
  if (!dollPreviewActive || !canvasEl.isConnected) return
  if (canvasEl.width !== cache.w || canvasEl.height !== cache.h) {
   canvasEl.width = cache.w; canvasEl.height = cache.h
  }
  imgData = ctx2d.createImageData(cache.w, cache.h)
  const fakeP = { x: 0, z: 0, dir: dollYaw, weaponTime: 1, swing: 0, guard: 0, perform: null }

  function tick(now) {
   if (!dollPreviewActive || !canvasEl.isConnected || !world?.renderer?.isWebGLRenderer) {
    dollRaf = 0
    return
   }
   const dt = Math.min(0.05, Math.max(0.001, (now - lastT) * 0.001))
   lastT = now
   if (!dollDragging) dollYaw += dt * 0.36

   cache.hero.g.rotation.y = dollYaw
   cache.plinth.rotation.y = dollYaw
   fakeP.dir = dollYaw
   cache.hero.play('idle', dt, null, true)
   cache.gear3d.update(s.gear, { hasBow: Boolean(s.chapter1?.mel) })
   cache.weapon3d.update(cache.hero, fakeP, dt, s.gear?.hand || 'stick', 0, true, s.gear?.offhand || null)

   const r = world.renderer
   const prevTarget = r.getRenderTarget()
   r.getClearColor(savedClearCol)
   const prevAlpha = r.getClearAlpha()
   const prevAutoClear = r.autoClear
   r.autoClear = true
   r.setRenderTarget(cache.rt)
   r.setClearColor(0x000000, 0)
   r.clear(true, true, false)
   r.render(cache.scene, cache.camera)
   r.readRenderTargetPixels(cache.rt, 0, 0, cache.w, cache.h, cache.pixels)
   r.setRenderTarget(prevTarget)
   r.setClearColor(savedClearCol, prevAlpha)
   r.autoClear = prevAutoClear

   // Flip WebGL bottom-up rows into 2D canvas top-down ImageData
   const rowBytes = cache.w * 4
   const src = cache.pixels, dst = imgData.data
   for (let y = 0; y < cache.h; y++) {
    const srcOff = (cache.h - 1 - y) * rowBytes
    const dstOff = y * rowBytes
    dst.set(src.subarray(srcOff, srcOff + rowBytes), dstOff)
   }
   ctx2d.putImageData(imgData, 0, 0)
   dollRaf = requestAnimationFrame(tick)
  }
  dollRaf = requestAnimationFrame(tick)
 }).catch(err => console.warn('[dollPreview]', err))
}

function silhouetteSVG(hero){
 const female=hero==='female'||hero==='mel_playable'
 return female
  ?'<svg class="doll-sil" viewBox="0 0 120 220" aria-hidden="true"><path d="M60 16c9 0 15 7 15 16s-6 15-15 15-15-6-15-15 6-16 15-16Zm-16 36h32l12 18-7 34-8-2-3 24 10 28-6 54H65l-5-40-5 40H46l-6-54 10-28-3-24-8 2-7-34Z"/></svg>'
  :'<svg class="doll-sil" viewBox="0 0 120 220" aria-hidden="true"><path d="M60 14c10 0 16 7 16 17s-6 16-16 16-16-7-16-16 6-17 16-17Zm-22 38h44l14 20-8 40-10-2-2 22 6 76H68l-8-46-8 46H38l6-76-2-22-10 2-8-40Z"/></svg>'
}
function journal(showGear=false){
 showGear=showGear===true
 ensureAltWeapon()
 const n=s.step,items=[]
 const detailMap={
  apples:'Restores 40 HP when eaten.',
  bandages:'Restores 65 HP when used.',
  pie:'Leslie’s warm pie · Restores full HP.',
  log:'Track defeated foes and active quests.',
  coins:'Copper coins from caches and defeated enemies.',
  well_water_bucket:'Carry this to the barn to put out the fire.',
  tree_stump_logs:'Use these to mend the pasture fence.',
  rail:'Use this to pry open the tool shed.',
  shovel:'Dig in the ash grove beyond the well.',
  storage_chest:'The keepers’ letter points to Mel at Pour Farm.',
  melBow:'Mel carries her own bow. Call on her when a high shot or snag needs a steady hand.'
 }
 for(const [key,[name,,power]] of Object.entries(supplies)){
  if(s[key])items.push({key,name,desc:'×'+Number(s[key]),detail:detailMap[key]||'',act:()=>healing(key),supply:true})
 }
 if(n>=4)items.push({key:'log',name:'Threat Log',desc:(s.cleared.length+(n>=16?3:0))+' foes',detail:detailMap.log,act:tasks})
 if(n===7||n===13)items.push({key:'well_water_bucket',name:'Water',desc:'Quest',detail:detailMap.well_water_bucket})
 if(n===11)items.push({key:'tree_stump_logs',name:'Rails',desc:'Repair',detail:detailMap.tree_stump_logs})
 const totalCoins=s.cacheCoins+s.cleared.length*2+(n>=17?4:0)
 if(n>=17||s.cleared.length||s.broken.length)items.push({key:'coins',name:'Copper',desc:'×'+totalCoins,detail:detailMap.coins,relic:true})
 if(n===18&&!s.pried)items.push({key:'rail',name:'Split rail',desc:'Tool',detail:detailMap.rail})
 if(n>=19)items.push({key:'shovel',name:'Shovel',desc:'Tool',detail:detailMap.shovel})
 if(inChapter(s)&&s.chapter1.mel)items.push({key:'melBow',name:'Mel’s Bow',desc:'Call-in',detail:detailMap.melBow,relic:true})
 if(inChapter(s)&&s.chapter1.rescued)items.push({key:'log',name:'Caravan guard',desc:'Ally',detail:'Rescued guard from Hogback Road.',act:tasks})
 if(n===20||inChapter(s))items.push({key:'storage_chest',name:'Leach box',desc:'Key',detail:detailMap.storage_chest,relic:true})
 const itemMap=new Map(items.map(it=>[it.key,it]))

 const spare=spareGear()
 const spareList=[...spare.entries()].sort(([a],[b])=>{
  const ua=upgradeMark(a)?1:0,ub=upgradeMark(b)?1:0
  if(ua!==ub)return ub-ua
  return primaryScore(b)-primaryScore(a)
 })

 card('','','',[])
 outside=closeCard
 const box=$('card')
 box.classList.add('bag','gearpack','diablo-bag')
 box.replaceChildren()

 // Top Ornate RPG Header Bar
 const hand=s.gear.hand&&WEAPON_STATS[s.gear.hand]?s.gear.hand:'stick'
 const atk=Math.round(WEAPON_STATS[hand].dmg*100*(1+(p.meleeBonus||0)))
 const dr=(s.gear.chest==='jerkin'?25:s.gear.chest==='apron'?15:0)
 const hdr=document.createElement('header');hdr.className='dbag-hdr'
 const canMel=melUnlocked(s)
 const isMelNow=canMel&&s.activeHero==='mel'
 const activePortrait=isMelNow?'<img class="dbag-portrait" src="art/facemel.webp" alt="Mel">':'<span class="dbag-crest" aria-hidden="true">⚔</span>'
 const switchIcon=isMelNow?'':'<img src="art/facemel.webp" alt="">'
 const badges=[]
 if(canMel)badges.push('<button type="button" class="dbadge dbadge-btn'+(isMelNow?' is-mel':'')+'" id="bpPartySwitch" title="Switch active hero">'+switchIcon+(isMelNow?'Switch to Ash':'Switch to Mel')+'</button>')
 if(s.chapter1?.charliJoined)badges.push('<span class="dbadge"><img src="art/facecharli.webp" alt="">Charli</span>')
 hdr.innerHTML=
  '<div class="dbag-title">'+activePortrait+'<strong>'+activeHeroName()+'</strong><span class="dstat"><em>ATK</em><b>'+atk+'%</b></span><span class="dstat"><em>ARM</em><b>'+dr+'%</b></span><span class="dstat"><em>HP</em><b>'+maxHP()+'</b></span>'+badges.join('')+'</div>'+
  '<div class="dbag-right"><span class="dcoin" title="Copper">'+icon('coins')+'<b>'+totalCoins+'</b></span><button type="button" class="dclose" aria-label="Close bag">✕</button></div>'
 hdr.querySelector('.dclose').onclick=closeCard
 const bpSw=hdr.querySelector('#bpPartySwitch');if(bpSw)bpSw.onclick=()=>switchPartyHero()
 box.append(hdr)

 // Main Two-Column Diablo Deck: Left = Tabbed Bag Grid, Right = Paper-Doll Cutout
 const deck=document.createElement('div');deck.className='dbag-deck'

 // ---- LEFT PANEL: TABBED BAG GRID ----
 const bag=document.createElement('section');bag.className='bagpanel dbag-left';bag.dataset.panel='bag'
 const tabBar=document.createElement('div');tabBar.className='dbag-tabs'
 tabBar.innerHTML='<h3>BAG</h3><div class="dtabs"></div>'
 const tabWrap=tabBar.querySelector('.dtabs')
 for(const [num,rom,tip] of [[1,'I','Weapons & Gear'],[2,'II','Supplies & Quest'],[3,'III','Relics & All']]){
  const tb=document.createElement('button');tb.type='button';tb.className='dtab'+(bagTab===num?' active':'')
  tb.textContent=rom;tb.title=tip;tb.dataset.tab=String(num)
  tb.onclick=()=>{bagTab=num;journal(showGear)}
  tabWrap.append(tb)
 }
 bag.append(tabBar)

 const grid=document.createElement('div');grid.className='dgrid'
 const cells=[]
 if(bagTab===1){
  for(const [id] of spareList)cells.push({kind:'bag',id})
 }else if(bagTab===2){
  for(const it of items)cells.push({kind:'item',it})
 }else{
  for(const [id] of spareList)if(isRing(id)||id==='locket'||id==='watch')cells.push({kind:'bag',id})
  for(const it of items)if(it.relic||it.supply)cells.push({kind:'item',it})
  for(const [id] of spareList)if(!isRing(id)&&id!=='locket'&&id!=='watch')cells.push({kind:'bag',id})
 }
 const CELL_COUNT=20
 for(let i=0;i<Math.max(CELL_COUNT,cells.length);i++){
  const entry=cells[i]
  if(!entry){
   const empty=document.createElement('div');empty.className='dcell empty';grid.append(empty);continue
  }
  const b=document.createElement('button');b.type='button'
  if(entry.kind==='bag'){
   const id=entry.id,rar=itemRarity(id)
   b.className='dcell baggear rar-'+rar;b.dataset.gear=id
   const st=shortStat(id)
   b.innerHTML=upgradeMark(id)+gearArt(id)+(st?'<i class="dcell-qty">'+st+'</i>':'')
   b.title=equipment[id][0]+' · '+slots[bestSlot(id)][0]
   b.setAttribute('aria-label',equipment[id][0]+' · '+slots[bestSlot(id)][0])
   if(bagSel?.kind==='bag'&&bagSel.id===id)b.classList.add('sel')
   b.onclick=()=>{if(b.dataset.dragged){delete b.dataset.dragged;return}bagSel={kind:'bag',id};journal(showGear)}
   b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!gearDrag)showCompare({kind:'bag',id})}
   enableDrag(b,{kind:'bag',id})
  }else{
   const it=entry.it,rar=itemRarity(it.key)
   b.className='dcell bagitem rar-'+rar;b.dataset.item=it.key
   b.innerHTML=icon(it.key)+'<i class="dcell-qty">'+it.desc+'</i>'
   b.title=it.name+' · '+it.desc
   b.setAttribute('aria-label',it.name+' · '+it.desc)
   if(bagSel?.kind==='item'&&bagSel.key===it.key)b.classList.add('sel')
   b.onclick=()=>{bagSel={kind:'item',key:it.key};journal(showGear)}
   b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!gearDrag)showCompare({kind:'item',key:it.key})}
  }
  grid.append(b)
 }
 bag.append(grid)

 // ---- RIGHT PANEL: DIABLO PAPER-DOLL WITH LIVE 3D HERO ----
 const eq=document.createElement('section');eq.className='eqpanel dbag-right-doll';eq.dataset.panel='equipped'
 const doll=document.createElement('div');doll.className='doll-grid'

 function makeSlotBtn(slot,areaClass,tall=false){
  const id=s.gear[slot],real=id&&id!=='none'?id:null
  const rar=real?itemRarity(real):'common'
  const b=document.createElement('button');b.type='button'
  b.className='eqslot dslot '+areaClass+(tall?' tall':'')+' rar-'+(real?rar:'empty')
  b.dataset.slot=slot
  b.innerHTML='<small>'+slots[slot][0]+'</small>'+(real?gearArt(real):'<span class="eqempty">—</span>')+(real?'<span class="dslot-name">'+equipment[real][0]+'</span>':'')
  if(bagSel?.kind==='worn'&&bagSel.slot===slot)b.classList.add('sel')
  b.onclick=()=>{if(b.dataset.dragged){delete b.dataset.dragged;return}bagSel={kind:'worn',slot};journal(showGear)}
  b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!gearDrag)showCompare({kind:'worn',slot})}
  if(real&&!['plain','shoes','stick'].includes(real))enableDrag(b,{kind:'worn',slot,id:real})
  return b
 }

 // Left & Right side columns + Center Live 3D Hero Turntable Stage
 doll.append(makeSlotBtn('head','da-head'))
 doll.append(makeSlotBtn('chest','da-chest'))
 doll.append(makeSlotBtn('neck','da-neck'))
 doll.append(makeSlotBtn('pin','da-pin'))

 // Center 3x3 Live Rotating 3D Hero Stage (updates live on equip/unequip/swap, drag 360°)
 const stageEl=document.createElement('div');stageEl.className='doll-stage da-hero'
 stageEl.setAttribute('aria-label','Live 3D Hero Preview — drag horizontally to rotate')
 const heroCanvas=document.createElement('canvas');heroCanvas.className='doll-3d-canvas';heroCanvas.width=256;heroCanvas.height=300
 const dragHint=document.createElement('span');dragHint.className='doll-drag-hint';dragHint.textContent='↻ Drag 360°'
 stageEl.append(heroCanvas,dragHint)
 doll.append(stageEl)

 // Left weapon box with I | II swap toggle
 const wepWrap=document.createElement('div');wepWrap.className='dwep-wrap da-hand'
 const wepBar=document.createElement('div');wepBar.className='dwep-swap'
 for(const [num,rom] of [[1,'I'],[2,'II']]){
  const sw=document.createElement('button');sw.type='button';sw.className='dswap'+((s.gear.handSet||1)===num?' active':'')
  sw.textContent=rom;sw.dataset.wset=String(num)
  sw.onclick=e=>{e.stopPropagation();swapWeaponSet(num)}
  wepBar.append(sw)
 }
 wepWrap.append(wepBar,makeSlotBtn('hand','dwep-slot',true))
 doll.append(wepWrap)

 // Right Off-Hand box with I | II toggle (I = Equippable Shield / Bow, II = Companion / Relic)
 const offWrap=document.createElement('div');offWrap.className='dwep-wrap da-off'
 const offBar=document.createElement('div');offBar.className='dwep-swap'
 for(const [num,rom] of [[1,'I'],[2,'II']]){
  const sw=document.createElement('button');sw.type='button';sw.className='dswap'+(offhandTab===num?' active':'')
  sw.textContent=rom;sw.dataset.oset=String(num)
  sw.onclick=e=>{e.stopPropagation();offhandTab=num;bagSel=num===1?{kind:'worn',slot:'offhand'}:{kind:'offhand',tab:2};journal(showGear)}
  offBar.append(sw)
 }
 if(offhandTab===1){
  offWrap.append(offBar,makeSlotBtn('offhand','dwep-slot',true))
 }else{
  const offBtn=document.createElement('button');offBtn.type='button'
  const hasMel=Boolean(s.chapter1?.mel),hasKeys=Boolean(s.chapter1?.ringOfKeys)
  const offRar=hasKeys?'epic':(hasMel?'rare':'empty')
  offBtn.className='dslot dwep-slot tall rar-'+offRar+(bagSel?.kind==='offhand'?' sel':'')
  offBtn.innerHTML=hasKeys
   ?'<small>Relic</small>'+icon('watch')+'<span class="dslot-name">Key Ring</span>'
   :'<small>Ally</small>'+(hasMel?icon('melBow')+'<span class="dslot-name">Mel’s Bow</span>':'<span class="eqempty">—</span><span class="dslot-name">Focus</span>')
  offBtn.onclick=()=>{bagSel={kind:'offhand',tab:hasKeys?2:1};journal(showGear)}
  offWrap.append(offBar,offBtn)
 }
 doll.append(offWrap)

 // Lower row: Hands, Ring 1, Legs, Ring 2, Feet
 doll.append(makeSlotBtn('hands','da-hands'))
 doll.append(makeSlotBtn('ring1','da-ring1'))
 doll.append(makeSlotBtn('legs','da-legs'))
 doll.append(makeSlotBtn('ring2','da-ring2'))
 doll.append(makeSlotBtn('feet','da-feet'))

 eq.append(doll)
 deck.append(bag,eq)
 box.append(deck)

 // ---- BOTTOM COMPARE & ACTION STRIP ----
 const cmp=document.createElement('section');cmp.className='cmppanel dcmp-bar';cmp.id='cmppanel'
 const cmpBody=document.createElement('div');cmpBody.className='cmpbody';cmp.append(cmpBody)
 const acts=document.createElement('div');acts.className='gearacts';cmp.append(acts)
 box.append(cmp)

 for(const panel of [eq,bag])panel.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!gearDrag)renderCompare()})

 // Ensure Compare bar always shows something useful on open
 const wornEmpty=bagSel?.kind==='worn'&&(!s.gear[bagSel.slot]||s.gear[bagSel.slot]==='none')
 if(!bagSel||wornEmpty||(bagSel.kind==='bag'&&!spare.has(bagSel.id))||(bagSel.kind==='item'&&!itemMap.has(bagSel.key))){
  const first=spareList[0]?.[0]
  bagSel=first?{kind:'bag',id:first}:(s.gear.hand&&s.gear.hand!=='none'?{kind:'worn',slot:'hand'}:(items[0]?{kind:'item',key:items[0].key}:null))
  if(bagSel?.kind==='bag')grid.querySelector('.baggear[data-gear="'+first+'"]')?.classList.add('sel')
 }

 renderCompare();renderActs();startDollPreview(stageEl,heroCanvas)
 function showCompare(sel){const c=$('cmppanel');if(!c)return;(c.querySelector('.cmpbody')||c).innerHTML=compareStripHTML(sel,spare,itemMap)}
 function renderCompare(){showCompare(bagSel)}
 function renderActs(){
  acts.replaceChildren()
  const mk=(label,fn,gold)=>{const b=document.createElement('button');b.type='button';b.textContent=label;if(gold)b.className='gold';b.onclick=()=>fn();acts.append(b)}
  if(bagSel?.kind==='bag'&&spare.has(bagSel.id)){
   const id=bagSel.id
   if(isRing(id)){for(const k of slotsForItem(id))mk('Equip '+slots[k][0],()=>{equipFromBag(id,k);journal(showGear)},true)}
   else mk('Equip',()=>{equipFromBag(id);journal(showGear)},true)
  }else if(bagSel?.kind==='worn'){
   const cur=s.gear[bagSel.slot]
   if(cur&&cur!=='none'&&!['plain','shoes','stick'].includes(cur))mk('Unequip',()=>{unequipSlot(bagSel.slot);journal(showGear)})
  }else if(bagSel?.kind==='item'){
   const it=itemMap.get(bagSel.key)
   if(it?.act)mk(it.supply?'Use':'Open',()=>it.act(),true)
  }
 }
}
let gearDrag=null,gearGhost=null
function enableDrag(el,info){
 el.style.touchAction='none'
 el.draggable=false;el.querySelectorAll('img').forEach(i=>{i.draggable=false})
 el.addEventListener('dragstart',e=>e.preventDefault())
 el.addEventListener('pointerdown',e=>{
  if(e.button!==undefined&&e.button>0)return
  gearDrag={info,el,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
  try{el.setPointerCapture(e.pointerId)}catch{}
 })
 el.addEventListener('pointermove',e=>{
  const d=gearDrag;if(!d||d.id!==e.pointerId)return
  if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return
  if(!d.moved){
   d.moved=true
   gearGhost=document.createElement('div');gearGhost.className='gearghost'
   gearGhost.innerHTML=gearArt(info.id)+'<span>'+equipment[info.id][0]+'</span>'
   document.body.append(gearGhost)
   el.classList.add('dragging')
   highlightTargets(info)
   const c=$('cmppanel')
   if(c)(c.querySelector('.cmpbody')||c).innerHTML=compareStripHTML(info.kind==='bag'?{kind:'bag',id:info.id}:{kind:'worn',slot:info.slot},spareGear(),new Map())
  }
  gearGhost.style.transform='translate('+(e.clientX+14)+'px,'+(e.clientY-50)+'px)'
  document.querySelectorAll('.dropover').forEach(x=>x.classList.remove('dropover'))
  const under=document.elementFromPoint(e.clientX,e.clientY)
  const tgt=under&&under.closest(info.kind==='bag'?'.eqslot.droptarget,.eqpanel':'.bagpanel')
  if(tgt)tgt.classList.add('dropover')
 })
 const finish=(e,cancel)=>{
  const d=gearDrag;if(!d||d.id!==e.pointerId)return
  gearDrag=null
  if(!d.moved)return
  el.dataset.dragged='1';setTimeout(()=>delete el.dataset.dragged,50)
  gearGhost?.remove();gearGhost=null;el.classList.remove('dragging')
  const under=cancel?null:document.elementFromPoint(e.clientX,e.clientY)
  document.querySelectorAll('.droptarget,.dropover').forEach(x=>{x.classList.remove('droptarget');x.classList.remove('dropover');const tag=x.querySelector('.droptag');if(tag)tag.remove()})
  if(!under){journal();return}
  if(info.kind==='bag'){
   const slotEl=under.closest('.eqslot')
   const panel=under.closest('.eqpanel')
   if(slotEl&&slotsForItem(info.id).includes(slotEl.dataset.slot))equipFromBag(info.id,slotEl.dataset.slot)
   else if(panel)equipFromBag(info.id)
   else toast('Drop on the '+slotsForItem(info.id).map(k=>slots[k][0]).join(' / ')+' slot to equip.',2)
  }else{
   if(under.closest('.bagpanel'))unequipSlot(info.slot)
  }
  journal()
 }
 el.addEventListener('pointerup',e=>finish(e,false))
 el.addEventListener('pointercancel',e=>finish(e,true))
}
function highlightTargets(info){
 if(info.kind==='bag'){
  for(const k of slotsForItem(info.id)){
   const el=document.querySelector('.eqslot[data-slot="'+k+'"]')
   if(!el)continue
   el.classList.add('droptarget')
   const t=document.createElement('em');t.className='droptag';t.textContent='Drop';el.append(t)
  }
 }else document.querySelector('.bagpanel')?.classList.add('droptarget')
}
function enter(n,loading=false){
 if(!loading&&n===17)s.gear.hand='cudgel'
 closeCard();s.step=n;enemies=[];spar=[];trialHits=0;held=false;cooldown=.25;toast('')
 if(n===15){
  p.hp=maxHP()
  enemies=wave(foeHP())
 }
 if(n<4)spar=[{...spots[0],dummy:true,hp:10000}]
 if(n===16&&!s.drop)s.drop={x:-109,z:-165}
 save()
 if(n===22){
  const fresh=migrate(s)
  const showCh1Intro=()=>{
   if(fresh||!s.chapter1.started){
    s.chapter1.started=true;save()
    card('Chapter 1 · The Bridge That Fell','Morning at the Pour Farm. Mel’s coop still needs its last board. Help her finish it before following the caravan trail.','Prologue complete. Your equipment, coins and quests are retained.',[['Continue',closeCard]])
   }
  }
  syncPartyUI()
  $('hud').hidden=false;$('objective').textContent=task()
  if(fresh){
   Object.assign(p,state(),s.pos);rig.yaw=-Math.PI/2;p.dir=Math.PI/2;save()
   if(world&&world.key!=='farm'){
    crossing('farm').then(()=>{
     Object.assign(p,state(),s.pos);rig.yaw=-Math.PI/2;p.dir=Math.PI/2
     showCh1Intro()
    })
    return
   }
  }
  showCh1Intro()
  return
 }
 $('objective').textContent=goals[n]
 if(talks[n])card(...talks[n])
 if(n===6){shake=.6;sound(85,2,.21,25,'triangle')}
 else if(!loading)sound(440,.35,.04,880)
 if(!loading&&n===4)toast('Trail boots unlocked · Open Bag to equip')
 if(!loading&&n===6)toast('Troll-hide work apron unlocked · Open Bag to equip')
 if(n===19)toast('Family shovel acquired')
 if(n===16)toast('A scavenger dropped its cudgel.')
}
function challenge(n,misses=0){
 const help=s.level===0||misses>=2
 const done=()=>perform(verb(),()=>{
  if(n!==19)return enter(n+1)
  s.unearthed=true;save();sound(650,.34,.07,950);toast('Leach box uncovered · Tap Open')
 })
 if(n===19){
  const dig=(which)=>{
   if(which===1)return done()
   sound(120)
   card('Ed',which===0?'Roots, hard as iron. The scratches stop at the edge of the roots.':'Loose ash over solid stone. The shovel rings against it.',misses||help?'Try the fresh soil, right between the roots and the stone.':'Look for the last marks they made.',[['Try another spot',()=>challenge(n,misses+1)]])
  }
  card('The dig site','Three holes. The root bed is dry. The flat stone still wears its blanket of ash. The soil between them has fresh claw marks.',help?'Dig in the fresh soil.':'Where do you sink the shovel?', [['Roots',()=>dig(0)],['Fresh soil',()=>dig(1)],['Flat stone',()=>dig(2)]])
  return
 }
 const water=n===7
 const retry=()=>card('Ed',water?'Stone can take a spark. Our winter feed can’t.':'That’s a fine rail. Now what’s going to hold it up?',misses||help?(water?'Soak the hay before the sparks land.':'Pack the earth around the posts first.'):'Try again. We’ve got everything we need.',[['Try again',()=>challenge(n,misses+1)]])
 if(water)card('The bucket line','Sparks drift from the doorway toward the dry hay. Where should the first bucket go?',help?'Wet the hay to stop the sparks.':'Ed stands ready with the next bucket.',[['Wet the hay in their path',done],['Splash the stone wall',retry]])
 else card('The fence line','Both posts wobble in the soil. Which part do you fix first?',help?'Firm up the ground around the posts.':'The replacement rails lie beside you.',[['Hang the top rail',retry],['Pack earth around the posts',done]])
}
const labels=['Attack','Guard','Evade','Attack','Read','Talk','Fill','Douse','Pull hay','Rescue','Gather','Repair','Fill','Pour','Talk','Strike','Collect','Talk','Pry','Dig','Talk','Depart']
const stickZone=$('stickZone'),pad=$('pad'),knob=pad.firstElementChild,primary=$('use'),talkButton=$('talk'),dodgeBlock=$('dodgeblock')
const discoveries=[
 {x:-116,z:4,name:'Tide pools',note:'Salt water runs between the stones. From here a sheep trail follows the shore to the well.'},
 {x:68,z:76,name:'Cart tracks',note:'A spoke has scored a deep groove. Follow it northeast to the timber piles.'},
 {x:-32,z:-144,name:'Scorched pasture',note:'The deepest scratches head west, past the well. Someone was digging in the ashes.'}
]
const strikeButton=$('strike')
const locals=folk.filter(a=>a.name)
const touches=new Map()
function doorway(){return world.doors.find(d=>dist(p,d.doorWorld)<2.5)}
function inside(){return world.doors.find(d=>d.isHeroInside(p.x,p.z))}
const keysDown=new Set()
function keyVec(){
 let kx=(keysDown.has('KeyD')||keysDown.has('ArrowRight')?1:0)-(keysDown.has('KeyA')||keysDown.has('ArrowLeft')?1:0)
 let kz=(keysDown.has('KeyS')||keysDown.has('ArrowDown')?1:0)-(keysDown.has('KeyW')||keysDown.has('ArrowUp')?1:0)
 const l=Math.hypot(kx,kz)
 return l>1?{x:kx/l,z:kz/l}:{x:kx,z:kz}
}
function direction(){
 const kv=keyVec()
 const sx=Math.hypot(stick.x,stick.z)>.05?stick.x:kv.x
 const sz=Math.hypot(stick.x,stick.z)>.05?stick.z:kv.z
 const c=Math.cos(rig.yaw),b=Math.sin(rig.yaw)
 return {x:sx*c+sz*b,z:sz*c-sx*b}
}
function speaker(){return locals.filter(q=>dist(p,q)<3.5).sort((a,b)=>dist(p,a)-dist(p,b))[0]}
function resetPad(){
 pointer=null;stick={x:0,z:0};knob.style.transform=''
 pad.classList.remove('active','floating')
 pad.style.left='';pad.style.top=''
}
function release(){
 touches.clear();keysDown.clear()
 resetPad();held=false;attackId=null;if(typeof clearDodgeBlock==='function')clearDodgeBlock(false)
}
const paused=()=>loading||!playing||!$('veil').hidden
function drag(e){
 const x=e.clientX-origin.x,z=e.clientY-origin.y,d=Math.hypot(x,z)
 const dz=5
 const scale=d<=dz?0:Math.min(1,(d-dz)/(origin.r-dz))/d
 stick={x:x*scale,z:z*scale}
 knob.style.transform='translate3d('+stick.x*origin.r+'px,'+stick.z*origin.r+'px,0)'
}
function beginStick(e){
 if(paused()||p.perform||pointer!==null)return
 const b=pad.getBoundingClientRect()
 const half=b.width/2
 const cx=clamp(e.clientX,half+8,innerWidth*0.46)
 const cy=clamp(e.clientY,innerHeight*0.48,innerHeight-half-8)
 origin={x:cx,y:cy,r:b.width*.34}
 pad.style.left=(cx-half)+'px'
 pad.style.top=(cy-half)+'px'
 pad.classList.add('floating','active')
 e.preventDefault();pointer=e.pointerId
 try{e.currentTarget.setPointerCapture(pointer)}catch{}
 drag(e)
}
stickZone.onpointerdown=beginStick
canvas.onpointerdown=e=>{
 if(paused()||p.perform)return
 e.preventDefault();try{canvas.setPointerCapture(e.pointerId)}catch{};touches.set(e.pointerId,e)
}
canvas.onpointermove=e=>{
 const old=touches.get(e.pointerId)
 if(!old||paused())return
 const other=[...touches.values()].find(t=>t!==old)
 if(other){
  const gap=t=>Math.max(18,Math.hypot(t.clientX-other.clientX,t.clientY-other.clientY))
  rig.zoom*=gap(old)/gap(e)
 }else{
  rig.yaw-=(e.clientX-old.clientX)*.009
  rig.zoom+=(e.clientY-old.clientY)*.003
 }
 rig.zoom=clamp(rig.zoom,.56,1.7);touches.set(e.pointerId,e)
}
function endPointer(e){
 touches.delete(e.pointerId)
 if(e.pointerId===pointer){resetPad()}
 if(e.pointerId===attackId){held=false;attackId=null}
}
window.addEventListener('pointermove',e=>{if(pointer===e.pointerId&&!paused())drag(e)},true)
for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,endPointer,true)
window.addEventListener('resize',release)
$('hud').oncontextmenu=canvas.oncontextmenu=e=>e.preventDefault()
function attack(){
 if(inChapter(s)&&s.chapter1.active==='mel')return chapterAction()
 if(dist(p,spots[5])<12)return toast('Leslie’s porch · Safe ground')
 if(strike(p,foes())){
  const a=nearby(p),e=near(p,foes())
  if(a&&(!e||dist(p,e)>3.65||e.dummy&&dist(p,e)>2.65))p.dir=Math.atan2(a.x-p.x,a.z-p.z)
  sound(360,.16,.04,60,'triangle')
  if(!a&&s.step<4&&dist(p,goal())>2.65)toast('Walk closer to the red target.')
 }
}
function nearbySecret(){
 const key=world?.key||area(p)
 return SECRETS.find(sec=>sec.zone===key&&!(s.secrets||[]).includes(sec.id)&&dist(p,sec)<3.4)||null
}
function openSecret(sec){
 if(!sec)return false
 s.secrets??=[]
 if(s.secrets.includes(sec.id))return false
 if(sec.id==='seacove'){
  const alpha=wild.find(a=>a.id===13&&a.hp>0)
  if(alpha&&dist(alpha,sec)<16)return toast('A Timberfang Alpha guards the sea-cove! Defeat it first.',3.5),true
 }
 if(sec.id==='splitrock'){
  const alpha=roadFoes.find(a=>a.id===3&&a.hp>0)
  if(alpha&&dist(alpha,sec)<16)return toast('A Timberfang Alpha guards Split-Rock Hollow! Defeat it first.',3.5),true
 }
 if(sec.id==='tollhouse'){
  const brute=bhFoes.find(a=>a.id===3&&a.hp>0)
  if(brute&&dist(brute,sec)<16)return toast('A Goblin Raider Brute guards the Tollhouse vault! Defeat it first.',3.5),true
  if(!s.chapter1?.ringOfKeys)return card('Locked Tollhouse Vault','A heavy brass padlock seals the old tollhouse strongbox.','Requires Charli’s Ring of Keys (defeat Grokthar and return the timber ledgers to Charli’s Sawmill Gatehouse first).',[['Step back',closeCard]]),true
 }
 s.secrets.push(sec.id)
 if(sec.id==='watchman'){s.cacheCoins=(s.cacheCoins||0)+8;s.longsword=true}
 if(sec.id==='seacove'){s.gear.hand='tideBlade';if(!s.gear.neck)s.gear.neck='locket'}
 if(sec.id==='splitrock'){s.gear.chest='jerkin';s.cacheCoins=(s.cacheCoins||0)+10;s.apples=(s.apples||0)+2}
 if(sec.id==='tollhouse'){if(!s.gear.ring2)s.gear.ring2='tollRing';else s.gear.ring1='tollRing';s.cacheCoins=(s.cacheCoins||0)+18}
 p.hp=Math.min(maxHP(),p.hp+15)
 save()
 sound(587,.16,.06,880,'triangle');setTimeout(()=>sound(880,.28,.06,1175,'triangle'),110)
 card('Secret Found · '+sec.name,'You uncovered a hidden cache off the main road!','Earned: '+sec.reward+' · Secrets '+s.secrets.length+' / '+SECRETS.length,[['Take treasure',closeCard]])
 return true
}
function readyToUse(){
 const n=s.step
 if(inChapter(s))return dist(p,chapterGoal(s))<2.75
 if(farmVisit&&n===5&&!s.day&&doorway()?.i===0&&!inside())return false
 if(n===5&&s.day===3)return inside()?.i===0&&dist(p,goal())<2.6
 if(n===18&&s.pried)return inside()?.i===2&&dist(p,goal())<2.6
 return n!==0&&n!==3&&n!==15&&n<22&&goal()&&dist(p,goal())<=2.75
}
// Mobile 24: a ready story beat whose verb is talking (labels 'Talk', chapter 'Talk to Mel').
const isTalkVerb=v=>/^Talk\b/.test(v||'')
function storyTalkReady(){return readyToUse()&&isTalkVerb(verb())}
function chapterTalkBeat(){return inChapter(s)&&((s.chapter1.stage===4&&!inRoadZone(s)&&dist(p,chapterGoal(s))<2.95)||(s.chapter1.stage===16&&brokenHills(s)&&dist(p,chapterGoal(s))<3.8))}
function action(fromTalk=false){
 if(paused()||p.perform)return
 const sec=nearbySecret()
 if(sec&&!fromTalk)return openSecret(sec)
 const n=s.step,person=speaker()
 if(!fromTalk&&(storyTalkReady()||chapterTalkBeat())){
  const rd=hogback(s),door=rd?null:doorway(),o=rd?null:side(),room=rd?null:inside()
  if(rd&&dist(p,sideCache)<2.7&&!s.chapter1.secret)return chapterAction()
  if(door){
   if(door.i===2&&n<18)return toast('Nailed shut · Ask Ed after the night watch')
   if(door.isOpen&&Math.abs(p.z-door.doorWorld.z)<.85)return toast('Step clear of the threshold')
   toast(door.toggle()?'Walk through the doorway':'Door closed');sound(120,.22,.05,55);return
  }
  if(o&&!o.turnIn)return investigate(o)
  if(!rd&&evidenceNear())return inspect(evidenceNear())
  if(room?.i===1&&n>=4)return bells()
  if(room){
   if(!room.i)p.hp=maxHP()
   return card(['Pour Farm','East barn','Tool shed'][room.i],['Warm soup by the hearth restores your health. A place has been laid for one more.','The stall gate is chewed through. Beneath it, three sets of claw marks lead west.','Ed’s father scratched a map into the bench. The well lines up with the roots in the ash grove.'][room.i],task())
  }
  const tt=talkTarget()
  return toast('Use Talk to speak'+(tt&&tt.name&&tt.name!=='Story'?' with '+tt.name:'')+'.')
 }
 if(inChapter(s)&&chapterAction())return
 if(!readyToUse()){
  const door=doorway(),room=inside()
  if(door){
   if(door.i===2&&n<18)return toast('Nailed shut · Ask Ed after the night watch')
   if(door.isOpen&&Math.abs(p.z-door.doorWorld.z)<.85)return toast('Step clear of the threshold')
   toast(door.toggle()?'Walk through the doorway':'Door closed');sound(120,.22,.05,55);return
  }
  {const o=side();if(o&&!o.turnIn)return investigate(o)}
  if(evidenceNear())return inspect(evidenceNear())
  if(room?.i===1&&n>=4)return bells()
  if(room){
   if(!room.i)p.hp=maxHP()
   return card(['Pour Farm','East barn','Tool shed'][room.i],['Warm soup by the hearth restores your health. A place has been laid for one more.','The stall gate is chewed through. Beneath it, three sets of claw marks lead west.','Ed’s father scratched a map into the bench. The well lines up with the roots in the ash grove.'][room.i],task())
  }
  // Mobile 24: Use is only for world actions. Talking to people is the Talk button's job.
  if(false&&person){
   if(person.name==='Leslie')p.hp=maxHP()
   const clue=evidence.find((q,i)=>q.who===person.name&&s.clues.includes(i))
   if(clue&&!s.solved)return card(person.name,clue.line,person.name==='Leslie'?'Health restored · The silent bells':'The silent bells')
   if(person.name==='Leslie'){p.hp=maxHP();return card('Leslie',n<6?'Bread first. You can pay me back by keeping the hens out of my flour.':'Hold still. Your sleeve’s stuck to the burn. There, good as new.','Health restored')}
   if(person.name==='Mel'&&n>=6)return card('Mel',n>=20?'That coop roof won’t nail itself up.':'The hens went quiet just before it happened. Now they won’t go near the well.',task())
   if(person.name==='Ed'&&n>=15)return card('Ed',n>=18?'My father marked the ground past the well. Look for the ash.':'Watch their shovels. Give yourself room to move.',task())
   const words={Aaron:'The target’s the one with the red paint. Get close before you swing.',Mel:'The stone well is west of the house. Look for the road bending toward the shore.',Ed:'See the path by the fence? It runs east to the woodlot and north to the barn.'}
   card(person.name,person.name==='Aaron'&&n>=4?'The farm’s up the north road. Open Tasks for my notes on the three bells.':words[person.name],goals[n])
  }else{const ti=side();toast(n===0||n===3?'Move near the dummy and tap Attack.':ti&&ti.turnIn?'Use Talk to turn in '+quests[ti.key].title+' with '+quests[ti.key].person+'.':speaker()?'Nothing to use here · Use Talk to speak.':'Move closer to something to use it.')}
  return
 }
 if(n===1){p.guard=.65;sound(570);enter(2);return}
 if(n===2){if(roll(p,direction(),s.level))enter(3);return}
 if(n===19&&s.unearthed)return perform('Open',()=>enter(20))
 if([7,11,19].includes(n))return challenge(n)

 if(n===5){
  const day=s.day||0
  const lines=['You came for the harvest? Start with the sheaves east of the house. Tie them tight.','That’ll hold. Tomorrow take a bale out to the horses by the east barn.','Murphy ate right out of your hand? Took me a week. Come inside tomorrow for the harvest supper.','Three days of work and you still owe me a dance. Left, left, turn. Mind Dad’s knee.']
  const finishDay=()=>{
  if(day<3){s.day=day+1;save()}
  return card('Mel',lines[day],day===3?'Leslie sets the last plate. Chris brought a ham from Salty Swine Farm. Even Ed is smiling.':task(),[['Continue',()=>day===3?enter(6):closeCard()]])
  }
  return day===1||day===2?perform(verb(),finishDay):finishDay()
 }
 if(n===18&&!s.pried){
  return perform('Pry',()=>{
  s.pried=true;const d=world.doors[2];if(!d.isOpen)d.toggle();save();return toast('The nails give way. Look inside.')})
 }
 if([14,17,20].includes(n)){
  const lines={14:['Ed','I saw three sets of tracks beyond the well. Take your stick and keep low.'],17:['Ed','That old shed is nailed shut. Here, use this split rail to pry it open.'],20:['Mel','Seven keys. One willing hand. Let me see that map again.']}
  card(...lines[n],goals[n],[['Continue',()=>enter(n+1)]])
  return
 }
 if([6,8,9,10,12,13,16,18].includes(n))return perform(verb(),()=>enter(n+1))
 enter(n+1)
}
function talkTarget(){
 if(brokenHills(s)){
  const c=s.chapter1
  if(dist(p,{x:-7.55,z:595.45})<6.4)return {name:'Charli',charliBeat:true}
  return {name:'Mel',companion:true}
 }
 if(hogback(s)){
  const c=s.chapter1
  if(c.stage===7&&!c.travisFight1&&dist(p,{x:3.2,z:310.8})<6.0)return {name:'Travis',roadBeat:true}
  if((c.stage===8||c.stage===9||c.stage===10)&&dist(p,{x:-8.8,z:358})<6.0)return {name:'Caravan warrior',roadBeat:true}
  return {name:'Mel',companion:true}
 }
 if(storyTalkReady()||chapterTalkBeat())return {name:'Story',story:true}
 const opt=side()
 if(opt&&opt.turnIn)return {name:quests[opt.key].person,opt}
 const sp=speaker()
 if(sp)return {name:sp.name,person:sp}
 return null
}
function talkAction(){
 if(paused()||p.perform)return
 const t=talkTarget()
 if(!t)return toast('Move closer to someone to talk.')
 if(t.charliBeat){
  const c=s.chapter1
  if(c.stage===16){chapterAction(true);return}
  if(c.stage<15)return card('Charli','“Grokthar’s goblins broke right into my Sawmill Gatehouse and hauled off the valley’s timber ledgers! Clear his raid camp up the north road and bring those ledgers back here.”',task())
  if(c.stage===15)return card('Charli','“Grokthar’s down—good riddance! My gatehouse timber ledgers are still locked in that stolen raid chest east of his campfire. Bring ’em back here to the Sawmill Gatehouse!”',task())
  return card('Charli','“The Sawmill Gatehouse is open as your hub and our Key Ledger is started. Keep my Ring of Keys close—Sawmill Creek’s sluice padlock won’t open itself, and if you run into that big turd Travis again, tell him I’m telling Grams!”','Charli is in your party · Sawmill Gatehouse hub open · Key Ledger started · Ring of Keys unlocked')
 }
 if(t.roadBeat){chapterAction();return}
 if(t.companion){
  const c=s.chapter1
  const line=brokenHills(s)?(c.stage===13?'“See that brass bell hanging off the watchtower? One good arrow snaps the rope before they can ring for reinforcements.”':c.stage===14?'“Watch Grokthar’s heavy overhead smash—dodge or hold Block when he rears back!”':'“Charli’s waiting down at her Sawmill Gatehouse on the road to Sawmill Creek. Let’s get those stolen timber ledgers back to her.”'):(c.stage<=7&&!c.travisFight1?'“That’s a very big ogre behind a very skinny birch. Keep your eyes on his swing—dodge or hold Block when he winds up.”':c.stage===8?'“Chock that rear wheel first! If I shoot the snag rope before it’s braced, the whole wagon goes over the rim.”':c.stage===9?'“Rear wheel’s chocked—call me in and I’ll sever that snag rope.”':'“Stay sharp on the road south. Broken Hills is just through the gate.”')
  return card('Mel',line,task())
 }
 if(t.story){action(true);return}
 if(t.opt){investigate(t.opt);return}
 const person=t.person,n=s.step
 if(person.name==='Leslie')p.hp=maxHP()
 const clue=evidence.find((q,i)=>q.who===person.name&&s.clues.includes(i))
 if(clue&&!s.solved)return card(person.name,clue.line,person.name==='Leslie'?'Health restored · The silent bells':'The silent bells')
 if(person.name==='Leslie'){p.hp=maxHP();return card('Leslie',n<6?'Bread first. You can pay me back by keeping the hens out of my flour.':'Hold still. Your sleeve’s stuck to the burn. There, good as new.','Health restored')}
 if(person.name==='Mel'&&n>=6)return card('Mel',n>=20?'That coop roof won’t nail itself up.':'The hens went quiet just before it happened. Now they won’t go near the well.',task())
 if(person.name==='Ed'&&n>=15)return card('Ed',n>=18?'My father marked the ground past the well. Look for the ash.':'Watch their shovels. Give yourself room to move.',task())
 const words={Aaron:'The target’s the one with the red paint. Get close before you swing.',Mel:'The stone well is west of the house. Look for the road bending toward the shore.',Ed:'See the path by the fence? It runs east to the woodlot and north to the barn.'}
 card(person.name,person.name==='Aaron'&&n>=4?'The farm’s up the north road. Open Tasks for my notes on the three bells.':words[person.name],goals[n])
}
primary.onclick=()=>action()
talkButton.onclick=talkAction
strikeButton.onpointerdown=e=>{
 if(paused()||p.perform||attackId!==null)return
 e.preventDefault();attackId=e.pointerId
 try{strikeButton.setPointerCapture(attackId)}catch{}
 if(inChapter(s)&&s.chapter1?.active==='mel'&&(s.chapter1.stage===9||(s.chapter1.stage===13&&s.chapter1.bellAim))){chapterAction();return}
 held=true;attack()
}
strikeButton.onclick=e=>{if(e.detail===0&&!paused())attack()}
let dbPointer=null,dbTimer=0,dbGuarding=false,dbHoldEnd=0
function clearDodgeBlock(doTap){
 clearTimeout(dbTimer);dbTimer=0
 const wasGuard=dbGuarding
 dbGuarding=false;dbPointer=null;dbHoldEnd=0
 if(wasGuard){dodgeBlock.classList.remove('guarding');p.guard=Math.min(p.guard,.15);p.guardCool=.65;return}
 if(doTap&&!paused()&&roll(p,direction(),s.level)){dodgeBlock.disabled=true;sound(275,.18,.05,60)}
}
dodgeBlock.onpointerdown=e=>{
 if(paused()||p.perform||dbPointer!==null)return
 e.preventDefault();dbPointer=e.pointerId;dbGuarding=false
 try{dodgeBlock.setPointerCapture(dbPointer)}catch{}
 dbTimer=setTimeout(()=>{
  if(dbPointer===null||paused())return
  if(guard(p,true,s.level)){
   dbGuarding=true;dbHoldEnd=performance.now()+2000
   dodgeBlock.classList.add('guarding')
   sound(520,.14,.05,820,'triangle')
   particles.push({x:p.x,z:p.z,word:'Guard',col:'#a8e6ff',t:.5})
  }
 },180)
}
dodgeBlock.onpointerup=e=>{if(e.pointerId===dbPointer)clearDodgeBlock(true)}
dodgeBlock.onpointercancel=e=>{if(e.pointerId===dbPointer)clearDodgeBlock(false)}
dodgeBlock.onlostpointercapture=e=>{if(e.pointerId===dbPointer)clearDodgeBlock(false)}
dodgeBlock.onclick=e=>{if(e.detail===0&&!paused()&&roll(p,direction(),s.level))sound(275,.18,.05,60)}
window.addEventListener('keydown',e=>{
 if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||e.target.tagName==='TEXTAREA'))return
 keysDown.add(e.code)
 if(e.repeat||paused())return
 if(e.code==='Space'||e.code==='KeyJ'){e.preventDefault();attack()}
 else if(e.code==='ShiftLeft'||e.code==='ShiftRight'||e.code==='KeyK'){if(roll(p,direction(),s.level))sound(275,.18,.05,60)}
 else if(e.code==='KeyQ'||e.code==='KeyL'){if(guard(p,false,s.level)){sound(520,.14,.05,820,'triangle');particles.push({x:p.x,z:p.z,word:'Guard',col:'#a8e6ff',t:.45})}}
 else if(e.code==='KeyE'){action()}
 else if(e.code==='KeyT'){talkAction()}
 else if(e.code==='Escape'){pause()}
})
window.addEventListener('keyup',e=>{keysDown.delete(e.code)})
window.addEventListener('blur',()=>{if(!paused())pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused())pause()})
function travel(id){
 syncVisited(s,p)
 const t=destination(s,id)
 if(!t)return false
 if(danger()){toast('Move clear of the fight before traveling.',2.5);return false}
 const targetZone=t.z>=96?'yard':'farm'
 const curZone=world?.key||area(p)
 Object.assign(p,state(),{x:t.x,z:t.z})
 s.pos={x:t.x,z:t.z}
 if(inChapter(s)&&s.chapter1){s.chapter1.zone='farm';s.chapter1.atFarm=targetZone==='farm'}
 particles=[];shake=freeze=0;closeCard();save();sound(490,.32,.045,850)
 if(curZone!==targetZone){
  crossing(targetZone).then(()=>toast('Traveled to '+t.name,3))
 }else{
  toast('Traveled to '+t.name,3)
 }
 return true
}
function openMap(){
 const mapKey=world?.key||area(p)
 if(mapKey==='brokenhills')return bhMap()
 if(mapKey==='hogback')return roadMap()
 const locked=danger()
 ensureExplored(s)
 syncVisited(s,p)
 const here=area(p)==='yard'?'yard':'farm',there=here==='yard'?'farm':'yard'
 card('Home Hollows',titles[here]+' · '+exploredPercent(s,here)+'% explored · '+titles[there]+' · '+exploredPercent(s,there)+'% explored · Secrets '+secretCount(s)+' / '+SECRETS.length,locked?'Move clear of the fight before traveling.':'Tap any unlocked stop below or on the map to travel.',[])
 const box=$('card');box.classList.add('travel')
 const map=document.createElement('canvas'),row=document.createElement('div')
 const list=document.createElement('div');list.className='travel-stops';list.setAttribute('aria-label','Fast-travel stops')
 let selectedId=''
 const go=document.createElement('button'),back=document.createElement('button')
 go.className='gold';go.textContent='Travel';back.textContent='Back';row.className='row';row.append(back,go)
 box.insertBefore(map,box.querySelector('p'));box.append(list,row)
 const bar=document.createElement('div');bar.className='atlasbar'
 box.insertBefore(bar,map)
 let observer
 const unlockedStops=stops.filter(t=>destination(s,t.id)).sort((a,b)=>dist(a,p)-dist(b,p))
 function pick(t){
  const unlocked=destination(s,t.id)
  selectedId=unlocked?t.id:''
  box.querySelector('p').textContent=t.name+' · '+Math.round(dist(t,p))+' m · '+(unlocked?'Ready to travel':'Explore closer to unlock')
  go.textContent=unlocked?'Travel to '+t.name:'Travel'
  go.disabled=locked||!unlocked
  for(const btn of list.querySelectorAll('.travel-stop'))btn.classList.toggle('active',btn.dataset.stop===selectedId)
 }
 for(const t of unlockedStops){
  const btn=document.createElement('button')
  btn.className='travel-stop'
  btn.dataset.stop=t.id
  btn.disabled=locked
  const zoneTag=t.z>=96?'Militia Grounds':'Pour Farm'
  btn.innerHTML='<strong>'+t.name+'</strong><small>'+zoneTag+' · '+Math.round(dist(t,p))+' m · Travel →</small>'
  btn.onclick=()=>{if(travel(t.id))observer?.disconnect()}
  list.append(btn)
 }
 if(roadUnlocked()){
  const btn=document.createElement('button');btn.className='travel-stop zone-jump';btn.disabled=locked
  btn.innerHTML='<strong>Hogback Road</strong><small>Chapter 1 Pass · Travel →</small>'
  btn.onclick=()=>{observer?.disconnect();s.chapter1.zone='hogback';s.chapter1.atFarm=false;Object.assign(p,state(),roadSpawn);s.pos={x:p.x,z:p.z};save();closeCard();crossing('hogback').then(()=>toast('Traveled to Hogback Road',3))}
  list.append(btn)
 }
 if(brokenHillsUnlocked()){
  const btn=document.createElement('button');btn.className='travel-stop zone-jump';btn.disabled=locked
  btn.innerHTML='<strong>Broken Hills</strong><small>Grokthar’s Raid Camp · Travel →</small>'
  btn.onclick=()=>{observer?.disconnect();s.chapter1.zone='brokenhills';s.chapter1.atFarm=false;Object.assign(p,state(),brokenHillsSpawn);s.pos={x:p.x,z:p.z};save();closeCard();crossing('brokenhills').then(()=>toast('Traveled to Broken Hills',3))}
  list.append(btn)
 }
 const nav=atlas(map,s,p,bearing(),rig.yaw,pick,(c,X,Y,scale)=>paintFog(c,s,['farm','yard'],(x,z)=>[X(x),Y(z)],scale))
 for(const [name,fn] of [['−',()=>nav.magnify(.67)],['+',()=>nav.magnify(1.5)],['Me',()=>nav.focus(p)],['Task',()=>nav.focus(bearing())],['All',()=>nav.focus()]]){
  let b=document.createElement('button');b.textContent=name;b.onclick=fn;bar.append(b)
 }
 if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(nav.draw);observer.observe(map)}
 if(unlockedStops.length)pick(unlockedStops[0])
 else go.disabled=true
 go.onclick=()=>{if(selectedId&&travel(selectedId))observer?.disconnect()}
 back.onclick=()=>{observer?.disconnect();closeCard()}
 outside=back.onclick

}
$('journal').onclick=openMap
function impact(o,word,col){
 particles.push({x:o.x,z:o.z,t:.72,word,col})
 if(word==='!'||word==='Miss'){if(word==='!')sound(205,.27,.055,405);return}
 if(word==='PARRY!'){shake=.28;freeze=.075;sound(820,.22,.09,1340,'triangle');return}
 if(String(word).startsWith('CRIT')){shake=.32;freeze=.065;sound(520,.16,.09,880,'triangle');return}
 if(String(word).startsWith('Blocked')){shake=.22;freeze=.04;sound(310,.14,.08,180,'square');return}
 shake=o===p?.54:.24;freeze=.056;sound(o===p?105:164,.19,.12,37,'triangle')
 if(o.dummy)trialHits++
}
function update(dt){
 if(p.perform)return animateAction(dt)
 if(inChapter(s))return chapterUpdate(dt)
 refresh(s,p)
 clock+=dt;cooldown-=dt
 if((toastTime-=dt)<=0)$('feedback').textContent=''
 if(held&&s.step>=3)attack()
 let n=s.step
 wander(dt,p)
 if(n>=4&&n!==15)patrol(wild,p,dt,clock)
 if(dist(p,spots[5])<12){
  for(const a of [...wild,...enemies])if(a.wake){Object.assign(a,state(),a.home||{x:-109,z:-165},{wake:false})}
  p.swing=0
 }
 p.meleeBonus=(s.gear.hands==='gloves'?.05:0)+(hasRing('band')?.06:0)+(hasRing('tollRing')?.12:0)+(s.gear.offhand==='militiaBuckler'?.04:0)+(s.secrets?.includes('watchman')?.10:0)
 p.shield=s.gear.offhand==='grandyShield'?.70:s.gear.offhand==='militiaBuckler'?.65:0
 p.weaponId=s.gear.hand||'stick';p.armed=s.gear.hand==='cudgel';p.boots=s.gear.feet==='boots';p.apron=s.gear.chest==='apron';p.jerkin=s.gear.chest==='jerkin'
 const pending=p.swing&&!p.hit
 battle(dt,p,direction(),foes(),s.stats,s.level,impact)
 updateAttackTell(foes())
 if(pending&&p.hit){
  const a=smash(s,p)
  if(a){
   world.burst(a);sound(185,.2,.14,32,'sawtooth');shake=.16
   particles.push({x:a.x,z:a.z,t:.94,word:a.reward,col:'#ffde80'});save()
  }
 }
 for(const a of wild)if(a.hp<=0&&!s.cleared.includes(a.id)){
  s.cleared.push(a.id);save();toast((a.alpha?'Timberfang Alpha':a.wolf?'Timberfang':'Scout')+' defeated · +'+(a.alpha?6:2)+' copper')
 }
 if(p.hp<=0&&n!==15){
  card('Found on the road','Leslie has dressed your wounds. Your pack is safe.',task(),[['Get up',()=>{
   wild=packs(s);p.hp=maxHP();travel(s.visited.includes('porch')?'porch':'yard');closeCard()
  }]])
  return
 }
 if(n===0&&trialHits){enter(1);toast('Aaron  •  That was a swing. Technically.')}
 if(n===3&&trialHits>=3)enter(4)
 if(n===15){
  let left=enemies.filter(o=>o.hp>0)
  if(p.hp<=0){
   card('Back at the porch','“Don’t stand between them. Draw one out, then move when the shovel goes up.”','Ed steadies you. Your supplies are safe.',[['Try again',()=>{Object.assign(p,state(),{x:-44,z:-50});enter(15);closeCard()}]])
   return
  }
  if(!left.length){let last=enemies[0];s.drop={x:last.x,z:last.z};enter(16)}
  else enemies=left
 }
 const place=discover(s,p)
 if(place){save();toast('Travel unlocked · '+place.name,3);sound(580,.3,.04,780)}
 for(let d of discoveries)if(!s.found?.includes(d.name)&&dist(p,d)<2.3){
  ;(s.found??=[]).push(d.name);save();sound(610,.42,.045,840);toast(d.name+'  •  '+d.note,5)
 }
 if(s.step===22)return
 let combat=s.step===15||danger()
 let ready=readyToUse(),person=speaker()
 const nearest=combat?near(p,foes()):null
 let zone=placeLabel()
 if($('place').textContent!==zone)$('place').textContent=zone
 $('objective').textContent=combat&&s.step!==15?(nearest.wolf?'Timberfang':'Goblin scout')+(s.level===0?' · Evade the red arc':' · Watch the windup & evade'):combat?enemies.length+' left · '+(dist(p,nearest)<9?'Hold Attack · Evade a raised shovel':'Search the grove north of the well'):s.step===3?'Hit the dummy three times · '+trialHits+'/3':task()+(goal()?' · '+Math.round(dist(p,goal()))+' m':'')
 if(s.track&&!danger()&&trailTarget())$('objective').textContent=clue(s.track)+' · '+Math.round(dist(p,trailTarget()))+' m'
 const door=doorway()
 const optional=side()
 const storyTalk=ready&&isTalkVerb(verb())
 const worldReady=ready&&!storyTalk
 const worldOpt=optional&&!optional.turnIn?optional:null
 const label=worldReady?verb():door?door.isOpen?'Close':'Open':worldOpt?worldOpt.i===0?'Inspect':quests[worldOpt.key].verb:evidenceNear()?'Inspect':inside()?.i===1&&s.step>=4?'Bells':inside()?'Search':'Use'
 if(primary.textContent!==label)primary.textContent=label
 primary.classList.toggle('gold',!!(worldReady||door||worldOpt||inside()||evidenceNear()))
 if(dbGuarding&&performance.now()<dbHoldEnd)guard(p,true,s.level)
 else if(dbGuarding)clearDodgeBlock(false)
 $('actions').classList.toggle('duel',combat)
 talkButton.classList.toggle('gold',!!talkTarget())
 dodgeBlock.disabled=p.reuse>0&&p.guard<=0&&!dbGuarding
 dodgeBlock.classList.toggle('guarding',p.guard>0||dbGuarding)
 strikeButton.textContent='Attack'
 $('dial').style.transform='rotate('+rig.yaw+'rad)'
 const mark=bearing()
 $('compass').classList.toggle('side',!!s.track)
 $('bearing').hidden=!mark
 if(mark)$('bearing').style.transform='rotate('+(rig.yaw+Math.atan2(mark.x-p.x,p.z-mark.z))+'rad)'
 $('life').style.width=clamp(p.hp/maxHP()*100,0,100)+'%'
}
function overlay(dt){
 if(fx.width!==innerWidth||fx.height!==innerHeight){fx.width=innerWidth;fx.height=innerHeight}
 ctx.clearRect(0,0,fx.width,fx.height)
 if(p.perform)return drawMotion(ctx,p,world.projection)
 if(inChapter(s))return chapterOverlay(dt)
 function label(x,y,msg,col='#fff0bd',size=15){
  ctx.font='bold '+size+'px Georgia';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#171516';ctx.strokeText(msg,x,y);ctx.fillStyle=col;ctx.fillText(msg,x,y)
 }
 if(s.step>=4&&quests[area(p)]){
  const key=area(p),a=s.trails[key],q=quests[key]
  if(!a.done&&a.ids.length===q.nodes.length){
   const npc=folk.find(f=>f.name===q.person)
   if(npc&&dist(p,npc)<22){
    const [x,y,ok]=world.projection(npc,2.35)
    if(ok)label(x,y,'Turn in · '+q.person,'#ffe082',14)
   }
  }else if(!a.done)for(const n of q.nodes){
   if(a.ids.includes(n.i)||dist(n,p)>13)continue
   const [x,y,ok]=world.projection(n,2+.15*Math.sin(clock*3))
   if(ok)label(x,y,n.i===0?q.title:'✦','#a6ffdc',n.i===0?14:23)
  }
 }
 if(s.step>=4)for(const [i,q] of evidence.entries()){
  if(s.clues.includes(i)||dist(q,p)>11)continue
  const [x,y,ok]=world.projection(q,2+.14*Math.sin(clock*4));if(ok)label(x,y,'✦','#fff1a2',24)
 }
 const cache=nearby(p)
 if(cache&&!danger()){
  const [cx,cy,ok]=world.projection(cache,1.9)
  if(ok)label(cx,cy,'Attack to break','#ffdb82',14)
 }
 const person=speaker()
 if(person){const [x,y,ok]=world.projection(person,2.3);if(ok)label(x,y,person.name)}
 for(let o of foes()){
  if(o.dummy||dist(p,o)>24)continue
  let [x,y,ok]=world.projection(o,1.95)
  if(!ok)continue
  ctx.fillStyle='#251718';ctx.fillRect(x-23,y-4,46,6);ctx.fillStyle='#ed6641';ctx.fillRect(x-22,y-3,44*o.hp/o.max,4)
  if(o.wind)label(x,y-10,o.wolf?'Pounce':'Shovel', '#ffac76',16)
  else if(o.guard)label(x,y-9,'Guard','#bddfff',12)
 }
 if(danger())for(let enemy of foes()){
  let a=Math.atan2(enemy.z-p.z,enemy.x-p.x)+rig.yaw
  let [x,y,ok]=world.projection(enemy,1)
  if(enemy.wake&&(!ok||x<0||x>fx.width||y<0||y>fx.height))label(fx.width/2+Math.cos(a)*110,fx.height/2+Math.sin(a)*100,'!', '#ffb973',20)
 }
 if(s.step===15&&enemies.length&&dist(p,near(p,enemies))<8){
  let [x,y]=world.projection(p,2.28)
  if(p.combo&&p.chain)label(x,y,p.combo===3?'Heavy':'×'+p.combo)
 }
 if(s.level===0&&s.track&&trailTarget()&&dist(p,trailTarget())>5){
  const t=trailTarget(),a=Math.atan2(t.z-p.z,t.x-p.x)+rig.yaw
  label(fx.width/2+Math.cos(a)*93,fx.height/2+Math.sin(a)*93,'◆','#48afff',22)
 }
 if(!s.track&&s.step<22&&goal()){
  let [x,y,ok]=world.projection(goal(),2.55)
  if(s.step!==15&&ok&&dist(p,goal())<5)label(x,y,verb())
  if(s.level===0&&dist(p,goal())>=5){
   let a=Math.atan2(goal().z-p.z,goal().x-p.x)+rig.yaw
   label(fx.width/2+Math.cos(a)*93,fx.height/2+Math.sin(a)*93,'◆','#ffe187',18)
  }
 }
 for(let f of particles){f.t-=dt;let [x,y]=world.projection(f,2.4+(.65-f.t));label(x,y,f.word,f.col,18)}
 particles=particles.filter(f=>f.t>0)
}
const sideCache={x:22.0,z:334.2}
function makeRoadFoes(s){
 if(!s?.chapter1)return []
 const list=[
  {x:-3.2,z:348,wolf:false,base:115},
  {x:10.5,z:405,wolf:false,base:115},
  {x:19.5,z:336,wolf:true,base:105},
  {x:-17,z:332,wolf:true,alpha:true,base:210}
 ].map((q,id)=>{
  const max=Math.round(q.base*[.7,1,1.35,1.75][s.level])
  return {...state(),...q,id,max,hp:(s.chapter1.scouts||[]).includes(id)?0:max,home:{x:q.x,z:q.z},side:id%2?-1:1}
 })
 if(s.chapter1.travisBrawl&&!s.chapter1.travisFight1){
  const max=Math.round(185*[.7,1,1.35,1.75][s.level])
  list.push({...state(),x:3.2,z:310.8,id:99,isTravis:true,wolf:false,max,hp:max,wake:true,home:{x:3.2,z:310.8},side:1})
 }
 return list
}
function makeBHFoes(s){
 if(!s?.chapter1)return []
 const c=s.chapter1
 const mult=[.7,1,1.35,1.75][s.level]
 const list=[
  {x:-6.5,z:536,wolf:false,isGrokthar:false,brute:false,id:0,base:120},
  {x:7.5,z:538,wolf:false,isGrokthar:false,brute:false,id:1,base:120},
  {x:-3.0,z:526,wolf:false,isGrokthar:false,brute:true,id:2,base:250},
  {x:19.0,z:534,wolf:false,isGrokthar:false,brute:true,id:3,base:250},
  {x:0,z:546,wolf:false,isGrokthar:true,brute:false,id:100,base:440,phase:1}
 ].map(q=>{
  const max=Math.round(q.base*mult)
  const dead=(c.bhFoes||[]).includes(q.id)||(q.isGrokthar&&(c.groktharDefeated||c.stage>=15))||(!q.brute&&q.id<2&&(c.groktharDefeated||c.stage>=15))
  return {...state(),x:q.x,z:q.z,id:q.id,wolf:false,isGrokthar:q.isGrokthar,brute:q.brute,phase:q.phase||1,max,hp:dead?0:max,home:{x:q.x,z:q.z},side:q.id%2?-1:1}
 })
 return list
}
function startTravisBrawl(){
 const c=s.chapter1
 c.travisBrawl=true;save();closeCard()
 roadFoes=roadFoes.filter(o=>!o.isTravis)
 const max=Math.round(185*[.7,1,1.35,1.75][s.level])
 roadFoes.push({...state(),x:3.2,z:310.8,id:99,isTravis:true,wolf:false,max,hp:max,wake:true,home:{x:3.2,z:310.8},side:1})
 p.dir=Math.atan2(3.2-p.x,310.8-p.z)
 sound(140,.35,.08,75,'triangle')
 toast('Travis charges out! Watch his windup, evade, and strike back!',4)
}
function openFoxBaitCallIn(){
 const c=s.chapter1
 c.foxBaitMisses=c.foxBaitMisses||0
 const showHint=s.level===0?c.foxBaitMisses>=1:c.foxBaitMisses>=2
 const note=showHint?'Hint: A hungry fox follows its nose — ask Leslie for warm kitchen meat scraps to bait the open trail!':'The ginger fox is crouched deep inside the thorny eastern hedge watching the coop. How do you draw it out into the open yard?'
 card('Lure the Fox Out','Draw the fox clear of the thorny hedge so it won’t just slip back at dark.',note,[['Step back',closeCard]])
 const box=$('card');box.classList.add('callin')
 const grid=document.createElement('div');grid.className='callin-grid'
 const choices=[
  {id:'rush',name:'Charge the bushes',role:'Wave your stick',icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5" fill="none" stroke="#ffd993" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',who:'Mel',nudge:'“Hold on—rush those brambles and he’ll vanish into the woodlot, then come right back at dark. Draw him out into the open yard first!”'},
  {id:'ed',name:'Call Ed',role:'Chop the hedge',img:'art/faceed.webp',who:'Ed',nudge:'“Tear down half my windbreak for one scrawny fox? Put something tasty on the trail and let his own nose do the work.”'},
  {id:'leslie',name:'Call Leslie',role:'Kitchen meat scraps',img:'art/faceleslie.webp',ok:true},
  {id:'bell',name:'Ring dinner bell',role:'Make a racket',icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a5 5 0 0 1 5 5v4l2 2H5l2-2V9a5 5 0 0 1 5-5Zm-2 13a2 2 0 0 0 4 0" fill="none" stroke="#ffd993" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',who:'Leslie',nudge:'“Ring that bell and you’ll wake the whole hollow—and spook my laying hens before the fox even pokes his nose out.”'},
 ]
 for(const a of choices){
  const b=document.createElement('button');b.className='callin-btn'
  b.innerHTML=(a.img?'<img src="'+a.img+'" alt="'+a.name+'">':'<span class="callin-icon">'+a.icon+'</span>')+'<strong>'+a.name+'</strong><small>'+a.role+'</small>'
  b.onclick=()=>{
   if(a.ok){
    perform('Gather',()=>{
     c.foxCreeping=true;c.foxCreepAt=Date.now();c.foxAtBait=false
     nextChapter(3)
     toast('Leslie’s meat scraps placed! Watch — the fox is creeping out of the hedge!',4)
    })
   }else{
    c.foxBaitMisses=(c.foxBaitMisses||0)+1;save();sound(155,.25,.05,95)
    card(a.who,a.nudge,c.foxBaitMisses>=2||s.level===0?'Hint: Ask Leslie for warm kitchen meat scraps to draw the fox out by its nose!':'Think about what draws a hungry fox out of cover.',[['Try another approach',openFoxBaitCallIn]])
   }
  }
  grid.append(b)
 }
 box.insertBefore(grid,box.querySelector('button'))
}
function openFoxScareCallIn(){
 const c=s.chapter1
 c.foxScareMisses=c.foxScareMisses||0
 const showHint=s.level===0?c.foxScareMisses>=1:c.foxScareMisses>=2
 const note=showHint?'Hint: Call Mel to loose a warning arrow into the dirt beside the fox’s paws!':'The ginger fox is nose-deep in Leslie’s scraps right in the open yard. How do you send it packing for good without hurting it or spooking the hens?'
 card('Drive the Fox Off','Choose how to send the fox clear of the Pour Farm pasture.',note,[['Step back',closeCard]])
 const box=$('card');box.classList.add('callin')
 const grid=document.createElement('div');grid.className='callin-grid'
 const choices=[
  {id:'stick',name:'Swing your stick',role:'Rush on foot',icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 20 4M15 4h5v5" fill="none" stroke="#ffd993" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',who:'Mel',nudge:'“You’ll never catch a fox on foot with a stick—he’s twice as fast as you! Give me a clear lane and I’ll put a warning arrow in the dirt right by his paws.”'},
  {id:'dirt',name:'Throw a dirt clod',role:'Toss from here',icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="15" r="4" fill="#ffd993" opacity=".85"/><path d="M13 11l7-7m-4 0h4v4" fill="none" stroke="#ffd993" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',who:'Ed',nudge:'“A clod of dirt’ll just make him grab the scraps and dart back into the hedge. Needs a sharper snap to send him clear of the pasture.”'},
  {id:'mel',name:'Call Mel',role:'Warning Arrow',img:'art/facemel.webp',ok:true},
 ]
 for(const a of choices){
  const b=document.createElement('button');b.className='callin-btn'
  b.innerHTML=(a.img?'<img src="'+a.img+'" alt="'+a.name+'">':'<span class="callin-icon">'+a.icon+'</span>')+'<strong>'+a.name+'</strong><small>'+a.role+'</small>'
  b.onclick=()=>{
   if(a.ok){
    c.foxScaredAt=Date.now();c.foxCreeping=false;c.foxAtBait=false
    sound(580,.26,.07,920);nextChapter(4)
    toast('Mel’s warning arrow thuds into the turf! The fox bolts across the pasture and Mel latches the coop!',4.5)
   }else{
    c.foxScareMisses=(c.foxScareMisses||0)+1;save();sound(155,.25,.05,95)
    card(a.who,a.nudge,c.foxScareMisses>=2||s.level===0?'Hint: Call Mel to fire a warning arrow into the turf beside the fox!':'Check who has the reach to give the fox a real fright.',[['Try another approach',openFoxScareCallIn]])
   }
  }
  grid.append(b)
 }
 box.insertBefore(grid,box.querySelector('button'))
}
function openWagonCallIn(){
 const c=s.chapter1
 c.wagonMisses=c.wagonMisses||0
 const showHint=s.level===0?c.wagonMisses>=1:c.wagonMisses>=2
 const note=showHint?'Hint: The wheel is chocked — call on Mel’s Ranger’s Bow to sever the high snag rope!':'The rear wheel is chocked tight against the rim. How do you sever the taut snag rope pinned twenty feet up on that gnarled oak limb?'
 card('Free the Snagged Rope','Choose how to sever the high oak snag rope.',note,[['Step back',closeCard]])
 const box=$('card');box.classList.add('callin')
 const grid=document.createElement('div');grid.className='callin-grid'
 const choices=[
  {id:'climb',name:'Climb the oak',role:'Try it yourself',icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22V8M12 8l-5-4M12 11l6-4M8 16l4-2 4 2" fill="none" stroke="#ffd993" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',nudge:'“Look at that overhanging limb—it’s slick with sap and rotted half through. You’ll end up in the ravine faster than the wagon.”'},
  {id:'stone',name:'Throw a stone',role:'Aim for the snag',icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="15" r="4" fill="#ffd993" opacity=".85"/><path d="M13 11l7-7m-4 0h4v4" fill="none" stroke="#ffd993" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',nudge:'“A river stone won’t even nick hemp that thick—it’ll just rattle the counterweight loose.”'},
  {id:'pull',name:'Yank the rope',role:'Pull from below',icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c4-4 5-10 14-14M15 5h4v4M6 14v5h5" fill="none" stroke="#ffd993" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',nudge:'“Don’t yank the tail from down here—you’ll jerk the chock right out from under the wheel!”'},
  {id:'mel',name:'Call Mel',role:'Ranger’s Bow',img:'art/facemel.webp',ok:true},
 ]
 for(const a of choices){
  const b=document.createElement('button');b.className='callin-btn'+(a.ok?' mel-pick':'')
  b.innerHTML=(a.img?'<img src="'+a.img+'" alt="'+a.name+'">':'<span class="callin-icon">'+a.icon+'</span>')+'<strong>'+a.name+'</strong><small>'+a.role+'</small>'
  b.onclick=()=>{
   if(a.ok){
    c.active='mel';save();sound(560,.28,.06,860)
    card('Mel','“Let me take this one. Keep that chock wedged—I’ve got the snag.”','Mel steps up with her Ranger’s Bow aimed at the oak branch. Tap Mel: Bow Shot (or Bow) to loose the arrow!',[['Ready the shot',closeCard]])
   }else{
    c.wagonMisses=(c.wagonMisses||0)+1;save();sound(155,.25,.05,95)
    card('Mel',a.nudge,c.wagonMisses>=2||s.level===0?'Hint: The snag rope is twenty feet up — call on Mel’s Ranger’s Bow!':'Check the clues and try another approach.',[['Try another approach',openWagonCallIn]])
   }
  }
  grid.append(b)
 }
 box.insertBefore(grid,box.querySelector('button'))
}
function openBellCallIn(){
 const c=s.chapter1
 c.bellMisses=c.bellMisses||0
 const showHint=s.level===0?c.bellMisses>=1:c.bellMisses>=2
 const note=showHint?'Hint: The brass alarm bell hangs from a single hemp rope — call on Mel’s Ranger’s Bow to sever it silently!':'Grokthar’s raiders have hung a brass alarm bell on the watchtower over the camp gate. How do you silence it before rushing in?'
 card('Watchtower Alarm Bell','Silence the camp’s alarm bell before they call reinforcements.',note,[['Step back',closeCard]])
 const box=$('card');box.classList.add('callin')
 const grid=document.createElement('div');grid.className='callin-grid'
 const choices=[
  {id:'rush',name:'Rush the gate',role:'Charge straight in',icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5" fill="none" stroke="#ffd993" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',nudge:'“Charge straight under that watchtower and the lookout will yank that bell before you take three steps. Cut the rope first!”'},
  {id:'climb',name:'Climb the tower',role:'Scale the timber',icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 21V3m8 18V3M8 7h8M8 12h8M8 17h8" fill="none" stroke="#ffd993" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',nudge:'“Those goblins are staring right at the ladder. You’d be full of spears halfway up.”'},
  {id:'stone',name:'Throw a stone',role:'Hit the bell',icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="15" r="4" fill="#ffd993" opacity=".85"/><path d="M13 11l7-7m-4 0h4v4" fill="none" stroke="#ffd993" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',nudge:'“Throw a rock at a brass alarm bell? You’ll ring it for them!”'},
  {id:'mel',name:'Call Mel',role:'Ranger’s Bow',img:'art/facemel.webp',ok:true},
 ]
 for(const a of choices){
  const b=document.createElement('button');b.className='callin-btn'+(a.ok?' mel-pick':'')
  b.innerHTML=(a.img?'<img src="'+a.img+'" alt="'+a.name+'">':'<span class="callin-icon">'+a.icon+'</span>')+'<strong>'+a.name+'</strong><small>'+a.role+'</small>'
  b.onclick=()=>{
   if(a.ok){
    c.active='mel';c.bellAim=true;save();sound(560,.28,.06,860)
    card('Mel','“Let me take this one. One clean arrow and that bell drops into the brush without a sound.”','Mel draws her Ranger’s Bow on the watchtower rope. Tap Mel: Bow Shot (or Bow) to loose the arrow!',[['Ready the shot',closeCard]])
   }else{
    c.bellMisses=(c.bellMisses||0)+1;save();sound(155,.25,.05,95)
    card('Mel',a.nudge,c.bellMisses>=2||s.level===0?'Hint: Call on Mel’s Ranger’s Bow to cut the watchtower bell rope from cover!':'Look at the watchtower rope and try another approach.',[['Try another approach',openBellCallIn]])
   }
  }
  grid.append(b)
 }
 box.insertBefore(grid,box.querySelector('button'))
}
function nextChapter(next){
 if(!advance(s,next))return false
 save();closeCard();sound(470,.28,.045,850);toast(task(),3);return true
}
function chapterAction(fromTalk=false){
 const c=s.chapter1,stage=c.stage,g=chapterGoal(s),nearGoal=dist(p,g)<3.4
 const onRoad=hogback(s),inBH=brokenHills(s)
 if(onRoad&&dist(p,sideCache)<2.9&&!c.secret){
  if(roadFoes.find(a=>a.id===2&&a.hp>0))return toast('A Timberfang is guarding the hidden camp. Clear it first.'),true
  c.secret=true;s.cacheCoins=(s.cacheCoins||0)+7;s.bandages=(s.bandages||0)+2;save()
  card('The abandoned camp','You find a travel pouch under the cold ashes. Someone fled before dawn.','7 copper · 2 bandages. This does not replace the caravan reward.');return true
 }
 if(onRoad&&stage===9&&c.active==='mel'){
  c.active=null;c.shotAt=Date.now();nextChapter(10);sound(580,.28,.07,940)
  toast('Mel’s arrow snaps the high snag rope! The chocked wagon settles safely onto the road.',4.5);return true
 }
 if(inBH&&stage===13&&c.active==='mel'&&c.bellAim){
  c.active=null;c.bellAim=false;c.bellCut=true;c.bellShotAt=Date.now();nextChapter(14);sound(580,.28,.07,940)
  toast('Mel’s arrow severs the bell rope! The alarm bell drops silently — storm Grokthar’s camp!',4.5);return true
 }
 if(!nearGoal)return (onRoad||inBH)?(toast('Follow the trail ahead or open Map to see your bearings.'),true):false
 if(!onRoad&&!inBH&&stage===0&&!c.foxDone){
  return card('Mel','“A fox slipped right under that loose bottom slat last night. Help me nail it tight before it comes back for the laying hens.”','Step 1 of 4 · Repair the loose coop slats.',[['Repair slats',()=>perform('Repair',()=>nextChapter(1))],['Not yet',closeCard]]),true
 }
 if(!onRoad&&!inBH&&stage===1&&!c.foxDone){
  c.trackMisses=c.trackMisses||0
  const showHint=s.level===0?c.trackMisses>=1:c.trackMisses>=2
  const note=showHint?'Hint: Look for the small clawed prints with ginger fur and a hen feather heading east into the bushes!':'Three sets of tracks cross the mud beside the hen run. Which trail belongs to the hen-house thief?'
  const wrong=(who,line)=>{c.trackMisses=(c.trackMisses||0)+1;save();sound(155,.22,.05,95);card(who,line,c.trackMisses>=2||s.level===0?'Hint: Follow the small clawed prints with ginger fur and a hen feather!':'Look closely at the clues in the mud.',[['Check tracks again',()=>chapterAction()]])}
  return card('Tracks beside the coop','In the soft mud by the hen run: wide cloven hoofprints heading to the pasture, heavy boot prints toward the barn, and small clawed prints with ginger fur and a hen feather leading east into the thorny hedge.',note,[
   ['Small clawed prints & ginger fur',()=>nextChapter(2)],
   ['Wide cloven hoofprints',()=>wrong('Ed','“Those wide hoofprints are just the milk cows heading out to pasture. Look for something smaller—with claws.”')],
   ['Heavy boot prints',()=>wrong('Mel','“Those are Dad’s muddy barn boots! Check the tiny clawed prints with the ginger fur caught on the slat.”')],
   ['Leave',closeCard]
  ]),true
 }
 if(!onRoad&&!inBH&&stage===2&&!c.foxDone){
  openFoxBaitCallIn();return true
 }
 if(!onRoad&&!inBH&&stage===3&&!c.foxDone){
  if(!c.foxCreeping){c.foxCreeping=true;c.foxCreepAt=Date.now();save()}
  if(!c.foxAtBait){toast('Hold steady — the fox is creeping out of the bushes toward Leslie’s scraps…',2.8);return true}
  openFoxScareCallIn();return true
 }
 if(!onRoad&&!inBH&&stage===4){
  return card('Mel','“You’re useless with that stick past arm’s length. Good thing I’m coming with my bow.”','Mel joins your party! You can now switch to Play Mel anytime, and use her Ranger’s Bow Call-In skill. Leslie packs a warm pie.',[['Welcome Mel',()=>{
   s.pie=true;nextChapter(5);syncPartyUI()
   toast('Mel joined your party — tap Play Mel to switch!',4)
   card('Mel','“I’ve got the coop latched and Mum’s pie packed. Head south through the Militia Grounds stone gate—Hogback Road is open.”','Walk through the Militia Grounds South Gate to enter Hogback Road.',[
    ['Ride to the south gate',()=>{
     closeCard();Object.assign(p,state(),{x:21,z:208});s.pos={x:p.x,z:p.z};save()
     if(world&&world.key!=='yard')crossing('yard')
    }],
    ['Walk the road',closeCard]
   ])
  }],['Wait',closeCard]]),true
 }
 if(!onRoad&&!inBH&&stage===5){
  if(!advance(s,6))return true
  Object.assign(p,state(),roadSpawn);s.pos={x:p.x,z:p.z};save();closeCard();crossing('hogback');return true
 }
 if(!onRoad&&!inBH&&c.stage>=6){
  c.zone='hogback';c.atFarm=false
  Object.assign(p,state(),roadSpawn);s.pos={x:p.x,z:p.z};save();closeCard();crossing('hogback');return true
 }
 if(onRoad&&stage===6){
  return card('Caravan Ambush Trail','Overturned supply crates litter the dirt road. Deep wagon ruts veer south toward the ravine, flanked by fresh goblin boot prints.','Follow the ambush trail down Hogback Road.',[['Follow the tracks',()=>nextChapter(7)]]),true
 }
 if(onRoad&&stage===7&&!c.travisFight1){
  if(c.travisBrawl)return toast('Dodge Travis’s windup and strike back!'),true
  return card('Travis','“RAAAH! Turn around! This is my road! Nobody saw me behind this tree!”','An enormous ogre tries to hide behind a skinny white birch trunk no wider than your wrist. Watch his heavy windup, evade, and counter!',[['Stand your ground',startTravisBrawl],['Step back',closeCard]]),true
 }
 if(onRoad&&stage===8){
  if(roadFoes.some(a=>a.id===0&&a.hp>0))return toast('Clear the goblin raider at the caravan before working on the wagon.'),true
  return card('Hanging Caravan Wagon','The smashed caravan wagon teeters on the ravine rim. Its loose rear wheel is rolling back over the drop while a taut snag rope holds the tailgate high on a gnarled oak limb. Inside, the tied-up warrior shouts: “Brace the wheel first!”','Step 1 of 3 · Decide what to do first.',[
   ['Chock the rear wheel',()=>perform('Repair',()=>{c.wagonBraced=true;c.wagonMisses=0;nextChapter(9);toast('Timber chock wedged under the rear wheel! Now sever the high snag rope.',4.5)})],
   ['Have Mel shoot the rope now',()=>card('Mel','“Hold on! Look at that rear wheel—if I cut the snag rope before someone wedges a chock under it, the whole wagon slides straight off the ravine rim!”','Brace the rear wheel first, then sever the high snag rope.',[['Back to the wagon',()=>chapterAction()]])],
   ['Step back',closeCard]
  ]),true
 }
 if(onRoad&&stage===9){
  openWagonCallIn();return true
 }
 if(onRoad&&stage===10){
  return card('Caravan Warrior','“Thought Grokthar’s goblins had left me for the ravines. They hauled the timber ledgers stolen from Charli’s Sawmill Gatehouse straight south through the stone gate into Broken Hills—and buried our coin cache by the split rock down the road.”','The other Human Warrior is freed and joins your roster! The Broken Hills South Gate is now open.',[['Untie the warrior',()=>nextChapter(11)]]),true
 }
 if(onRoad&&stage===11){
  if(roadFoes.some(a=>a.id===1&&a.hp>0))return toast('Clear the goblin scout before digging up the cache.'),true
  return perform('Dig',()=>{s.cacheCoins=(s.cacheCoins||0)+12;s.apples=(s.apples||0)+2;nextChapter(12);toast('Caravan cache · 12 copper and 2 apples · Head through the Broken Hills gate!',5)}),true
 }
 if(onRoad&&stage>=12){
  if(stage===12)advance(s,13)
  c.zone='brokenhills';c.bhEntered=true;c.atFarm=false
  Object.assign(p,state(),brokenHillsSpawn);s.pos={x:p.x,z:p.z};save();closeCard();crossing('brokenhills');return true
 }
 if(inBH&&stage===13){
  openBellCallIn();return true
 }
 if(inBH&&stage===14){
  toast('Defeat Grokthar, Goblin Raider and his camp raiders!',3.5);return true
 }
 if(inBH&&stage===15){
  return perform('Open',()=>{
   s.cacheCoins=(s.cacheCoins||0)+15
   nextChapter(16)
   card('Charli’s Stolen Timber Ledgers','Inside Grokthar’s raid chest you recover the timber ledgers stolen from Charli’s Sawmill Gatehouse—proof the Hushed paid Grokthar to hunt for the Leach family box while a Hushed party heads west over Broken Bridge for the first key—plus 15 copper.','Return the timber ledgers to Charli at her Sawmill Gatehouse down the road toward Sawmill Creek.',[['Continue',closeCard]])
  }),true
 }
 if(inBH&&stage===16){
  return card('Charli','“You beat Grokthar and brought back my gatehouse timber ledgers? Come inside—I’m reopening the Sawmill Gatehouse as your hub and starting our Key Ledger right now! And if the Hushed are already heading over Broken Bridge, Grams and Grandy need Sawmill Creek’s waterwheel turning fast. Take my Ring of Keys—that sluice-house padlock is on my ledger, and it’ll open the old Tollhouse vault too.”','Charli reopens the Sawmill Gatehouse hub, starts the Key Ledger, and joins your roster! Earned: Charli’s Ring of Keys.',[['Accept Ring of Keys',()=>{nextChapter(17);toast('Earned · Charli’s Ring of Keys!',4.5)}]]),true
 }
 if(inBH&&stage===17){
  return card('Sawmill Creek Gate','Beyond this stone arch lies Sawmill Creek. A troll dam has stopped Grandy’s waterwheel and choked the mill race with rocks—and the spare gears are locked inside the sluice house.','Chapter 1 Part 1 Complete · Charli’s Ring of Keys is ready for Sawmill Creek!',[['Record the crossing',()=>nextChapter(18)]]),true
 }
 if(inBH&&stage>=18){
  return card('Sawmill Creek Boundary','Your progress, gear, Charli’s ledgers, and Ring of Keys are saved. Sawmill Creek is the next chapter area — explore Militia Grounds, Pour Farm, Hogback Road, and Broken Hills freely.',task(),[['Keep exploring',closeCard],['Save and title',home]]),true
 }
 return false
}
function chapterUpdate(dt){
 clock+=dt;cooldown-=dt;if((toastTime-=dt)<=0)$('feedback').textContent=''
 if(held&&s.chapter1.active!=='mel')attack()
 const onRoad=hogback(s),inBH=brokenHills(s),roadOrBH=onRoad||inBH,c=s.chapter1
 refresh(s,p)
 if(inBH)patrol(bhFoes,p,dt,clock)
 else if(onRoad)patrol(roadFoes,p,dt,clock)
 else{wander(dt,p);patrol(wild,p,dt,clock)}
 p.weaponId=s.gear.hand||'stick';p.armed=s.gear.hand==='cudgel';p.boots=s.gear.feet==='boots';p.apron=s.gear.chest==='apron';p.jerkin=s.gear.chest==='jerkin'
 p.shield=s.gear.offhand==='grandyShield'?.70:s.gear.offhand==='militiaBuckler'?.65:0
 p.meleeBonus=(s.gear.hands==='gloves'?.05:0)+(hasRing('band')?.06:0)+(hasRing('tollRing')?.12:0)+(s.gear.offhand==='militiaBuckler'?.04:0)+(s.secrets?.includes('watchman')?.10:0)
 const pending=p.swing&&!p.hit
 battle(dt,p,direction(),foes(),s.stats,s.level,impact)
 updateAttackTell(foes())
 if(pending&&p.hit){
  const a=smash(s,p)
  if(a){
   world.burst?.(a);sound(185,.2,.14,32,'sawtooth');shake=.16
   particles.push({x:a.x,z:a.z,t:.94,word:a.reward,col:'#ffde80'})
   save();toast(a.reward)
  }
 }
 if(!roadOrBH&&c.stage===3&&!c.foxDone){
  if(!c.foxCreeping){
   c.foxCreeping=true;c.foxCreepAt=Date.now();save()
   sound(520,.18,.03,620)
  }
  if(c.foxCreeping&&!c.foxAtBait&&Date.now()-(c.foxCreepAt||0)>=1600){
   c.foxAtBait=true;save()
   sound(680,.2,.04,880);toast('The fox is at Leslie’s scraps! Tap Drive off fox!',4)
  }
 }
 if(onRoad&&c.travisBrawl&&!c.travisFight1){
  const tr=roadFoes.find(o=>o.isTravis)
  if(tr&&tr.hp<=Math.round(tr.max*.25)){
   roadFoes=roadFoes.filter(o=>!o.isTravis)
   c.travisBrawl=false;c.travisFight1=true;c.travisFellAt=Date.now();advance(s,8);save()
   freeze=.12;shake=.32;sound(180,.35,.12,62,'triangle')
   card('Mel','“Honestly, Travis. Behind a birch?” Mel steps up with the wooden stool from beside the road sign—THWACK! Travis tumbles backward into the fern bank, groaning.','Travis: defeat 1 of 5 · The road south to the hanging caravan wagon is clear.',[['Continue',closeCard]])
  }
 }
 if(inBH&&c.stage===14&&!c.groktharDefeated){
  const gr=bhFoes.find(o=>o.isGrokthar)
  if(gr&&gr.hp>0&&gr.hp<=gr.max*.55&&gr.phase!==2){
   gr.phase=2
   const fMax=Math.round(95*[.7,1,1.35,1.75][s.level])
   bhFoes.push({...state(),x:gr.x-4.2,z:gr.z-2,id:4,wolf:false,isGrokthar:false,brute:false,max:fMax,hp:fMax,wake:true,home:{x:gr.x-4,z:gr.z},side:-1})
   bhFoes.push({...state(),x:gr.x+4.2,z:gr.z-2,id:5,wolf:false,isGrokthar:false,brute:false,max:fMax,hp:fMax,wake:true,home:{x:gr.x+4,z:gr.z},side:1})
   particles.push({x:gr.x,z:gr.z,t:1.1,word:"Grokthar's Fury!",col:'#ff6a33'})
   shake=.35;sound(140,.45,.12,68,'sawtooth')
   toast("Grokthar's Fury! Raider reinforcements!",4)
  }
  if(gr&&gr.hp<=0){
   c.groktharDefeated=true
   for(const rf of bhFoes){if(rf.id!==3){if(!c.bhFoes.includes(rf.id))c.bhFoes.push(rf.id);rf.hp=0}}
   s.cacheCoins=(s.cacheCoins||0)+10
   s.gear.hand='raiderCleaver'
   advance(s,15);save()
   freeze=.14;shake=.35;sound(220,.4,.1,75,'triangle')
   card('Grokthar, Goblin Raider','Grokthar drops his heavy notched war-cleaver and bolts into the rocks, his raiders scattering behind him. His crimson raid banner bears the mark of the Hushed—they paid him to find the Leach family box first, and a Hushed party is already heading west over Broken Bridge for the first key!','Mini-boss defeated · Earned: Grokthar’s Raider Cleaver (+125% dmg) + 10 copper · Recover Charli’s stolen timber ledgers!',[['Continue',closeCard]])
  }
 }
 const foePool=inBH?bhFoes:onRoad?roadFoes:wild
 const killList=inBH?c.bhFoes:onRoad?c.scouts:s.cleared
 for(const a of foePool)if(!a.isTravis&&!a.isGrokthar&&a.hp<=0&&!killList.includes(a.id)){
  killList.push(a.id);if(roadOrBH)s.cacheCoins=(s.cacheCoins||0)+2;save();toast((a.wolf?'Timberfang':'Goblin raider')+' defeated · +2 copper')
 }
 if(p.hp<=0){
  const respawn=inBH?brokenHillsSpawn:onRoad?roadSpawn:{x:-36,z:-49}
  return card('Safe at the roadside','You catch your breath and bind your wounds. Your gear, story and rewards are safe.',task(),[['Get up',()=>{p.hp=maxHP();Object.assign(p,state(),respawn);if(inBH)bhFoes=makeBHFoes(s);else if(onRoad)roadFoes=makeRoadFoes(s);save();closeCard()}]])
 }
 const newStop=roadOrBH?discoverRoad(s,p):discover(s,p)
 if(newStop){save();toast('Travel unlocked · '+newStop.name,3)}
 const ready=readyToUse(),door=onRoad?null:doorway(),optional=roadOrBH?null:side(),enemy=near(p,foes()),combat=danger()
 $('place').textContent=placeLabel()
 $('objective').textContent=combat&&enemy?(enemy.isGrokthar?'Grokthar, Goblin Raider':enemy.isTravis?'Travis the Ogre':enemy.wolf?'Timberfang':'Goblin raider')+' · Move clear of its attack':task()+' · '+Math.round(dist(p,goal()))+' m'
 {const sec=nearbySecret(),camp=onRoad&&dist(p,sideCache)<2.9&&!c.secret,wr=ready&&!isTalkVerb(verb()),wo=optional&&!optional.turnIn
 primary.textContent=sec?'Open secret':camp?'Search camp':wr?verb():door?door.isOpen?'Close':'Open':wo?'Inspect':'Use'
 primary.classList.toggle('gold',!!(sec||camp||wr||door||wo))}
 if(dbGuarding&&performance.now()<dbHoldEnd)guard(p,true,s.level)
 else if(dbGuarding)clearDodgeBlock(false)
 strikeButton.textContent=c.active==='mel'?'Bow':'Attack'
 $('actions').classList.toggle('duel',combat)
 talkButton.classList.toggle('gold',!!talkTarget())
 dodgeBlock.disabled=p.reuse>0&&p.guard<=0&&!dbGuarding
 dodgeBlock.classList.toggle('guarding',p.guard>0||dbGuarding)
 $('dial').style.transform='rotate('+rig.yaw+'rad)';$('bearing').hidden=false
 $('bearing').style.transform='rotate('+(rig.yaw+Math.atan2(goal().x-p.x,p.z-goal().z))+'rad)'
 $('life').style.width=clamp(p.hp/maxHP()*100,0,100)+'%'
}
function chapterOverlay(dt){
 function label(x,y,msg,col='#fff0bd',size=15){ctx.font='bold '+size+'px Georgia';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#171516';ctx.strokeText(msg,x,y);ctx.fillStyle=col;ctx.fillText(msg,x,y)}
 const g=goal(),pos=world.projection(g,2.1)
 if(pos[2]&&dist(p,g)<11)label(pos[0],pos[1],verb())
 if(hogback(s)&&!s.chapter1.secret&&dist(p,sideCache)<12){let [x,y,ok]=world.projection(sideCache,1.8);if(ok)label(x,y,'Hidden camp','#b7eab8')}
 if(brokenHills(s)&&dist(p,{x:-7.55,z:595.45})<16){let [x,y,ok]=world.projection({x:-7.55,z:595.45},s.chapter1.stage===16?3.25:2.65);if(ok)label(x,y,'Charli · Sawmill Gatehouse','#ffe49e',15)}
 for(const o of foes()){
  if(dist(p,o)>26)continue
  let [x,y,ok]=world.projection(o,o.isGrokthar?2.65:o.isTravis?2.85:1.95);if(!ok)continue
  const bw=o.isGrokthar||o.isTravis?68:46
  ctx.fillStyle='#251718';ctx.fillRect(x-bw/2,y-4,bw,7)
  ctx.fillStyle=o.isGrokthar?'#ff4c38':'#ed6641';ctx.fillRect(x-bw/2+1,y-3,(bw-2)*o.hp/o.max,5)
  if(o.isGrokthar)label(x,y-10,o.phase===2?'Grokthar (Enraged!)':'Grokthar, Goblin Raider','#ffd39c',13)
   else if(o.brute)label(x,y-10,'Goblin Raider Brute','#ffae8a',12)
   else if(o.alpha)label(x,y-10,'Timberfang Alpha','#c6e2ff',12)
  if(o.wind)label(x,y-(o.isGrokthar?24:12),o.isGrokthar?'Heavy Smash!':o.wolf?'Pounce':'Strike','#ffac76')
 }
 for(const f of particles){f.t-=dt;let[x,y]=world.projection(f,2.4+(.65-f.t));label(x,y,f.word,f.col,18)}
 particles=particles.filter(f=>f.t>0)
}
// Mobile 28: parchment adventure map for Hogback Road & Broken Hills (uniform scale, never stretched)
function paintZoneMap(map,key,stopsList,known,zoom,goal){
 const rect=map.getBoundingClientRect()
 const w=Math.max(40,rect.width||map.clientWidth||320),h=Math.max(40,rect.height||map.clientHeight||320)
 const ratio=Math.min(3,Math.max(2,devicePixelRatio||1))
 map.width=Math.round(w*ratio);map.height=Math.round(h*ratio)
 const g=map.getContext('2d')
 g.setTransform(ratio,0,0,ratio,0,0)
 const zn=zones[key]
 const pad=14
 const zw=zn.x1-zn.x0+28,zh=zn.z1-zn.z0+16
 const scale=Math.min((w-pad*2)/zw,(h-pad*2)/zh)*zoom
 const cx=(zn.x0+zn.x1)/2,cz=(zn.z0+zn.z1)/2
 const X=x=>w/2+(x-cx)*scale, Y=z=>h/2+(z-cz)*scale
 paintTerrainBase(g,w,h,[key],X,Y,scale,s)
 // gates (emerald dots) once the gate area is explored
 for(const gt of zn.gates){
  const gz=gt.edge==='z0'?zn.z0:zn.z1
  if(isRevealed(s,key,gt.x,gz+(gt.edge==='z0'?4:-4)))gateDot(g,X(gt.x),Y(gz))
 }
 if(goal&&isRevealed(s,key,goal.x,goal.z))objectiveRing(g,X(goal.x),Y(goal.z),performance.now())
 paintFog(g,s,[key],(x,z)=>[X(x),Y(z)],scale)
 // labels only for discovered landmarks, always on top & legible
 const placed=[]
 for(const t of stopsList){
  if(!isRevealed(s,key,t.x,t.z))continue // Mobile 28: labels only once the landmark is revealed
  const [u,v]=[X(t.x),Y(t.z)]
  g.fillStyle='#f4c553';g.strokeStyle='#3a2412';g.lineWidth=1.4
  g.beginPath();g.arc(u,v,4.5,0,7);g.fill();g.stroke()
  let ly=v-13
  const px=X(p.x),py=Y(p.z)
  const hitsPlayer=yy=>Math.abs(px-u)<60&&Math.abs(py-yy)<15
  if(placed.some(q=>Math.abs(q[0]-u)<70&&Math.abs(q[1]-ly)<16)||hitsPlayer(ly))ly=v+15
  for(let k=0;k<4&&(placed.some(q=>Math.abs(q[0]-u)<70&&Math.abs(q[1]-ly)<16)||hitsPlayer(ly));k++)ly+=16
  placed.push([u,ly])
  mapLabel(g,t.name,Math.max(50,Math.min(w-50,u)),ly,Math.max(10,Math.min(13,11*Math.max(.8,scale/3))))
 }
 for(const sec of SECRETS){
  if(sec.zone!==key||!(s.secrets||[]).includes(sec.id))continue
  mapLabel(g,sec.name.replace('’s','’s'),Math.max(60,Math.min(w-60,X(sec.x))),Y(sec.z)+18,10,'#ffe08a')
 }
 playerArrow(g,X(p.x),Y(p.z),rig.yaw,10)
 mapCompass(g,w-22,22)
 // parchment border vignette
 g.save();g.strokeStyle='rgba(90,58,26,.55)';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6);g.restore()
}
function roadMap(){
 const c=s.chapter1,known=c.seen||['gate'],locked=danger()
 ensureExplored(s)
 card('Hogback Road','Hogback Road · '+exploredPercent(s,'hogback')+'% explored · Secrets '+secretCount(s)+' / '+SECRETS.length,locked?'Leave combat before traveling.':'Winding mountain pass from Militia Grounds south to Broken Hills.',[])
 const box=$('card');box.classList.add('travel')
 const map=document.createElement('canvas');map.className='zonemap';box.insertBefore(map,box.querySelector('p'))
 let zoom=1
 const draw=()=>paintZoneMap(map,'hogback',roadStops,known,zoom,goal())
 draw();requestAnimationFrame(draw)
 const legend=document.createElement('div');legend.className='maplegend'
 legend.innerHTML='<span><i class="lg you"></i>You</span><span><i class="lg obj"></i>Objective</span><span><i class="lg sec">★</i>Secret</span><span><i class="lg gate"></i>Gate</span>'
 box.insertBefore(legend,box.querySelector('p'))
 const row=document.createElement('div');row.className='row'
 const zi=document.createElement('button');zi.textContent='Zoom +';zi.onclick=()=>{zoom=Math.min(2,zoom+.25);draw()}
 const zo=document.createElement('button');zo.textContent='Zoom -';zo.onclick=()=>{zoom=Math.max(1,zoom-.25);draw()}
 row.append(zo,zi);box.append(row)
 const list=document.createElement('div');list.className='travel-stops';list.setAttribute('aria-label','Fast-travel stops')
 for(const st of roadStops){
  if(!known.includes(st.id))continue
  const b=document.createElement('button');b.className='travel-stop';b.dataset.stop=st.id;b.disabled=locked
  b.innerHTML='<strong>'+st.name+'</strong><small>'+Math.round(dist(st,p))+' m · Travel →</small>'
  b.onclick=()=>{Object.assign(p,state(),{x:st.x,z:st.z});s.pos={x:p.x,z:p.z};particles=[];shake=freeze=0;closeCard();save();sound(490,.32,.045,850);toast('Traveled to '+st.name,3)}
  list.append(b)
 }
 const backBtn=document.createElement('button');backBtn.className='travel-stop zone-jump';backBtn.disabled=locked
 backBtn.innerHTML='<strong>Militia Grounds</strong><small>Return north · Travel →</small>'
 backBtn.onclick=()=>{c.zone='farm';c.atFarm=true;c.roadReturn={x:p.x,z:p.z};Object.assign(p,state(),{x:21,z:208});s.pos={x:p.x,z:p.z};save();closeCard();crossing('yard').then(()=>toast('Traveled to Militia Grounds',3))}
 list.append(backBtn)
 if(brokenHillsUnlocked()){
  const bhBtn=document.createElement('button');bhBtn.className='travel-stop zone-jump';bhBtn.disabled=locked
  bhBtn.innerHTML='<strong>Broken Hills</strong><small>South gate · Travel →</small>'
  bhBtn.onclick=()=>{c.zone='brokenhills';c.atFarm=false;Object.assign(p,state(),brokenHillsSpawn);s.pos={x:p.x,z:p.z};save();closeCard();crossing('brokenhills').then(()=>toast('Traveled to Broken Hills',3))}
  list.append(bhBtn)
 }
 box.append(list)
 const close=document.createElement('button');close.textContent='Close map';close.onclick=closeCard;box.append(close)
}
function bhMap(){
 const c=s.chapter1,known=c.bhSeen||['bhGate'],locked=danger()
 ensureExplored(s)
 card('Broken Hills','Broken Hills · '+exploredPercent(s,'brokenhills')+'% explored · Secrets '+secretCount(s)+' / '+SECRETS.length,locked?'Leave combat before traveling.':'Grokthar’s Goblin Raid Camp and the south road to Sawmill Creek.',[])
 const box=$('card');box.classList.add('travel')
 const map=document.createElement('canvas');map.className='zonemap';box.insertBefore(map,box.querySelector('p'))
 let zoom=1
 const draw=()=>paintZoneMap(map,'brokenhills',bhStops,known,zoom,goal())
 draw();requestAnimationFrame(draw)
 const legend=document.createElement('div');legend.className='maplegend'
 legend.innerHTML='<span><i class="lg you"></i>You</span><span><i class="lg obj"></i>Objective</span><span><i class="lg sec">★</i>Secret</span><span><i class="lg gate"></i>Gate</span>'
 box.insertBefore(legend,box.querySelector('p'))
 const row=document.createElement('div');row.className='row'
 const zi=document.createElement('button');zi.textContent='Zoom +';zi.onclick=()=>{zoom=Math.min(2,zoom+.25);draw()}
 const zo=document.createElement('button');zo.textContent='Zoom -';zo.onclick=()=>{zoom=Math.max(1,zoom-.25);draw()}
 row.append(zo,zi);box.append(row)
 const list=document.createElement('div');list.className='travel-stops';list.setAttribute('aria-label','Fast-travel stops')
 for(const st of bhStops){
  if(!known.includes(st.id))continue
  const b=document.createElement('button');b.className='travel-stop';b.dataset.stop=st.id;b.disabled=locked
  b.innerHTML='<strong>'+st.name+'</strong><small>'+Math.round(dist(st,p))+' m · Travel →</small>'
  b.onclick=()=>{Object.assign(p,state(),{x:st.x,z:st.z});s.pos={x:p.x,z:p.z};particles=[];shake=freeze=0;closeCard();save();sound(490,.32,.045,850);toast('Traveled to '+st.name,3)}
  list.append(b)
 }
 const backBtn=document.createElement('button');backBtn.className='travel-stop zone-jump';backBtn.disabled=locked
 backBtn.innerHTML='<strong>Hogback Road</strong><small>Return north · Travel →</small>'
 backBtn.onclick=()=>{c.zone='hogback';c.atFarm=false;Object.assign(p,state(),{x:12,z:433.5});s.pos={x:p.x,z:p.z};save();closeCard();crossing('hogback').then(()=>toast('Traveled to Hogback Road',3))}
 list.append(backBtn)
 box.append(list)
 const close=document.createElement('button');close.textContent='Close map';close.onclick=closeCard;box.append(close)
}
// Mobile 25: zone swaps happen ONLY by walking out through a marked road gate — zero bounce-back!
let gateArm=null,gateCooldown=0,fogSaveTimer=0,fogDirty=false
function placeLabel(){
 const key=world?.key||area(p)
 if(key==='brokenhills')return 'Broken Hills'
 if(key==='hogback')return 'Hogback Road'
 if(key==='yard')return 'Militia Grounds'
 const r=region(p.x,p.z)
 return r==='Hogback Road'?'Pour Farm':r
}
function roadUnlocked(){return inChapter(s)&&!!s.chapter1&&(s.chapter1.stage>=5||!!s.chapter1.roadEntered)}
function brokenHillsUnlocked(){return inChapter(s)&&!!s.chapter1&&(s.chapter1.stage>=11||!!s.chapter1.rescued||!!s.chapter1.bhEntered)}
function checkGates(dt){
 gateCooldown=Math.max(0,gateCooldown-dt)
 const key=world.key
 perimeterState.hogbackOpen=roadUnlocked()||key==='hogback'
 perimeterState.brokenHillsOpen=brokenHillsUnlocked()||key==='brokenhills'
 if(gateCooldown>0||p.perform)return
 if(key==='yard'&&!perimeterState.hogbackOpen&&Math.abs(p.x-21)<4.4&&p.z>213.6&&Date.now()-(window.__gateNoteAt||0)>3500){
  window.__gateNoteAt=Date.now()
  toast(s.step===21?'Tap Depart at the south gate to begin Chapter 1 at Pour Farm.':'Hogback Road opens after you help Mel finish her chicken coop at Pour Farm.',3.5)
 }
 if(key==='yard'&&perimeterState.hogbackOpen&&Math.abs(p.x-21)<4.2&&p.z>215.15){
  if(inChapter(s)){
   if(s.chapter1.stage===5)advance(s,6)
   s.chapter1.zone='hogback';s.chapter1.atFarm=false;s.chapter1.roadEntered=true
  }
  Object.assign(p,state(),roadSpawn);s.pos={x:p.x,z:p.z}
  gateCooldown=1.6;save();crossing('hogback');return
 }
 if(key==='hogback'&&Math.abs(p.x)<4.4&&p.z<241.8){
  if(inChapter(s)){s.chapter1.zone='farm';s.chapter1.atFarm=true}
  Object.assign(p,state(),{x:21,z:209.5});s.pos={x:p.x,z:p.z}
  gateCooldown=1.6;save();crossing('yard');return
 }
 if(key==='hogback'&&perimeterState.brokenHillsOpen&&Math.abs(p.x-12)<4.4&&p.z>440.15){
  if(inChapter(s)){
   if(s.chapter1.stage===11)s.chapter1.stage=12
   if(s.chapter1.stage===12)advance(s,13)
   s.chapter1.zone='brokenhills';s.chapter1.atFarm=false;s.chapter1.bhEntered=true
  }
  Object.assign(p,state(),brokenHillsSpawn);s.pos={x:p.x,z:p.z}
  gateCooldown=1.6;save();crossing('brokenhills');return
 }
 if(key==='brokenhills'&&Math.abs(p.x)<4.4&&p.z<471.8){
  if(inChapter(s)){s.chapter1.zone='hogback';s.chapter1.atFarm=false}
  Object.assign(p,state(),{x:12,z:433.5});s.pos={x:p.x,z:p.z}
  gateCooldown=1.6;save();crossing('hogback');return
 }
}
function trackFog(dt){
 const key=world.key
 if(revealAround(s,key,p.x,p.z))fogDirty=true
 fogSaveTimer+=dt
 if(fogDirty&&fogSaveTimer>2.5){fogDirty=false;fogSaveTimer=0;save()}
}
let still=null,stillW,stillH,prev=performance.now()
function frame(now){
 const dt=clamp((now-prev)*.001,0,.05);prev=now
 if(playing&&world&&!loading&&world.key!==area(p)&&(!paused()||inChapter(s)))crossing()
 if(playing&&world&&!loading){
  if(paused()&&still===p&&stillW===innerWidth&&stillH===innerHeight){
   requestAnimationFrame(frame);return
  }
  still=paused()?p:null;stillW=innerWidth;stillH=innerHeight
  let delta=paused()?0:dt
  if(freeze>0){freeze-=dt;delta=0}
  if(delta){update(delta);if(playing&&world&&!loading){checkGates(delta);trackFog(delta)}}
  shake=Math.max(0,shake-dt*3)
  try{world.render(p,s,s.step<4?[]:foes(),delta,shake,bearing())}catch(err){
   console.error(err);home();window.__showErrorToast?.('Rendering stopped. Retry or switch graphics modes below.')
  }
  if(playing)overlay(delta)
 }
 requestAnimationFrame(frame)
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();playing=false;home();window.__showErrorToast?.('Graphics paused. Reload this page to resume from your last objective.')})
home();requestAnimationFrame(frame)
// Test/debug access for automated phone-size verification (read-only helpers).
window.__7k={melUnlocked,caches,smash,get s(){return s},get p(){return p},get world(){return world},get playing(){return playing},get foes(){return foes()},get practiceMode(){return practiceMode},get dollPreviewActive(){return dollPreviewActive},get dollYaw(){return dollYaw},setDollYaw:(y)=>{dollYaw=y},jumpToScene,returnToMainSave,equipFromBag,unequipSlot,rig,move,free,zones,exploredPercent,revealAround,perimeterState,SECRETS,openSecret,nearbySecret,openMap,showGear:()=>$('pack').click(),attack,guard,crossing,save}
if((params.get('region')==='hogback'&&saved?.chapter1?.stage>=6&&!lightMode)||(params.get('region')==='chapter1'&&saved?.chapter1))start(structuredClone(saved))
