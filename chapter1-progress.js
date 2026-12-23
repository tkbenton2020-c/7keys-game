export const CHAPTER=22
export const foxBaitSpot={x:-22.5,z:-42.5}
export const foxCoverSpot={x:-28.5,z:-47.5}
export const stops1=[
 {x:-26.5,z:-42.2,label:'Repair coop',task:'Help Mel repair the chicken coop slats'},
 {x:-23.5,z:-41.8,label:'Inspect tracks',task:'Inspect the tracks beside the hen run'},
 {x:-22.5,z:-42.5,label:'Place bait',task:'Place the bait on the fox trail'},
 {x:-28.5,z:-47.5,label:'Take cover',task:'Step back behind the fence and wait for the fox'},
 {x:-27.2,z:-43.5,label:'Talk to Mel',task:'Talk to Mel after chasing off the fox'},
 {x:24,z:200,label:'Enter road',task:'Head to the south gate for Hogback Road'},
 {x:0,z:262,label:'Inspect road',task:'Follow the caravan ruts down Hogback Road'},
 {x:-5,z:293,label:'Inspect cart',task:'Inspect the hanging caravan cart on the ledge'},
 {x:-5,z:293,label:'Free rope',task:'Figure out how to free the snagged rope on the oak limb'},
 {x:-8.5,z:296.3,label:'Untie guard',task:'Untie the rescued caravan guard'},
 {x:8,z:311,label:'Dig cache',task:'Recover the caravan loot by the split rock'},
 {x:14,z:326,label:'Inspect',task:'Follow the goblin tracks to the Broken Hills crossing'},
 {x:14,z:326,label:'Read sign',task:'Hogback Road complete · Broken Hills is the next unbuilt region'}
]
export const roadSpawn={x:0,z:245}
export const farmSpawn={x:-29.5,z:-40.5}
export const hogback=s=>s?.step===CHAPTER&&s.chapter1?.stage>=6&&!s.chapter1?.atFarm
export const inChapter=s=>s?.step===CHAPTER
export const chapterGoal=s=>{
 const c=s?.chapter1
 if(c?.atFarm)return {x:24,z:200,label:'Return to road',task:'Return to Hogback Road at the south gate'}
 if(c?.stage===3&&c.foxAtBait)return {x:foxBaitSpot.x,z:foxBaitSpot.z,label:'Scare fox!',task:'The fox is at the bait — scare it off!'}
 if(c?.stage===3&&c.foxCreeping)return {x:foxCoverSpot.x,z:foxCoverSpot.z,label:'Watch trail',task:'Hold behind the fence as the fox creeps in…'}
 if(c?.stage===7&&!c.travisFight1){
  if(c.travisBrawl)return {x:2.6,z:267.4,label:'Brawl',task:'Dodge Travis’s windup and counter-strike!'}
  return {x:1.8,z:266.2,label:'Inspect birch',task:'See who is “hiding” behind the skinny birch'}
 }
 if(c?.stage===8&&c.active==='mel')return {x:-5,z:293,label:'Mel: Bow Shot',task:'Loose Mel’s arrow to cut the frayed rope!'}
 return stops1[c?.stage??0]
}
export function migrate(s){
 if(!inChapter(s))return false
 if(!s.chapter1||!Number.isInteger(s.chapter1.stage)){
  s.chapter1={stage:0,mel:false,rescued:false,loot:false,secret:false,scouts:[],seen:['gate'],roadEntered:false}
  s.pos={...farmSpawn};s.track=null;return true
 }
 const c=s.chapter1
 c.stage=Math.max(0,Math.min(stops1.length-1,c.stage));c.scouts??=[];c.seen??=['gate']
 if(c.stage>7&&c.travisFight1===undefined)c.travisFight1=true
 if(c.stage>=6&&!c.atFarm&&(!s.pos||s.pos.z<240))s.pos={...roadSpawn}
 return false
}
export function advance(s,next){
 const c=s.chapter1
 if(!c||next!==c.stage+1||next>12||next===8&&!c.travisFight1)return false
 c.stage=next
 if(next===5)c.mel=true
 if(next===6){c.roadEntered=true;s.pos={...roadSpawn};s.track=null}
 if(next===10)c.rescued=true
 if(next===11)c.loot=true
 return true
}
export const roadStops=[
 {id:'gate',name:'Hogback gate',x:0,z:245},
 {id:'post',name:'Old road marker',x:0,z:262},
 {id:'cart',name:'Caravan ledge',x:-5,z:293},
 {id:'trail',name:'Broken Hills trail',x:14,z:326}
]
export function discoverRoad(s,p){
 const c=s.chapter1
 const stop=roadStops.find(t=>Math.hypot(t.x-p.x,t.z-p.z)<3.5&&!c.seen.includes(t.id))
 if(stop)c.seen.push(stop.id)
 return stop
}
