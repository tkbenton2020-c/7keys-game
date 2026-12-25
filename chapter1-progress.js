export const CHAPTER=22
export const foxBaitSpot={x:-22.5,z:-42.5}
export const foxCoverSpot={x:-28.5,z:-47.5}
export const roadSpawn={x:0,z:247.5}
export const brokenHillsSpawn={x:0,z:477.5}
export const farmSpawn={x:-29.5,z:-40.5}

export const stops1=[
 {x:-26.5,z:-42.2,label:'Repair coop',task:'Help Mel repair the chicken coop slats'},
 {x:-23.5,z:-41.8,label:'Inspect tracks',task:'Inspect the tracks beside the hen run'},
 {x:-22.5,z:-42.5,label:'Lure fox',task:'Find a way to draw the fox out of the eastern hedge'},
 {x:-22.5,z:-42.5,label:'Drive off fox',task:'The fox is at the bait — send it packing without spooking the hens'},
 {x:-27.2,z:-43.5,label:'Talk to Mel',task:'Talk to Mel after chasing off the fox'},
 {x:21,z:213.5,label:'Enter road',task:'Walk through the south gate onto Hogback Road'},
 {x:-2,z:274,label:'Inspect trail',task:'Follow the overturned caravan crates and goblin tracks'},
 {x:2.4,z:309.2,label:'Inspect birch',task:'Check who is “hiding” behind the skinny white birch'},
 {x:-6.5,z:356,label:'Inspect wagon',task:'Check the hanging caravan wagon on the ravine rim'},
 {x:-6.5,z:356,label:'Free rope',task:'Rear wheel is chocked — sever the high snag rope on the oak'},
 {x:-9.2,z:359.4,label:'Free warrior',task:'Untie the rescued caravan warrior'},
 {x:9,z:400,label:'Dig cache',task:'Recover the buried caravan cache by the split rock'},
 {x:12,z:438,label:'Broken Hills',task:'Walk through the south stone gate into Broken Hills'},
 {x:-2,z:506,label:'Inspect camp',task:'Scout Grokthar’s Goblin Raid Camp & the watchtower alarm bell'},
 {x:0,z:544,label:'Fight Grokthar',task:'Defeat Grokthar, Goblin Raider and clear the raid camp'},
 {x:10.5,z:556,label:'Take records',task:'Recover Charli’s stolen school supply & transport records from the raid chest'},
 {x:-6.8,z:594,label:'Talk to Charli',task:'Return the stolen records to Charli at her school on the Sawmill Creek road'},
 {x:4,z:614,label:'Read gate',task:'Inspect the Sawmill Creek road gate south of the camp'},
 {x:4,z:614,label:'Sawmill gate',task:'Chapter 1 Part 1 complete · Explore all four zones freely'}
]

export const inChapter=s=>s?.step===CHAPTER
export const brokenHills=s=>inChapter(s)&&s.chapter1?.zone==='brokenhills'
export const hogback=s=>inChapter(s)&&s.chapter1?.zone==='hogback'
export const inRoadZone=s=>hogback(s)||brokenHills(s)

export const chapterGoal=s=>{
 const c=s?.chapter1
 if(!c)return stops1[0]
 if(c.zone==='farm'&&c.stage>=6&&c.stage<13)return {x:21,z:213.5,label:'Return to road',task:'Walk through the south gate back onto Hogback Road'}
 if(c.zone==='farm'&&c.stage>=13)return {x:21,z:213.5,label:'Return to road',task:'Head south through Hogback Road toward Broken Hills'}
 if(c.zone==='hogback'&&c.stage>=13)return {x:12,z:438,label:'Broken Hills',task:'Walk through the south gate into Broken Hills'}
 if(c.stage===3&&c.foxAtBait)return {x:foxBaitSpot.x,z:foxBaitSpot.z,label:'Drive off fox',task:'The fox is at the bait — choose how to drive it off!'}
 if(c.stage===3&&c.foxCreeping)return {x:foxBaitSpot.x,z:foxBaitSpot.z,label:'Watch fox',task:'Hold steady — the fox is creeping out to the bait…'}
 if(c.stage===7&&!c.travisFight1){
  if(c.travisBrawl)return {x:3.2,z:310.8,label:'Brawl',task:'Dodge Travis’s windup and counter-strike!'}
  return {x:2.4,z:309.2,label:'Inspect birch',task:'See who is “hiding” behind the skinny birch'}
 }
 if(c.stage===9&&c.active==='mel')return {x:-6.5,z:356,label:'Mel: Bow Shot',task:'Loose Mel’s arrow to cut the high snag rope!'}
 if(c.stage===13&&c.active==='mel'&&c.bellAim)return {x:-2,z:506,label:'Mel: Bow Shot',task:'Loose Mel’s arrow to cut the watchtower alarm bell rope!'}
 return stops1[Math.min(stops1.length-1,c.stage??0)]
}

