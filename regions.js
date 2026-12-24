import {barrels,dist,free,modelList,routes,road,obstacle} from './land.js'
export const area=o=>o.z>=460?'brokenhills':o.z>=240?'hogback':o.z>=96?'yard':'farm'
export const titles={yard:'Militia Grounds',farm:'Pour Farm',hogback:'Hogback Road',brokenhills:'Broken Hills'}
export const quests={
 yard:{title:'The Last Watch',person:'Aaron',verb:'Read',nodes:[
  [-18,158,'the shield rack by the west gate','Three shields, three names. Aaron has rubbed the third one nearly smooth. A chalk arrow points northwest toward the tower.'],
  [-36,138,'the western watchtower','The first shield bears a wheel. The guard left the tower to lift an overturned cart off a boy.'],
  [26,178,'the militia camp east of the yard','The second shield bears a flame. Its owner ran through a burning tent to lead the horses clear.'],
  [-14,108,'the north road milestone','A child scratched a name beneath the third shield. Aaron. Underneath, in a smaller hand, “He stayed with me until the shaking stopped.”']
 ],end:'“They called it abandoning our posts. Funny thing, the boy grew up to write the new rules.” Aaron pins a little brass shield to your coat.',reward:'Watch badge · +12 maximum health'},
 farm:{title:'An Empty Nest',person:'Leslie',verb:'Gather',nodes:[
  [-48,-40,'the hen run west of the farmhouse','Leslie counts the hens twice. “All here. Then whose eggs have I been eating?” A trail of feathers drifts east into the barley.'],
  [6,-32,'the golden barley field east of the house','A warm egg nestled in the barley. Muddy little boot prints run southwest toward the stone well.'],
  [-88,-92,'the tall grass beside the stone well','A second egg rests on a scrap of blue apron. A neat row of prints leads across the yard toward the barn pasture.'],
  [74,-104,'the pasture fence east of the barn','A woven nest tucked high in the fence rails. The stitched initials on the apron are Mel’s—she’s been moving nests out of reach of the foxes.']
 ],end:'“That apron went missing the week Mel learned to sew. Three pockets, three eggs.” Leslie laughs. “I’d best teach her how to make a proper nest before she builds that coop.”',reward:'Packed lunch · 3 apples and 2 bandages'}
}
for(const [key,q] of Object.entries(quests)){
 q.key=key
 q.nodes=q.nodes.map(([x,z,hint,text],i)=>{
  for(let k=0;k<10&&!free(x,z,.95);k++)x++
  return {x,z,hint,text,i,key}
 })
}
export function localGoal(s,key,folk){
 const q=quests[key],a=s.trails[key]
 if(a.done)return
 return a.ids.length===q.nodes.length?folk.find(f=>f.name===q.person):q.nodes.find(n=>!a.ids.includes(n.i))
}
export function encounter(s,p,folk){
 const key=area(p),q=quests[key],a=s.trails[key]
 if(a.done)return
 const near=q.nodes.find(n=>!a.ids.includes(n.i)&&dist(n,p)<2.75)
 if(near)return near
 const next=localGoal(s,key,folk)
 if(next?.name&&dist(next,p)<3.5)return {key,turnIn:true}
}
export function collect(s,node){
 const q=quests[node.key],a=s.trails[node.key]
 if(a.done)return
 if(node.turnIn){
  if(a.ids.length!==q.nodes.length)return
  a.done=true
  if(node.key==='farm'){s.apples=(s.apples||0)+3;s.bandages=(s.bandages||0)+2}
 }else if(!a.ids.includes(node.i))a.ids.push(node.i)
}
routes.push([[-9,165],[-18,158],[-36,138],[-14,108]],[[9,166],[26,178],[24,200]],[[-40,-52],[-48,-40],[6,-32]],[[60,-116],[74,-104],[88,-96]])
export function scenery(key){
 const list=[]
 function add(name,x,z,w,yaw=0){list.push({name,x,z,w,yaw})}
 let seed=926
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const yards=key==='yard'
 const sites=yards?[[0,156],[-36,138],[26,178],[-14,108]]:[[-40,-52],[-96,-96],[60,-116],[74,-104],[6,-32],[124,-152]]
 for(const [u,v] of sites){
  for(let i=0;i<22;i++){
   const x=u+rnd()*36-18,z=v+rnd()*36-18
   if(road(x,z)>3&&free(x,z,1.2)&&Math.hypot(x-u,z-v)>7)add(i%4?'fern_02':'shrub_02',x,z,.7+rnd()*1.4,rnd()*6)
  }
 }
 if(yards){
  for(let i=0;i<4;i++)add('militia_longsword',-7+i*.6,151,1.75,.3)
  for(let [x,z] of [[-18,156],[-34,138],[24,178],[-14,111],[-8,152]])add('lantern_post',x,z,3.5)
 } else {
  for(let [x,z] of [[-46,-40],[4,-32],[-86,-92],[72,-104]])add('lantern_post',x,z,3.2)
 }
 for(const [x,z] of barrels)if(area({z})===key)add('wine_barrel_01',x,z,1.22)
 return list
}
