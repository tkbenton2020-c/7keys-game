// The evidence can be inspected in any order. Only the player's deductions are ordered.
export const evidence=[
 {x:-120,z:5,site:'Tide Pools',title:'A salt-stiff rope',text:'The bell rope has been sliced clean through. A little brass fish glints in the frayed end.',line:'I was awake for the last two bells. One was the fish. The other was the wheat. Ed slept through neither.',who:'Leslie'},
 {x:70,z:80,site:'Cart Tracks',title:'The hollow spoke',text:'The wheel has a little iron hammer tucked inside its rim. One turn and it would strike a bell stamped with a wheel.',line:'That blasted wheel and the fish never rang back to back. My old man made sure of that. Ask him why and he’d hand you a wrench.',who:'Ed'},
 {x:-35,z:-148,site:'North Field',title:'A sheaf of wire',text:'Someone bound the wheat with copper wire. It leads to an empty hook. A tiny ear of wheat is scratched into the wood.',line:'The tide rope went taut after the wheat rang. I saw it from the loft. Dad keeps the old signal box inside the east barn.',who:'Mel'}
]
export const chimes=['Fish','Wheat','Wheel']
export const correct=seq=>seq.join(',')==='Wheel,Wheat,Fish'