export function migrate(s){
 if(!inChapter(s))return false
 if(!s.chapter1||!Number.isInteger(s.chapter1.stage)){
  s.chapter1={stage:0,zone:'farm',mel:false,foxDone:false,rescued:false,loot:false,secret:false,scouts:[],bhFoes:[],seen:['gate'],bhSeen:['bhGate'],roadEntered:false,bhEntered:false,m25:true}
  s.pos={...farmSpawn};s.track=null;return true
 }
 const c=s.chapter1
 if(!c.m25){
  if(c.stage>=5)c.foxDone=true
  if(c.stage>=8&&c.wagonBraced)c.stage=Math.max(c.stage,9)
  if(c.rescued&&c.stage<11)c.stage=11
  c.m25=true
 }
 c.stage=Math.max(0,Math.min(stops1.length-1,c.stage))
 c.scouts??=[];c.bhFoes??=[];c.seen??=['gate'];c.bhSeen??=['bhGate']
 if(c.stage>=5)c.foxDone=true
 if(c.stage>=8&&c.travisFight1===undefined)c.travisFight1=true
 if(c.stage>=9&&c.wagonBraced===undefined)c.wagonBraced=true
 if(c.stage>=11)c.rescued=true
 if(s.pos?.z>=460)c.zone='brokenhills'
 else if(s.pos?.z>=240)c.zone='hogback'
 else c.zone='farm'
 c.atFarm=c.zone==='farm'&&c.stage>=6
 return false
}

export function advance(s,next){
 const c=s.chapter1
 if(!c||next!==c.stage+1||next>=stops1.length)return false
 if(next===8&&!c.travisFight1)return false
 if(next===9&&!c.wagonBraced)return false
 c.stage=next
 if(next===5){c.mel=true;c.foxDone=true}
 if(next===6){c.roadEntered=true;c.zone='hogback';c.atFarm=false;s.track=null}
 if(next===11){c.rescued=true}
 if(next===12){c.loot=true}
 if(next===13){c.bhEntered=true;c.zone='brokenhills';c.atFarm=false;s.track=null}
 if(next===15){c.groktharDefeated=true}
 if(next===16){c.ledgersRecovered=true}
 if(next===17){c.charliJoined=true;c.ringOfKeys=true}
 return true
}

export const roadStops=[
 {id:'gate',name:'Hogback North Gate',x:0,z:247.5},
 {id:'ambush',name:'Ambush Trail',x:-2,z:274},
 {id:'birch',name:'Skinny Birch Bend',x:2.4,z:309.2},
 {id:'cart',name:'Ravine Wagon Ledge',x:-6.5,z:356},
 {id:'cache',name:'Split Rock Cache',x:9,z:400},
 {id:'southgate',name:'Broken Hills Gate',x:12,z:436}
]

export const bhStops=[
 {id:'bhGate',name:'Broken Hills North Gate',x:0,z:477.5},
 {id:'overlook',name:'Camp Overlook & Watchtower',x:-2,z:506},
 {id:'camp',name:'Grokthar’s Raid Camp',x:0,z:544},
 {id:'charli',name:'Charli’s Schoolhouse',x:-6.8,z:594},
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
