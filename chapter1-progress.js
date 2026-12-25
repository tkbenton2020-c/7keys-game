export const CHAPTER=22
export const foxBaitSpot={x:-22.5,z:-42.5}
export const foxCoverSpot={x:-28.5,z:-47.5}
export const yardSpawn={x:0,z:160}
export const farmSpawn={x:-36,z:-45}
export const roadSpawn={x:0,z:247.5}
export const brokenHillsSpawn={x:0,z:477.5}

export const stops1=[
 {x:4.5,z:161.2,zone:'yard',label:'Talk to Ed',task:'Talk to Ed at the Training Yard forge for your starter blade & shield'},
 {x:3.0,z:158.0,zone:'yard',label:'Test gear',task:'Smash a practice crate or hit the dummy, then head north to Pour Farm'},
 {x:-43.2,z:-48.2,zone:'farm',label:'Meet Mel & Leslie',task:'Walk through the North Gate to Pour Farm and talk to Leslie & Mel'},
 {x:-19.0,z:-28.0,zone:'farm',label:'Clear raiders',task:'Defeat 2 raiders threatening Pour Farm'},
 {x:21.0,z:213.5,zone:'yard',label:'Hogback Road',task:'Claim Mel’s bounty or head south through the Stone Gate onto Hogback Road'},
 {x:3.2,z:310.8,zone:'hogback',label:'Spar Travis',task:'Fight up Hogback Road and spar with Travis at the birch overlook'},
 {x:12.0,z:438.0,zone:'hogback',label:'Broken Hills',task:'Push through the South Stone Gate into Broken Hills'},
 {x:0.0,z:544.0,zone:'brokenhills',label:'Defeat Grokthar',task:'Visit Charli at the Sawmill Gatehouse, then defeat Grokthar at his Raid Camp'},
 {x:-7.55,z:595.45,zone:'brokenhills',label:'Valley Key',task:'Valley Key reclaimed! Explore freely, hunt bounties, or rematch bosses'}
]

export const inChapter=s=>s?.step===CHAPTER
export const brokenHills=s=>inChapter(s)&&s.chapter1?.zone==='brokenhills'
export const hogback=s=>inChapter(s)&&s.chapter1?.zone==='hogback'
export const inRoadZone=s=>hogback(s)||brokenHills(s)

export const chapterGoal=s=>{
 const c=s?.chapter1
 if(!c)return stops1[0]
 const st=Math.max(0,Math.min(stops1.length-1,c.stage??0))
 if(st===2&&c.zone==='yard')return {x:-10,z:97,label:'Pour Farm Gate',task:'Walk through the North Gate to Pour Farm and meet Leslie & Mel'}
 if(st===3){
  const kills=(s.cleared||[]).filter(id=>id<13).length
  return {x:-19,z:-28,label:'Clear raiders',task:'Defeat 2 raiders threatening Pour Farm ('+Math.min(2,kills)+'/2)'}
 }
 if(st===4&&c.zone==='farm')return {x:-10,z:94,label:'Head South',task:'Claim Mel’s bounty, then head south through the Training Yard to Hogback Road'}
 if(st===5&&c.zone!=='hogback')return {x:21,z:213.5,label:'Hogback Road',task:'Pass through the South Stone Gate onto Hogback Road'}
 if(st===5&&c.travisBrawl&&!c.travisFight1)return {x:3.2,z:310.8,label:'Spar Travis',task:'Dodge Travis’s heavy swing and counter-strike!'}
 if(st===6&&c.zone!=='hogback')return {x:21,z:213.5,label:'Broken Hills',task:'Head south through Hogback Road into Broken Hills'}
 if(st===7&&c.zone!=='brokenhills')return {x:12,z:438,label:'Broken Hills',task:'Enter Broken Hills to gear up with Charli and defeat Grokthar'}
 return stops1[st]
}

