import {inChapter,hogback,chapterGoal,advance,migrate,roadSpawn,roadStops,discoverRoad,foxBaitSpot,foxCoverSpot} from './chapter1-progress.js'
import { farmArrival } from './farm/approach.js?v=24'
import {sequence,particles as drawMotion} from './motion.js'
function expression(name,line){
 const index={
  Aaron:/Funny thing|passed/.test(line)?0:/stick|red paint/.test(line)?1:2,
  Mel:/Murphy|dance|packing pie/.test(line)?1:/quiet|Seven keys|well|roof/.test(line)?2:0,
  Leslie:/laughs|hens/.test(line)?0:/burn/.test(line)?1:2,
  Ed:/liked you/.test(line)?0:/fine rail|Roots|Loose ash|path by/.test(line)?2:1
 }[name]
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
import {caches,restore,refresh,nearby,smash} from './loot.js'
import {quests,area,titles,encounter,collect,localGoal} from './regions.js'
import {evidence,chimes,correct} from './mystery.js'
import {rig,folk,wander,packs,patrol} from './life.js'
const params=new URLSearchParams(location.search)
const lightMode=params.get('mode')==='light'
const farmVisit=params.get('visit')==='farm'
const loadGraphics=key=>key==='hogback'?import('./hogback-view.js').then(m=>({create:m.createRoad})):lightMode?import('./lite.js'):import('./view.js')
let wild=[],roadFoes=[]
const foes=()=>hogback(s)?roadFoes.filter(a=>a.hp>0&&dist(a,p)<36):s.step===15?enemies:s.step<4?spar:wild.filter(a=>a.hp>0&&dist(a,p)<36)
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
import {stops,discover,destination,atlas} from './travel.js'
import {safePosition,spots,region,free,move,routes,dist,clamp,height,zones,zoneOf,perimeterState} from './land.js'
import {ensureExplored,revealAround,exploredPercent,paintFog} from './fog.js'
import {wave,state,battle,roll,strike,guard,near} from './combat.js'
const $=id=>document.getElementById(id),canvas=$('world'),fx=$('fx'),ctx=fx.getContext('2d')
const sources={faceaaron:'art/faceaaron.webp',faceed:'art/faceed.webp',facemel:'art/facemel.webp'}
const statNames=['Might','Aim','Arcana','Vigor','Guard','Swiftness']
const effects=['Melee damage','Critical hits and future bow damage','Spell power once you learn magic','Maximum health','Damage resistance','Movement speed']
let stats=[4,2,1,4,2,3],saveKey=farmVisit?'leach.farm-visit.1':'leach.explore.1',saved,saveOK=true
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
const maxHP=()=>100+(s.gear.head==='cap'?5:0)+(s.gear.legs==='pants'?4:0)+(s.gear.neck==='locket'?8:0)+(hasRing('copperRing')?4:0)+(s.gear.pin==='watch'?12:0)+12*(s.stats[3]-1)
const foeHP=()=>Math.round(72*[.7,1,1.4,1.8][s.level])
const foeDamage=()=>Math.round(18*[.7,1,1.3,1.6][s.level]*(1-.008*s.stats[4]))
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
 const stage=inChapter(data)?'Ch.1 · Stage '+(data.chapter1?.stage??0)+' / 12':'Prologue · Step '+(data.step??0)+' / 22'
 return {zone,diff,stage,time:formatSavedAt(data.savedAt)}
}
async function loadState(data){
 if(!data||loading)return
 closeCard()
 const nextData=JSON.parse(JSON.stringify(data))
 nextData.trails??={yard:{ids:[]},farm:{ids:[]}}
 loadGear(nextData)
 migrate(nextData)
 ensureExplored(nextData)
 s=nextData
 restore(s);s.clues??=[];s.cleared??=[];wild=packs(s);roadFoes=makeRoadFoes(s)
 const pos=safePosition(s.pos)||{x:0,z:160}
 p={...state(),...pos,hp:inChapter(s)&&Number.isFinite(s.chapter1HP)?clamp(s.chapter1HP,1,maxHP()):maxHP()}
 const targetKey=area(p)
 save()
 if(!world||world.key!==targetKey){
  await crossing(targetKey)
 }else{
  for(const d of world.doors){
   const open=!!(s.pos&&d.isHeroInside(s.pos.x,s.pos.z)||d.i===2&&s.pried)
   if(open!==d.isOpen)d.toggle()
  }
  if(targetKey==='hogback'){rig.yaw=Math.PI;rig.zoom=.9;p.dir=0}
  world.render(p,s,[],0,0,bearing())
 }
 $('who').textContent=s.name
 $('hud').classList.toggle('raised',!!s.raised)
 $('objective').textContent=task()
 toast('Loaded · '+titles[targetKey],2.5)
}
function buildJumpPreset(id){
 const base={
  name:s?.name||'Travis',hero:s?.hero||'male',level:s?.level??1,
  stats:s?.stats?.length===6?[...s.stats]:[4,2,1,4,2,3],
  raised:!!s?.raised,valley:2,
  gear:{weapon:'stick'},owned:['stick'],
  trails:{yard:{ids:[]},farm:{ids:[]}},clues:[],cleared:[]
 }
 if(id==='yard')return {...base,step:0,day:0,pos:{x:0,z:160},visited:['yard']}
 if(id==='explore-yard')return {...base,step:4,day:0,pos:{x:-10,z:106},visited:['yard']}
 if(id==='explore-farm')return {
  ...base,step:22,day:3,pried:true,pos:{x:-10,z:86},visited:['yard','farm'],
  chapter1:{stage:0,mel:false,rescued:false,loot:false,secret:false,scouts:[],seen:['gate'],roadEntered:false,foxCreeping:false,foxAtBait:false}
 }
 if(id==='explore-hogback')return {
  ...base,step:22,day:3,pried:true,pie:true,pos:{x:0,z:247.5},visited:['yard','farm','hogback'],
  chapter1:{stage:6,mel:true,rescued:false,loot:false,secret:false,scouts:[],seen:['gate'],roadEntered:true,travisFight1:false,travisBrawl:false,active:null}
 }
 if(id==='coop')return {
  ...base,step:22,day:3,pried:true,pos:{x:-29.5,z:-40.5},visited:['yard','farm'],
  chapter1:{stage:0,mel:false,rescued:false,loot:false,secret:false,scouts:[],seen:['gate'],roadEntered:false,foxCreeping:false,foxAtBait:false}
 }
 if(id==='birch')return {
  ...base,step:22,day:3,pried:true,pie:true,pos:{x:0.4,z:261},visited:['yard','farm','hogback'],
  chapter1:{stage:7,mel:true,rescued:false,loot:false,secret:false,scouts:[],seen:['gate','post'],roadEntered:true,travisFight1:false,travisBrawl:false,active:null}
 }
 if(id==='wagon')return {
  ...base,step:22,day:3,pried:true,pie:true,pos:{x:-3.8,z:289.2},visited:['yard','farm','hogback'],
  chapter1:{stage:7,mel:true,rescued:false,loot:false,secret:false,scouts:[0],seen:['gate','post','cart'],roadEntered:true,travisFight1:true,travisBrawl:false,wagonBraced:false,wagonMisses:0,active:null}
 }
 return {
  ...base,step:22,day:3,pried:true,pie:true,pos:{x:10.5,z:312},visited:['yard','farm','hogback'],
  chapter1:{stage:10,mel:true,rescued:true,loot:false,secret:false,scouts:[0],seen:['gate','post','cart'],roadEntered:true,travisFight1:true,travisBrawl:false,active:null}
 }
}
async function jumpToScene(id,label){
 if(loading)return
 const preset=buildJumpPreset(id)
 trialHits=0;spar=wave(60)
 await loadState(preset)
 if(id==='birch'){rig.yaw=Math.PI;rig.zoom=.9;p.dir=0}
 else if(id==='wagon'){rig.yaw=Math.PI*.82;rig.zoom=.9;p.dir=-.6}
 else if(id==='scouts'){rig.yaw=Math.PI;rig.zoom=.9;p.dir=.3}
 else if(id==='coop'){rig.yaw=-Math.PI/2;rig.zoom=.76;p.dir=Math.PI/2}
 else if(id==='explore-yard'){rig.yaw=0;rig.zoom=.62;p.dir=Math.PI}
 else if(id==='explore-farm'){rig.yaw=Math.PI;rig.zoom=.62;p.dir=0}
 else if(id==='explore-hogback'){rig.yaw=0;rig.zoom=.8;p.dir=Math.PI}
 else{rig.yaw=0;rig.zoom=.76;p.dir=Math.PI}
 world?.render(p,s,s.step<4?[]:foes(),0,0,bearing())
 toast('Jumped · '+label,2.5)
}
function sceneJumpMenu(){
 if(p?.perform)return
 card('Scene Jump · Test only','Testing shortcut: pick any scene or free-roam area to try it right away.','Test only · Jump straight to any scene or free-roam area. Manual save slots stay untouched.',[['Back to pause',pause],['Resume',closeCard]])
 const box=$('card');box.classList.add('jumps')
 const list=document.createElement('div');list.className='jump-list'
 const presets=[
  ['explore-yard','Explore · Militia Grounds (Yard Gate)','Free-roam the fenced Militia Grounds from the north gate to Pour Farm'],
  ['explore-farm','Explore · Pour Farm (Farm Gate)','Free-roam Pour Farm inside its fences, hedges & cliffs from the south gate'],
  ['explore-hogback','Explore · Hogback Road (Road Gate)','Free-roam Hogback Road between its cliff walls from the north road gate'],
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
 $('passnote').textContent=key==='hogback'?'Chapter 1 · The Bridge That Fell. Your equipment, coins and progress travel with you.':key==='yard'?'Look for the shields along the old watch route.':'Pour Farm · Home Hollows.'
 $('loadbar').value=0
 try{
  const {create}=await loadGraphics(key)
  await new Promise(resolve=>setTimeout(resolve,50))
  const readable=new Promise(resolve=>setTimeout(resolve,380))
  const next=await create(canvas,s.hero,(i,n)=>$('loadbar').value=i/n,key,world.renderer)
  await readable
  world.unload(next.names)
  world=next
  if(key==='farm'&&s.pried&&world.doors[2]&&!world.doors[2].isOpen)world.doors[2].toggle()
  if(key==='hogback'){roadFoes=makeRoadFoes(s);rig.yaw=Math.PI;rig.zoom=.9;p.dir=0}
  else if(key==='farm'&&inChapter(s)&&s.chapter1?.stage===0){rig.yaw=-Math.PI/2;rig.zoom=.76;p.dir=Math.PI/2}
  else{rig.zoom=.76}
  particles=[];shake=freeze=0
  world.render(p,s,[],0,0,bearing())
  $('objective').textContent=task()
  toast(key==='hogback'?'Hogback Road · Chapter 1':titles[key]+(quests[key]?' · '+quests[key].title+' in Tasks':''),3)
  screen.classList.add('fade-out')
  await new Promise(resolve=>setTimeout(resolve,260))
 }catch(e){
  console.error(e);world=null;home()
  window.__showErrorToast?.('Couldn’t load '+titles[key]+'. Your crossing is saved. Tap Continue to retry.')
 }finally{screen.hidden=true;screen.classList.remove('fade-out');loading=false}
}
async function start(data){
 if(loading)return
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
  if(!world||loadedHero!==data.hero||world.key!==key){
   const {create}=await loadGraphics(key)
   const next=await create(canvas,data.hero,(i,n)=>{button.textContent=titles[key]+' · '+Math.round(i/n*100)+'%';$('loadbar').value=i/n},key,world?.renderer)
   world?.unload(next.names);world=next
   loadedHero=data.hero
  }
  s=data;playing=true;$('cover').hidden=true;$('hud').hidden=false;$('who').textContent=s.name
  $('hud').classList.toggle('raised',!!s.raised)
  restore(s);s.clues??=[];s.cleared??=[];wild=packs(s);roadFoes=makeRoadFoes(s)
  if(!s.visited?.includes("yard")&&s.step>=4)(s.visited??=[]).push("yard")
  rig.yaw=key==='hogback'?Math.PI:0;rig.zoom=key==='hogback'?.9:.76
  for(const d of world.doors){
   const open=!!(s.pos&&d.isHeroInside(s.pos.x,s.pos.z)||d.i===2&&s.pried)
   if(open!==d.isOpen)d.toggle()
  }
  let pos=safePosition(s.pos)||{x:0,z:160}
  if(farmVisit&&dist(pos,farmArrival)<1)rig.yaw=Math.atan2(14,25)
  p={...state(),...pos,hp:inChapter(s)&&Number.isFinite(s.chapter1HP)?clamp(s.chapter1HP,1,maxHP()):maxHP()};if(key==='hogback')p.dir=0;else if(inChapter(s)&&s.chapter1.stage===0){rig.yaw=-Math.PI/2;p.dir=Math.PI/2}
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
function closeCard(){outside=null;$('card').classList.remove('travel');$('veil').hidden=true;release()}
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
 if(!danger())save()
 card('At rest',task(),saveOK?'Autosave runs at each objective, or use Save & Load for manual slots.':'Storage unavailable. Progress lasts until this tab closes.',[['Resume',closeCard],['Save & Load',saveLoadMenu],['Scene Jump',sceneJumpMenu],['Face north',()=>{rig.yaw=0;rig.zoom=.76;closeCard()}],[s.raised?'Lower controls':'Raise controls',()=>{s.raised=!s.raised;$('hud').classList.toggle('raised',s.raised);save();closeCard()}],['Task book',tasks],[muted?'Sound on':'Mute',()=>{muted=!muted;pause()}],['Title',home]])
}
$('compass').onclick=()=>{rig.yaw=0;toast('Facing north',1)}
$('pause').onclick=pause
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
// ---- Mobile 24: Bag + Equipment side by side, drag-to-equip, live comparison ----
const gearFx={
 cap:{hp:5},pants:{hp:4},locket:{hp:8},copperRing:{hp:4},watch:{hp:12},
 gloves:{melee:5},band:{melee:6},cudgel:{weapon:45},apron:{resist:15},boots:{speed:10}
}
const fxNames={hp:'max HP',melee:'melee damage',weapon:'weapon damage',resist:'damage taken',speed:'walk speed'}
const starters={chest:'plain',feet:'shoes',hand:'stick',pin:'none'}
let bagSel=null // {kind:'bag',id} | {kind:'worn',slot}
const slotsForItem=id=>Object.keys(slots).filter(k=>slots[k][1].includes(id))
const isRing=id=>id==='band'||id==='copperRing'
function bestSlot(id){
 const c=slotsForItem(id)
 if(!c.length)return null
 if(isRing(id))return c.find(k=>!s.gear[k])||c[0]
 return c[0]
}
function spareGear(){
 const out=new Map()
 for(const slot of Object.keys(slots))for(const id of options(s,slot))if(s.gear[slot]!==id&&!out.has(id))out.set(id,slot)
 // a ring worn in one ring slot is still spare for the other ring slot only if a copy exists; single items are unique
 return out
}
function fmtDelta(key,d){
 const pct=key!=='hp'
 const good=key==='resist'?d>0:d>0
 const v=(d>0?'+':'−')+Math.abs(d)+(pct?'%':'')
 return {text:v+' '+(key==='resist'?'less damage taken':fxNames[key]),cls:good?'up':'down'}
}
function compareHTML(id,slot){
 const cur=s.gear[slot],curReal=cur&&cur!=='none'?cur:null
 const curName=curReal?equipment[curReal][0]:(starters[slot]&&slot!=='pin'?equipment[starters[slot]][0]:'Empty')
 const a=gearFx[id]||{},b=gearFx[curReal]||{}
 const keys=[...new Set([...Object.keys(a),...Object.keys(b)])]
 let lines=''
 if(curReal===id)lines='<div class="cmp same">Currently worn</div>'
 else if(!keys.length)lines='<div class="cmp same">Same · no stat change</div>'
 else for(const k of keys){
  let d=(a[k]||0)-(b[k]||0)
  if(k==='resist'){ /* higher resist = less damage taken = better */ }
  if(!d){lines+='<div class="cmp same">Same '+fxNames[k]+'</div>';continue}
  const f=fmtDelta(k,d)
  lines+='<div class="cmp '+f.cls+'">'+f.text+(!curReal?' <small>(empty slot)</small>':'')+'</div>'
 }
 return '<div class="cmphd">Compare · '+slots[slot][0]+'</div>'+
  '<div class="cmprow"><div class="cmpside"><small>Bag</small><div class="cmpart">'+gearArt(id)+'</div><b>'+equipment[id][0]+'</b><i>'+equipment[id][1]+'</i></div>'+
  '<div class="cmpdelta">'+lines+'</div>'+
  '<div class="cmpside"><small>Equipped</small><div class="cmpart">'+(curReal?gearArt(curReal):'<span class="cmpempty">—</span>')+'</div><b>'+curName+'</b><i>'+(curReal?equipment[curReal][1]:'Nothing in this slot')+'</i></div></div>'
}
function wornCompareHTML(slot){
 const cur=s.gear[slot],curReal=cur&&cur!=='none'?cur:null
 if(!curReal)return '<div class="cmphd">Compare · '+slots[slot][0]+'</div><div class="cmp same">This slot is empty. Drag a '+slots[slot][0]+' item here from the bag.</div>'
 return '<div class="cmphd">Worn · '+slots[slot][0]+'</div><div class="cmprow"><div class="cmpside"><div class="cmpart">'+gearArt(curReal)+'</div><b>'+equipment[curReal][0]+'</b><i>'+equipment[curReal][1]+'</i></div></div>'
}
function equipFromBag(id,slot){
 slot=slot||bestSlot(id)
 if(!slot||!slotsForItem(id).includes(slot)){toast('That doesn’t fit there.');return false}
 if(!wear(s,slot,id))return false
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
function journal(showGear=false){
 showGear=showGear===true
 const n=s.step,items=[]
 for(const [key,[name,,power]] of Object.entries(supplies)){
  if(s[key])items.push([key,name,'× '+Number(s[key]),()=>healing(key)])
 }
 if(n>=4)items.push(['log','Threat Log',(s.cleared.length+(n>=16?3:0))+' defeated',tasks])
 if(n===7||n===13)items.push(['well_water_bucket','Water','Quest'])
 if(n===11)items.push(['tree_stump_logs','Rails','Repair'])
 if(n>=17||s.cleared.length||s.broken.length)items.push(['coins','Copper','× '+(s.cacheCoins+s.cleared.length*2+(n>=17?4:0))])
 if(n===18&&!s.pried)items.push(['rail','Split rail','Pry tool'])
 if(n>=19)items.push(['shovel','Shovel','Digging'])
 if(inChapter(s)&&s.chapter1.mel)items.push(['melBow','Mel’s Ranger’s Bow','Call-in · ranged'])
 if(inChapter(s)&&s.chapter1.rescued)items.push(['log','Caravan guard','Recruited',tasks])
 if(n===20||inChapter(s))items.push(['storage_chest','Leach box','Map & letter'])
 const spare=spareGear()
 card('Backpack · Gear','','',[['Close bag',closeCard]])
 outside=closeCard
 const box=$('card')
 box.classList.add('bag','gearpack')
 const deck=document.createElement('div');deck.className='gearlayout'
 const eq=document.createElement('section');eq.className='eqpanel';eq.dataset.panel='equipped'
 eq.innerHTML='<h3>Equipped</h3>'
 const eqGrid=document.createElement('div');eqGrid.className='eqgrid'
 for(const slot of Object.keys(slots)){
  const id=s.gear[slot],real=id&&id!=='none'?id:null
  const b=document.createElement('button')
  b.className='eqslot '+slot;b.dataset.slot=slot
  b.innerHTML='<small>'+slots[slot][0]+'</small>'+(real?gearArt(real):'<span class="eqempty">—</span>')+'<span>'+(real?equipment[real][0]:'Empty')+'</span>'
  if(bagSel?.kind==='worn'&&bagSel.slot===slot)b.classList.add('sel')
  b.onclick=()=>{if(b.dataset.dragged){delete b.dataset.dragged;return}bagSel={kind:'worn',slot};journal(showGear)}
  b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!gearDrag){showCompare({kind:'worn',slot})}}
  if(real&&!['plain','shoes','stick'].includes(real))enableDrag(b,{kind:'worn',slot,id:real})
  eqGrid.append(b)
 }
 eq.append(eqGrid)
 const cmp=document.createElement('section');cmp.className='cmppanel';cmp.id='cmppanel'
 const cmpBody=document.createElement('div');cmpBody.className='cmpbody';cmp.append(cmpBody)
 const bag=document.createElement('section');bag.className='bagpanel';bag.dataset.panel='bag'
 bag.innerHTML='<h3>Bag</h3>'
 const grid=document.createElement('div');grid.className='baggrid'
 for(const [id,slot] of spare){
  const b=document.createElement('button')
  b.className='baggear';b.dataset.gear=id
  b.innerHTML=gearArt(id)+'<span>'+equipment[id][0]+'</span><b>'+slotsForItem(id).map(k=>slots[k][0]).join(' / ')+'</b>'
  if(bagSel?.kind==='bag'&&bagSel.id===id)b.classList.add('sel')
  b.onclick=()=>{if(b.dataset.dragged){delete b.dataset.dragged;return}bagSel={kind:'bag',id};journal(showGear)}
  b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!gearDrag)showCompare({kind:'bag',id})}
  enableDrag(b,{kind:'bag',id})
  grid.append(b)
 }
 if(!spare.size){const e=document.createElement('div');e.className='bagnone';e.textContent='No spare gear yet.';grid.append(e)}
 if(items.length){
  const h=document.createElement('h4');h.textContent='Supplies & items';grid.append(h)
  for(const [key,name,desc,act] of items){
   const b=document.createElement('button')
   b.className='bagitem';b.innerHTML=icon(key)+'<span>'+name+'</span><b>'+desc+'</b>'
   b.setAttribute('aria-label',name+' · '+desc)
   b.onclick=act||(()=>{
    const detail={coins:'Copper from caches and defeated enemies.',well_water_bucket:'Carry this to the barn to put out the fire.',tree_stump_logs:'Use these to mend the pasture fence.',rail:'Use this to pry open the tool shed.',shovel:'Dig in the ash grove beyond the well.',storage_chest:'The keepers’ letter points to Mel at Pour Farm.',melBow:'Mel carries her own bow. Call on her when a high shot or snag needs a steady hand.'}
    card(name,detail[key]||'',desc,[['Back to bag',()=>journal(showGear)],['Done',closeCard]])
    outside=closeCard
   })
   grid.append(b)
  }
 }
 bag.append(grid)
 const acts=document.createElement('div');acts.className='gearacts'
 deck.append(eq,cmp,bag)
 box.insertBefore(deck,box.querySelector(':scope > button:last-of-type'))
 cmp.append(acts)
 if(s.chapter1?.mel){
  const strip=document.createElement('div')
  strip.className='companion-strip'
  strip.innerHTML='<img src="art/facemel.webp" alt="Mel"><div><strong>Companion Call-In · Mel’s Ranger’s Bow</strong>Mel carries her own bow. It is not hero gear.</div>'
  box.insertBefore(strip,box.querySelector(':scope > button:last-of-type'))
 }
 renderCompare();renderActs()
 function showCompare(sel){const c=$('cmppanel');if(!c)return;(c.querySelector('.cmpbody')||c).innerHTML=compareFor(sel)}
 function compareFor(sel){
  if(!sel)return '<div class="cmphd">Compare</div><div class="cmp same">Tap or drag a gear item in the bag to compare it with what you have on.</div>'
  if(sel.kind==='worn')return wornCompareHTML(sel.slot)
  if(!spare.has(sel.id)&&!Object.values(s.gear).includes(sel.id))return compareFor(null)
  return compareHTML(sel.id,bestSlot(sel.id))
 }
 function renderCompare(){showCompare(bagSel)}
 function renderActs(){
  acts.replaceChildren()
  const mk=(label,fn,gold)=>{const b=document.createElement('button');b.textContent=label;if(gold)b.className='gold';b.onclick=()=>{fn()};acts.append(b)}
  if(bagSel?.kind==='bag'&&spare.has(bagSel.id)){
   const id=bagSel.id
   if(isRing(id)){for(const k of slotsForItem(id))mk('Equip · '+slots[k][0]+(s.gear[k]?' (swap)':''),()=>{equipFromBag(id,k);journal(showGear)},true)}
   else mk('Equip',()=>{equipFromBag(id);journal(showGear)},true)
  }else if(bagSel?.kind==='worn'){
   const cur=s.gear[bagSel.slot]
   if(cur&&cur!=='none'&&!['plain','shoes','stick'].includes(cur))mk('Unequip '+equipment[cur][0],()=>{unequipSlot(bagSel.slot);journal(showGear)})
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
   if(c)(c.querySelector('.cmpbody')||c).innerHTML=info.kind==='bag'?compareHTML(info.id,bestSlot(info.id)):wornCompareHTML(info.slot)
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
   else toast('Drop it on the '+slotsForItem(info.id).map(k=>slots[k][0]).join(' / ')+' slot to equip.',2)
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
   const t=document.createElement('em');t.className='droptag';t.textContent='Drop to equip';el.append(t)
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
  if(fresh){Object.assign(p,state(),s.pos);rig.yaw=-Math.PI/2;p.dir=Math.PI/2;save();if(world.key!=='farm'){crossing('farm')}}
  $('hud').hidden=false;$('objective').textContent=task()
  if(fresh||!s.chapter1.started){
   s.chapter1.started=true;save()
   card('Chapter 1 · The Bridge That Fell','Morning at the Pour Farm. Mel’s coop still needs its last board. Help her finish it before following the caravan trail.','Prologue complete. Your equipment, coins and quests are retained.',[['Continue',closeCard]])
  }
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
 e.preventDefault();canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e)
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
function chapterTalkBeat(){return inChapter(s)&&s.chapter1.stage===4&&!hogback(s)&&dist(p,chapterGoal(s))<2.95}
function action(fromTalk=false){
 if(paused()||p.perform)return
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
  }else toast(n===0||n===3?'Move near the dummy and tap Attack.':speaker()?'Nothing to use here · Use Talk to speak.':'Move closer to something to use it.')
  return
 }
 if(n===1){p.guard=.65;sound(570);enter(2);return}
 if(n===2){if(roll(p,direction()))enter(3);return}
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
 if(hogback(s)){
  const c=s.chapter1
  if(c.stage===7&&!c.travisFight1&&dist(p,{x:2.6,z:267.8})<5.8)return {name:'Travis',roadBeat:true}
  if((c.stage===7||c.stage===8||c.stage===9)&&dist(p,{x:-8,z:294})<5.8)return {name:'Caravan guard',roadBeat:true}
  return {name:'Mel',companion:true}
 }
 if(storyTalkReady()||chapterTalkBeat())return {name:'Story',story:true}
 const sp=speaker()
 if(sp)return {name:sp.name,person:sp}
 const opt=side()
 if(opt&&opt.turnIn)return {name:'Quest',opt}
 return null
}
function talkAction(){
 if(paused()||p.perform)return
 const t=talkTarget()
 if(!t)return toast('Move closer to someone to talk.')
 if(t.roadBeat){chapterAction();return}
 if(t.companion){
  const c=s.chapter1
  const line=c.stage<=7&&!c.travisFight1?'“That’s a very big ogre behind a very skinny birch. Keep your eyes on his swing—dodge or hold Block when he winds up.”':c.stage===8?'“Hold the wheel steady first, then call me in for that high rope.”':'“Stay sharp on the road ahead. The Broken Hills aren’t far.”'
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
 if(inChapter(s)&&s.chapter1?.stage===8&&s.chapter1?.active==='mel'){chapterAction();return}
 held=true;attack()
}
strikeButton.onclick=e=>{if(e.detail===0&&!paused())attack()}
let dbPointer=null,dbTimer=0,dbGuarding=false,dbHoldEnd=0
function clearDodgeBlock(doTap){
 clearTimeout(dbTimer);dbTimer=0
 const wasGuard=dbGuarding
 dbGuarding=false;dbPointer=null;dbHoldEnd=0
 if(wasGuard){dodgeBlock.classList.remove('guarding');p.guard=Math.min(p.guard,.15);p.guardCool=.65;return}
 if(doTap&&!paused()&&roll(p,direction())){dodgeBlock.disabled=true;sound(275,.18,.05,60)}
}
dodgeBlock.onpointerdown=e=>{
 if(paused()||p.perform||dbPointer!==null)return
 e.preventDefault();dbPointer=e.pointerId;dbGuarding=false
 try{dodgeBlock.setPointerCapture(dbPointer)}catch{}
 dbTimer=setTimeout(()=>{
  if(dbPointer===null||paused())return
  if(guard(p,true)){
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
dodgeBlock.onclick=e=>{if(e.detail===0&&!paused()&&roll(p,direction()))sound(275,.18,.05,60)}
window.addEventListener('keydown',e=>{
 if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||e.target.tagName==='TEXTAREA'))return
 keysDown.add(e.code)
 if(e.repeat||paused())return
 if(e.code==='Space'||e.code==='KeyJ'){e.preventDefault();attack()}
 else if(e.code==='ShiftLeft'||e.code==='ShiftRight'||e.code==='KeyK'){if(roll(p,direction()))sound(275,.18,.05,60)}
 else if(e.code==='KeyQ'||e.code==='KeyL'){if(guard(p)){sound(520,.14,.05,820,'triangle');particles.push({x:p.x,z:p.z,word:'Guard',col:'#a8e6ff',t:.45})}}
 else if(e.code==='KeyE'){action()}
 else if(e.code==='KeyT'){talkAction()}
 else if(e.code==='Escape'){pause()}
})
window.addEventListener('keyup',e=>{keysDown.delete(e.code)})
window.addEventListener('blur',()=>{if(!paused())pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused())pause()})
function travel(id){
 const t=destination(s,id)
 if(!t)return false
 if(danger())return false
 Object.assign(p,state(),{x:t.x,z:t.z})
 particles=[];shake=freeze=0;closeCard();save();sound(490,.32,.045,850)
 toast('Arrived · '+t.name)
 return true
}
function openMap(){
 if((world?.key||area(p))==='hogback')return roadMap()
 const locked=danger()
 ensureExplored(s)
 const here=area(p)==='yard'?'yard':'farm',there=here==='yard'?'farm':'yard'
 card('Home Hollows',titles[here]+' · '+exploredPercent(s,here)+'% explored · '+titles[there]+' · '+exploredPercent(s,there)+'% explored',locked?'Move clear of the fight before traveling.':'Pinch to zoom · Drag to explore · Tap a stop',[])
 const box=$('card');box.classList.add('travel')
 const map=document.createElement('canvas'),select=document.createElement('select'),row=document.createElement('div')
 select.setAttribute('aria-label','Travel destination')
 const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Choose a destination';select.append(placeholder)
 for(let t of stops){
  const opt=document.createElement('option');opt.value=t.id;opt.disabled=!destination(s,t.id)
  opt.textContent=t.name+(opt.disabled?' · Unvisited':'');select.append(opt)
 }
 const go=document.createElement('button'),back=document.createElement('button')
 go.className='gold';go.textContent='Travel';back.textContent='Back';row.className='row';row.append(back,go)
 box.insertBefore(map,box.querySelector('p'));box.append(select,row)
 const bar=document.createElement('div');bar.className='atlasbar'
 box.insertBefore(bar,map)
 let observer
 function pick(t){
  const unlocked=destination(s,t.id)
  select.value=unlocked?t.id:''
  box.querySelector('p').textContent=t.name+' · '+Math.round(dist(t,p))+' m · '+(unlocked?'Visited':'Walk here first')
  go.disabled=locked||!unlocked
 }
 const nav=atlas(map,s,p,bearing(),rig.yaw,pick,(c,X,Y,scale)=>paintFog(c,s,['farm','yard'],(x,z)=>[X(x),Y(z)],scale))
 for(const [name,fn] of [['−',()=>nav.magnify(.67)],['+',()=>nav.magnify(1.5)],['Me',()=>nav.focus(p)],['Task',()=>nav.focus(bearing())],['All',()=>nav.focus()]]){
  let b=document.createElement('button');b.textContent=name;b.onclick=fn;bar.append(b)
 }
 if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(nav.draw);observer.observe(map)}
 select.onchange=()=>{const t=destination(s,select.value);go.disabled=locked||!t;if(t){pick(t);nav.focus(t)}}
 go.disabled=true
 go.onclick=()=>{if(travel(select.value))observer?.disconnect()}
 back.onclick=()=>{observer?.disconnect();closeCard()}
 outside=back.onclick

}
$('journal').onclick=openMap
function impact(o,word,col){
 particles.push({x:o.x,z:o.z,t:.65,word,col})
 if(word==='!'||word==='Miss'){if(word==='!')sound(205,.27,.055,405);return}
 shake=o===p?.54:.24;freeze=.056;sound(o===p?105:164,.19,.12,37,'triangle')
 if(o.dummy)trialHits++
}
function update(dt){
 p.weaponTime=Math.max(0,p.weaponTime-dt)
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
 p.meleeBonus=(s.gear.hands==='gloves'?.05:0)+(hasRing('band')?.06:0)
 p.armed=s.gear.hand==='cudgel';p.boots=s.gear.feet==='boots';p.apron=s.gear.chest==='apron'
 const pending=p.swing&&!p.hit
 battle(dt,p,direction(),foes(),s.stats,s.level,impact)
 if(pending&&p.hit){
  const a=smash(s,p)
  if(a){
   world.burst(a);sound(185,.2,.14,32,'sawtooth');shake=.16
   particles.push({x:a.x,z:a.z,t:.94,word:a.reward,col:'#ffde80'});save()
  }
 }
 for(const a of wild)if(a.hp<=0&&!s.cleared.includes(a.id)){
  s.cleared.push(a.id);save();toast((a.wolf?'Timberfang':'Scout')+' defeated · +2 copper')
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
 if(dbGuarding&&performance.now()<dbHoldEnd)guard(p,true)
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
 if(s.step>=4){
  const key=area(p),a=s.trails[key]
  if(!a.done)for(const n of quests[key].nodes){
   if(a.ids.includes(n.i)||dist(n,p)>13)continue
   const [x,y,ok]=world.projection(n,2+.15*Math.sin(clock*3))
   if(ok)label(x,y,n.i===0?quests[key].title:'✦','#a6ffdc',n.i===0?14:23)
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
const sideCache={x:20.6,z:278.5}
function makeRoadFoes(s){
 if(!s?.chapter1)return []
 const list=[{x:-2,z:284,wolf:false},{x:12,z:317,wolf:false},{x:19,z:282,wolf:true}].map((q,id)=>{
  const max=Math.round((q.wolf?55:65)*[.75,1,1.25,1.55][s.level])
  return {...state(),...q,id,max,hp:(s.chapter1.scouts||[]).includes(id)?0:max,home:{x:q.x,z:q.z},side:id%2?-1:1}
 })
 if(s.chapter1.travisBrawl&&!s.chapter1.travisFight1){
  const max=Math.round(95*[.8,1,1.15,1.3][s.level])
  list.push({...state(),x:2.65,z:268.1,id:99,isTravis:true,wolf:false,max,hp:max,wake:true,home:{x:2.65,z:268.1},side:1})
 }
 return list
}
function startTravisBrawl(){
 const c=s.chapter1
 c.travisBrawl=true;save();closeCard()
 roadFoes=roadFoes.filter(o=>!o.isTravis)
 const max=Math.round(74*[.8,1,1.15,1.3][s.level])
 roadFoes.push({...state(),x:2.65,z:268.1,id:99,isTravis:true,wolf:false,max,hp:max,wake:true,home:{x:2.65,z:268.1},side:1})
 p.dir=Math.atan2(2.65-p.x,268.1-p.z)
 sound(140,.35,.08,75,'triangle')
 toast('Travis charges out! Watch his windup, evade, and strike back!',4)
}
function openWagonCallIn(){
 const c=s.chapter1
 c.wagonMisses=c.wagonMisses||0
 const showHint=s.level===0?c.wagonMisses>=1:c.wagonMisses>=2
 const note=showHint?'Hint: The frayed rope hangs high on the branch — and Mel is right beside you with her Ranger’s Bow.':'The rear wheel is braced and the guard is calling out. How do you sever a frayed rope twenty feet up on that oak limb?'
 card('Free the Snagged Rope','Choose how to handle the high rope.',note,[['Step back',closeCard]])
 const box=$('card');box.classList.add('callin')
 const grid=document.createElement('div');grid.className='callin-grid'
 const choices=[
  {id:'climb',name:'Climb the oak',role:'Try it yourself',icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22V8M12 8l-5-4M12 11l6-4M8 16l4-2 4 2" fill="none" stroke="#ffd993" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',nudge:'“Look at that bark—it’s slick with dew and too thin to hold your weight. You’ll end up in the ravine faster than the cart.”'},
  {id:'stone',name:'Throw a stone',role:'Aim for the snag',icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="15" r="4" fill="#ffd993" opacity=".85"/><path d="M13 11l7-7m-4 0h4v4" fill="none" stroke="#ffd993" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',nudge:'“A river stone won’t even nick hemp that thick—it’ll just bounce off and rattle the cart loose.”'},
  {id:'pull',name:'Yank the rope',role:'Pull the loose tail',icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c4-4 5-10 14-14M15 5h4v4M6 14v5h5" fill="none" stroke="#ffd993" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',nudge:'“Don’t yank that! One hard tug and the whole wagon slides straight off the ledge before the guard’s clear.”'},
  {id:'mel',name:'Call Mel',role:'Ranger’s Bow',img:'art/facemel.webp',ok:true},
 ]
 for(const a of choices){
  const b=document.createElement('button');b.className='callin-btn'+(a.ok?' mel-pick':'')
  b.innerHTML=(a.img?'<img src="'+a.img+'" alt="'+a.name+'">':'<span class="callin-icon">'+a.icon+'</span>')+'<strong>'+a.name+'</strong><small>'+a.role+'</small>'
  b.onclick=()=>{
   if(a.ok){
    c.active='mel';save();sound(560,.28,.06,860)
    card('Mel','“Hold that wheel steady—I’ve got the snag.”','Mel steps up with her Ranger’s Bow aimed at the frayed rope. Tap Mel: Bow Shot (or Bow) to loose the arrow!',[['Ready the shot',closeCard]])
   }else{
    c.wagonMisses=(c.wagonMisses||0)+1;save();sound(155,.25,.05,95)
    card('Mel',a.nudge,c.wagonMisses>=2||s.level===0?'Hint: The frayed rope is too high to climb or yank — call on Mel’s Ranger’s Bow!':'Check the clues and try another approach.',[['Try another approach',openWagonCallIn]])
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
function chapterAction(){
 const c=s.chapter1,stage=c.stage,goal=chapterGoal(s),nearGoal=dist(p,goal)<2.95
 if(hogback(s)&&dist(p,sideCache)<2.7&&!c.secret){
  if(roadFoes.find(a=>a.id===2&&a.hp>0))return toast('A Timberfang is guarding the hidden camp. Clear it first.'),true
  c.secret=true;s.cacheCoins=(s.cacheCoins||0)+7;s.bandages=(s.bandages||0)+2;save()
  card('The abandoned camp','You find a travel pouch under the cold ashes. Someone fled before dawn.','7 copper · 2 bandages. This does not replace the caravan reward.');return true
 }
 // Allow Mel's Bow Shot directly once she is called in
 if(stage===8&&c.active==='mel'){
  c.active=null;c.shotAt=Date.now();nextChapter(9);sound(580,.28,.07,940)
  toast('Mel’s arrow snaps the frayed rope! The braced wagon settles safely.',4.5);return true
 }
 if(!nearGoal)return hogback(s)?(toast('Follow the road marker or explore the fork.'),true):false
 if(stage===0){
  return card('Mel','Dad’s been threatening to finish this coop for me. I think the hens are more worried than I am.','Beat 1 of 3 · Repair the loose coop slats first.',[['Repair slats',()=>perform('Repair',()=>nextChapter(1))],['Not yet',closeCard]]),true
 }
 if(stage===1){
  return card('Tracks beside the coop','Three little prints lead out of the hen run. The middle trail has a ginger feather caught in the mud.','Which trail belongs to the hen-house thief?', [['Follow the feather trail',()=>nextChapter(2)],['Follow the cow tracks',()=>toast('Those wide hoof prints lead to the pasture. Look for the small clawed prints with feathers.')],['Leave',closeCard]]),true
 }
 if(stage===2){
  return card('The fox trail','Small clawed prints run straight from the eastern bushes toward the coop.','Beat 2 of 3 · Place the bait bundle on the trail, then step back behind the fence.',[['Place bait',()=>perform('Gather',()=>{c.foxCreeping=false;c.foxAtBait=false;nextChapter(3);toast('Bait placed! Step back behind the fence cover so the fox comes out.',4)})],['Wait',closeCard]]),true
 }
 if(stage===3){
  if(!c.foxCreeping){toast('Step back behind the fence cover so the fox dares come out.',3);return true}
  if(!c.foxAtBait){toast('Hold still — watch the fox creep up the trail toward the bait.',3);return true}
  c.foxScaredAt=Date.now();c.foxCreeping=false;c.foxAtBait=false
  sound(320,.25,.08,680);nextChapter(4)
  toast('You rush the trail and chase the fox clear of the pasture! Mel shuts the coop gate.',4.5);return true
 }
 if(stage===4){
  return card('Mel','“You’re useless with that stick past arm’s length. Good thing I’m coming with my bow.”','Mel joins your party with her Ranger’s Bow Call-In skill (she carries her own bow). Leslie packs a warm pie.',[['Welcome Mel',()=>{s.pie=true;nextChapter(5);card('Mel','“I’ve got the coop shut up and Mum’s pie. We can take the cart to the south gate, or walk down the farm road.”','The southern gate leads seamlessly onto Hogback Road.',[['Ride to the south gate',()=>{Object.assign(p,state(),{x:24,z:200});save();closeCard()}],['Walk the road',closeCard]])}],['Wait',closeCard]]),true
 }
 if(stage===5){
  if(!advance(s,6))return true
  Object.assign(p,state(),roadSpawn);save();closeCard();crossing('hogback');return true
 }
 if(c.atFarm){
  c.atFarm=false;Object.assign(p,state(),c.roadReturn||roadSpawn);save();closeCard();crossing('hogback');return true
 }
 if(stage===6)return card('Hogback Road','Broken wheel ruts lead left toward the ledge. Smoke drifts beyond the smaller eastern fork.','Follow the caravan trail or explore the smoke.',[['Follow the trail',()=>nextChapter(7)]]),true
 if(stage===7&&!c.travisFight1){
  if(c.travisBrawl)return toast('Dodge Travis’s windup and strike back!'),true
  return card('Travis','“RAAAH! Turn around! This is my road! Nobody saw me behind this tree!”','An enormous ogre tries to hide behind a skinny white birch trunk no wider than your wrist. Watch his heavy windup, evade, and counter!',[['Stand your ground',startTravisBrawl],['Step back',closeCard]]),true
 }
 if(stage===7){
  if(roadFoes.some(a=>a.id===0&&a.hp>0))return toast('Clear the raider at the caravan before inspecting the cart.'),true
  return card('The hanging caravan cart','Three things jump out at once: the rear wheel is slipping over the drop, a frayed rope is snagged twenty feet up on an overhanging oak limb, and the tied guard shouts: “Don’t cut it until someone holds the wheel—and nobody can climb that limb!”','Step 1 of 3 · Wedge and brace the rear wheel yourself first.',[['Brace the rear wheel',()=>perform('Repair',()=>{c.wagonBraced=true;c.wagonMisses=0;nextChapter(8);toast('Wheel wedged and braced! Now figure out how to free the high rope.',4)})],['Step back',closeCard]]),true
 }
 if(stage===8){
  openWagonCallIn();return true
 }
 if(stage===9)return card('Caravan guard','Thought those goblins had left me here for good. Their loot is buried by a split rock up the trail.','The rescued warrior joins your roster.',[['Untie the guard',()=>nextChapter(10)]]),true
 if(stage===10){
  if(roadFoes.some(a=>a.id===1&&a.hp>0))return toast('Clear the scout before digging.'),true
  return perform('Dig',()=>{s.cacheCoins=(s.cacheCoins||0)+12;s.apples=(s.apples||0)+2;nextChapter(11);toast('Caravan cache · 12 copper and 2 apples',5)}),true
 }
 if(stage===11){
  return card('Broken Hills boundary','Goblin tracks lead beyond the ridge. This is the route to Grokthar’s camp.','You have rescued the guard and recovered the caravan loot.',[['Record the crossing',()=>nextChapter(12)]]),true
 }
 if(stage===12)return card('Hogback Road checkpoint','Your progress and rewards are saved at the Broken Hills boundary. The next region is not playable in this build yet.','You can explore the road and its hidden camp; you will not be sent back to the prologue.',[['Keep exploring',closeCard],['Save and title',home]]),true
 return false
}
function chapterUpdate(dt){
 clock+=dt;cooldown-=dt;if((toastTime-=dt)<=0)$('feedback').textContent=''
 if(held&&s.chapter1.active!=='mel')attack()
 const road=hogback(s),c=s.chapter1
 if(!road){wander(dt,p);refresh(s,p);patrol(wild,p,dt,clock)}
 else patrol(roadFoes,p,dt,clock)
 p.armed=s.gear.hand==='cudgel';p.boots=s.gear.feet==='boots';p.apron=s.gear.chest==='apron'
 p.meleeBonus=(s.gear.hands==='gloves'?.05:0)+(hasRing('band')?.06:0)
 const pending=p.swing&&!p.hit
 battle(dt,p,direction(),foes(),s.stats,s.level,impact)
 if(!road&&pending&&p.hit){const a=smash(s,p);if(a){world.burst(a);save();toast(a.reward)}}
 // Deepened Fox 3-beat: step back to cover -> fox creeps in -> ready to scare!
 if(!road&&c.stage===3){
  if(!c.foxCreeping&&(dist(p,foxBaitSpot)>5.2||dist(p,foxCoverSpot)<2.6)){
   c.foxCreeping=true;c.foxCreepAt=Date.now();save()
   sound(520,.18,.03,620);toast('Stay behind the fence… the fox is creeping toward the bait!',3.5)
  }
  if(c.foxCreeping&&!c.foxAtBait&&Date.now()-(c.foxCreepAt||0)>=2400){
   c.foxAtBait=true;save()
   sound(680,.2,.04,880);toast('The fox is at the bait! Move in and tap Scare fox!',4)
  }
 }
 // Deepened Travis the Ogre brawl -> Mel steps in with the wooden stool!
 if(road&&c.travisBrawl&&!c.travisFight1){
  const tr=roadFoes.find(o=>o.isTravis)
  if(tr&&tr.hp<=Math.round(tr.max*.35)){
   roadFoes=roadFoes.filter(o=>!o.isTravis)
   c.travisBrawl=false;c.travisFight1=true;c.travisFellAt=Date.now();save()
   freeze=.12;shake=.32;sound(180,.35,.12,62,'triangle')
   card('Mel','“Honestly, Travis. Behind a birch?” Mel steps up with the wooden stool from beside the road sign—THWACK! Travis tumbles backward into the fern bank, groaning.','Travis: defeat 1 of 5 · The road to the hanging caravan cart is clear.',[['Continue',closeCard]])
  }
 }
 for(const a of road?roadFoes:wild)if(!a.isTravis&&a.hp<=0&&!(road?c.scouts:s.cleared).includes(a.id)){
  ;(road?c.scouts:s.cleared).push(a.id);if(road)s.cacheCoins=(s.cacheCoins||0)+2;save();toast((a.wolf?'Timberfang':'Goblin scout')+' defeated · +2 copper')
 }
 if(p.hp<=0){
  return card('Safe at the roadside','You catch your breath and bind your wounds. Your gear, story and rewards are safe.',task(),[['Get up',()=>{p.hp=maxHP();Object.assign(p,state(),road?roadSpawn:{x:-36,z:-49});if(road)roadFoes=makeRoadFoes(s);save();closeCard()}]])
 }
 const newStop=road?discoverRoad(s,p):discover(s,p)
 if(newStop){save();toast('Travel unlocked · '+newStop.name,3)}
 const ready=readyToUse(),door=road?null:doorway(),person=road?null:speaker(),optional=road?null:side(),enemy=near(p,foes()),combat=danger()
 $('place').textContent=placeLabel()
 $('objective').textContent=combat&&enemy?(enemy.wolf?'Timberfang':'Goblin scout')+' · Move clear of its attack':task()+' · '+Math.round(dist(p,goal()))+' m'
 {const camp=road&&dist(p,sideCache)<2.7&&!c.secret,wr=ready&&!isTalkVerb(verb()),wo=optional&&!optional.turnIn
 primary.textContent=camp?'Search camp':wr?verb():door?door.isOpen?'Close':'Open':wo?'Inspect':'Use'
 primary.classList.toggle('gold',!!(camp||wr||door||wo))}
 if(dbGuarding&&performance.now()<dbHoldEnd)guard(p,true)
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
 if(pos[2]&&dist(p,g)<9)label(pos[0],pos[1],verb())
 if(hogback(s)&&!s.chapter1.secret&&dist(p,sideCache)<12){let [x,y,ok]=world.projection(sideCache,1.8);if(ok)label(x,y,'Hidden camp','#b7eab8')}
 for(const o of foes()){if(dist(p,o)>24)continue;let[x,y,ok]=world.projection(o,1.95);if(!ok)continue;ctx.fillStyle='#251718';ctx.fillRect(x-23,y-4,46,6);ctx.fillStyle='#ed6641';ctx.fillRect(x-22,y-3,44*o.hp/o.max,4);if(o.wind)label(x,y-10,o.wolf?'Pounce':'Shovel','#ffac76')}
 for(const f of particles){f.t-=dt;let[x,y]=world.projection(f,2.4+(.65-f.t));label(x,y,f.word,f.col,18)}
 particles=particles.filter(f=>f.t>0)
}
function roadMap(){
 const c=s.chapter1,known=c.seen,locked=danger()
 ensureExplored(s)
 card('Hogback Road','Hogback Road · '+exploredPercent(s,'hogback')+'% explored · '+known.length+' / '+roadStops.length+' discovered',locked?'Leave combat before traveling.':'The main road and the eastern fork are distinct routes.',[])
 const box=$('card');box.classList.add('travel')
 const map=document.createElement('canvas');map.width=620;map.height=820;map.style.width='min(100%, 470px)';map.style.maxHeight='56dvh';map.style.touchAction='none';box.insertBefore(map,box.querySelector('p'))
 const g=map.getContext('2d');let zoom=1,panX=0,panY=0,drag=null
 const xy=(x,z)=>[310+x*8*zoom+panX,780-(z-242)*8*zoom+panY]
 const render=()=>{
  g.fillStyle='#263c2d';g.fillRect(0,0,620,820);g.lineCap='round';g.lineJoin='round'
  const paths=[[[0,242],[0,262],[-5,280],[-5,293],[2,303],[8,311],[14,326],[14,333]],[[0,262],[11,268],[20,279],[19,288]]]
  for(const path of paths){g.strokeStyle='#c0a37b';g.lineWidth=19*zoom;g.beginPath();path.forEach(([x,z],i)=>{let[a,b]=xy(x,z);i?g.lineTo(a,b):g.moveTo(a,b)});g.stroke()}
  for(const t of roadStops){let[x,y]=xy(t.x,t.z);g.fillStyle=known.includes(t.id)?'#e6d49e':'#52694e';g.beginPath();g.arc(x,y,12,0,7);g.fill();g.font='bold 18px Georgia';g.fillStyle='#fff1ca';g.fillText(t.name,x+17,y+5)}
  paintFog(g,s,['hogback'],(x,z)=>xy(x,z),8*zoom)
  const [x,y]=xy(p.x,p.z);g.fillStyle='#3a9afa';g.beginPath();g.arc(x,y,9,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke()
  const q=goal(),[a,b]=xy(q.x,q.z);g.strokeStyle='#ffe366';g.lineWidth=4;g.beginPath();g.arc(a,b,17,0,7);g.stroke()
 }
 render()
 map.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY};map.setPointerCapture(e.pointerId)}
 map.onpointermove=e=>{if(!drag)return;const r=map.getBoundingClientRect();panX+=(e.clientX-drag.x)*620/r.width;panY+=(e.clientY-drag.y)*820/r.height;drag={x:e.clientX,y:e.clientY};render()}
 map.onpointerup=map.onpointercancel=()=>drag=null
 const bar=document.createElement('div');bar.className='atlasbar';box.insertBefore(bar,map)
 for(const [label,fn] of [['−',()=>{zoom=Math.max(1,zoom*.8);render()}],['+',()=>{zoom=Math.min(3,zoom*1.3);render()}],['All',()=>{zoom=1;panX=panY=0;render()}]]){const b=document.createElement('button');b.textContent=label;b.onclick=fn;bar.append(b)}
 for(const t of roadStops){const b=document.createElement('button');b.textContent=t.name+(known.includes(t.id)?'':' · Unvisited');b.disabled=locked||!known.includes(t.id);b.onclick=()=>{Object.assign(p,state(),{x:t.x,z:t.z});save();closeCard()};box.append(b)}
 const back=document.createElement('button');back.textContent='Return to Pour Farm';back.disabled=locked;back.onclick=()=>{
  c.atFarm=true;c.roadReturn={x:p.x,z:p.z};Object.assign(p,state(),{x:24,z:200});save();closeCard();crossing('farm')
 };box.append(back)
 const close=document.createElement('button');close.textContent='Close map';close.onclick=closeCard;box.append(close)
}
// Mobile 23: zone swaps happen ONLY by walking out through a marked road gate.
let gateArm=null,gateCooldown=0,fogSaveTimer=0,fogDirty=false
function placeLabel(){
 const key=world?.key||area(p)
 if(key==='hogback')return 'Hogback Road'
 if(key==='yard')return 'Militia Grounds'
 const r=region(p.x,p.z)
 // The old region table calls the farm's south road "Hogback Road"; inside Pour Farm's fences show the farm name instead.
 return r==='Hogback Road'?'Pour Farm':r
}
function roadUnlocked(){return inChapter(s)&&!!s.chapter1&&(s.chapter1.stage>=6||!!s.chapter1.roadEntered)}
function checkGates(dt){
 gateCooldown=Math.max(0,gateCooldown-dt)
 const key=world.key
 perimeterState.hogbackOpen=roadUnlocked()||key==='hogback'
 if(gateCooldown>0||p.perform)return
 if(key==='yard'&&perimeterState.hogbackOpen&&Math.abs(p.x-21)<4.0&&p.z>215.15){
  Object.assign(p,state(),{x:0,z:247.5});s.pos={x:p.x,z:p.z}
  if(inChapter(s))s.chapter1.atFarm=false
  gateCooldown=1.6;save();crossing('hogback');return
 }
 if(key==='hogback'&&Math.abs(p.x)<4.2&&p.z<242.15){
  Object.assign(p,state(),{x:21,z:209.5});s.pos={x:p.x,z:p.z}
  // Back in the valley: clear the road flag so the HUD, map and reload all treat this as Militia Grounds.
  if(inChapter(s))s.chapter1.atFarm=true
  gateCooldown=1.6;save();crossing('yard');return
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
window.__7k={get s(){return s},get p(){return p},get world(){return world},get playing(){return playing},rig,move,free,zones,exploredPercent,revealAround,perimeterState}
if((params.get('region')==='hogback'&&saved?.chapter1?.stage>=6&&!lightMode)||(params.get('region')==='chapter1'&&saved?.chapter1))start(structuredClone(saved))