export function migrate(s){
 // Single-hero migration: Ash is always the sole playable hero
 s.hero='male'
 s.mainHero='male'
 s.activeHero='ash'
 if(!s.name||s.name==='Mel')s.name='Ash'
 s.mainName=s.name
 s.owned??=['stick']
 s.bought??=[]
 s.cleared??=[]
 s.step=CHAPTER
 const z=s.pos?.z??160
 const curZone=z>=460?'brokenhills':z>=240?'hogback':z>=96?'yard':'farm'
 if(!s.chapter1||!s.chapter1.m40){
  const old=s.chapter1||{}
  let stage=0
  if(old.groktharDefeated||old.stage>=15)stage=8
  else if(curZone==='brokenhills'||old.bhEntered||old.stage>=13)stage=7
  else if(old.travisFight1||old.stage>=8)stage=6
  else if(curZone==='hogback'||old.roadEntered||old.stage>=6)stage=5
  else if(old.foxDone||old.stage>=5)stage=4
  else if(curZone==='farm')stage=2
  else stage=0
  s.chapter1={
   m40:true,
   stage,
   zone:curZone,
   edKit:stage>=1||!!old.edKit,
   travisFight1:stage>=6||!!old.travisFight1,
   travisBrawl:false,
   groktharDefeated:stage>=8||!!old.groktharDefeated,
   valleyKey:stage>=8||!!old.valleyKey,
   roadEntered:stage>=5||!!old.roadEntered,
   bhEntered:stage>=7||!!old.bhEntered,
   scouts:old.scouts||[],
   bhFoes:old.bhFoes||[],
   bounties:old.bounties||[],
   seen:old.seen||['gate'],
   bhSeen:old.bhSeen||['bhGate']
  }
  return true
 }
 const c=s.chapter1
 c.stage=Math.max(0,Math.min(stops1.length-1,c.stage??0))
 c.zone=curZone
 c.scouts??=[];c.bhFoes??=[];c.bounties??=[];c.seen??=['gate'];c.bhSeen??=['bhGate']
 if(c.stage>=1)c.edKit=true
 if(c.stage>=6)c.travisFight1=true
 if(c.stage>=8){c.groktharDefeated=true;c.valleyKey=true}
 return false
}

export function advance(s,next){
 const c=s.chapter1
 if(!c||next<=c.stage||next>=stops1.length)return false
 c.stage=next
 if(next>=1)c.edKit=true
 if(next>=5)c.roadEntered=true
 if(next>=6)c.travisFight1=true
 if(next>=7)c.bhEntered=true
 if(next>=8){c.groktharDefeated=true;c.valleyKey=true}
 return true
}

export const roadStops=[
 {id:'gate',name:'Hogback North Gate',x:0,z:247.5},
 {id:'ambush',name:'Ambush Trail',x:-2,z:274},
 {id:'birch',name:'Travis’s Birch Overlook',x:2.4,z:309.2},
 {id:'cart',name:'Ravine Rim Ledge',x:-6.5,z:356},
 {id:'cache',name:'Split Rock Cache',x:9,z:400},
 {id:'southgate',name:'Broken Hills Gate',x:12,z:436}
]

export const bhStops=[
 {id:'bhGate',name:'Broken Hills North Gate',x:0,z:477.5},
 {id:'overlook',name:'Camp Overlook & Watchtower',x:-2,z:506},
 {id:'camp',name:'Grokthar’s Raid Camp',x:0,z:544},
 {id:'charli',name:'Charli’s Sawmill Gatehouse',x:-5.6,z:594},
 {id:'sawmill',name:'Sawmill Creek Gate',x:4,z:614}
]

export function discoverRoad(s,p){
 const c=s.chapter1
 if(!c)return null
 if(c.zone==='brokenhills'){
  c.bhSeen??=['bhGate']
  const stop=bhStops.find(t=>Math.hypot(t.x-p.x,t.z-p.z)<5.5&&!c.bhSeen.includes(t.id))
  if(stop)c.bhSeen.push(stop.id)
  return stop
 }
 c.seen??=['gate']
 const stop=roadStops.find(t=>Math.hypot(t.x-p.x,t.z-p.z)<5.5&&!c.seen.includes(t.id))
 if(stop)c.seen.push(stop.id)
 return stop
}
