const icons={
 apples:'<path fill="#cc3239" d="M32 19C6 7 3 34 16 52Q21 60 32 55Q44 60 49 50C64 19 46 12 32 19Z"/><path fill="#ff6042" stroke="none" d="M30 24Q11 14 16 38T30 51Z"/><path fill="none" stroke="#ffd9a1" stroke-width="4" d="M19 33q0-6 6-7"/><path stroke="#a1713e" stroke-width="4" d="M32 22l4-17"/><path fill="#7fb648" d="M33 16Q20 17 16 4Q30 3 33 16Z"/>',
 bandages:'<path fill="#e8d5ac" d="M6 28l22-16q25-6 26 18v20H28L6 58Z"/><path fill="#fff2ce" d="M11 32l16-12v24L11 54Z"/><ellipse cx="41" cy="34" rx="15" ry="19" fill="#fae9c8"/><ellipse cx="41" cy="34" rx="8" ry="12" fill="#b69266"/><ellipse cx="41" cy="34" rx="4" ry="7" fill="#634834"/><path stroke="#b14437" stroke-width="4" d="M19 29v14m-5-4 10-6"/>',
 pie:'<path fill="#794636" d="M5 34h54l-6 16q-20 11-42 0Z"/><ellipse cx="32" cy="33" rx="28" ry="15" fill="#ffbf58"/><ellipse cx="32" cy="32" rx="23" ry="11" fill="#9c3035"/><path stroke="#ffcc6c" stroke-width="4" d="M13 28l26 13M25 22l26 14M13 37l26-15M26 43l25-15"/><path stroke="#fff3c9" fill="none" d="M26 15q-6-5 0-11m11 11q-6-5 0-11"/>',
 log:'<path fill="#87422b" d="M9 11L44 5l11 45-36 8Z"/><path stroke="#f7d694" stroke-width="5" d="M20 54l32-6"/><path fill="#b5703e" d="M9 11l6-2 10 41-6 3Z"/><path fill="#ffd467" d="M31 18l12 8-7 13-11-8Z"/>',
 coins:[48,38,28].map(y=>'<rect x="9" y="'+(y-8)+'" width="40" height="14" rx="7" fill="#c66d32"/><ellipse cx="29" cy="'+(y-8)+'" rx="20" ry="7" fill="#ffbd68"/>').join('')+'<circle cx="43" cy="39" r="16" fill="#e79749"/><circle cx="43" cy="39" r="12" fill="#b65d30"/><path fill="#ffe395" d="M43 30l6 9-6 9-6-9Z"/>',
 rail:'<path fill="#d49350" d="M6 50L45 7l13-2-4 12-39 42Z"/><path stroke="#88532c" d="M15 49l30-32M19 51l16-18"/>',
 shovel:'<path stroke="#b97e45" stroke-width="6" d="M22 42L48 15"/><path fill="none" stroke="#dfab62" stroke-width="5" d="M46 18Q41-1 58 8Q59 18 46 18Z"/><path fill="#a7bcca" d="M6 57q0-16 12-24l14 14Q22 59 6 57Z"/><path fill="#617a8b" d="M24 41L11 53"/>',
 stick:'<path stroke="#6c4021" stroke-width="9" d="M10 55L53 9"/><path stroke="#d39855" stroke-width="5" d="M10 53L52 8"/>',
 plain:'<path fill="#8db7b7" d="M21 8q11 11 22 0l16 11-8 13-6-4v28H19V28l-6 4-8-13Z"/><path stroke="#ffdf9f" d="M32 16v12m-5-8h10"/>',
 apron:'<path fill="#b06336" d="M19 19h26v14l7 23H12l7-23Z"/><path fill="none" stroke="#e4b467" stroke-width="4" d="M22 18Q32-8 42 18M16 33h32"/><path fill="#74412b" d="M23 38h18v11H23Z"/>',
 jerkin:'<path fill="#694b35" d="M18 10q14 9 28 0l12 10-7 13-5-3v26H18V30l-5 3-7-13Z"/><path stroke="#d9aa54" stroke-width="3" d="M23 22h18M22 32h20M22 42h20"/><path stroke="#41291b" stroke-width="2" d="M32 16v38"/>',
 boots:'<path fill="#985630" d="M11 10h29l-4 28 19 7 2 10H12L17 22Z"/><path stroke="#f8c166" stroke-width="5" d="M13 14h26m-18 9h12m-12 7h11"/><path stroke="#412920" stroke-width="6" d="M13 54h43"/>',
 watch:'<path fill="#ebad4d" d="M32 4L55 13Q55 46 32 59Q9 46 9 13Z"/><path fill="#28607c" d="M32 11l16 6Q48 40 32 51Q16 40 16 17Z"/><path fill="#ffda78" d="M32 16l4 11 11 3-11 4-4 11-4-11-11-4 11-3Z"/>',
 longsword:'<path fill="#d6e2ec" d="M23 41L53 7l4 4-30 34Z"/><path stroke="#ffffff" stroke-width="2" d="M28 38L52 11"/><path stroke="#d4a44a" stroke-width="6" d="M16 34l14 14"/><path stroke="#5d331b" stroke-width="6" d="M10 54l12-12"/><circle cx="10" cy="54" r="4" fill="#d4a44a"/>',
 tideBlade:'<path fill="#5c869c" d="M22 42Q46 28 56 8l3 4Q52 34 26 46Z"/><path stroke="#7ef3e8" stroke-width="2" d="M28 40Q46 28 54 12"/><path stroke="#e6bc55" stroke-width="5" d="M17 35l13 13"/><path stroke="#2a3e4d" stroke-width="5" d="M11 53l10-10"/><circle cx="10" cy="54" r="4.5" fill="#49e2d6"/>',
 raiderCleaver:'<path fill="#6d747a" d="M22 36L46 6l12 8-22 34-14-12Z"/><path fill="#dce4ec" d="M46 6l12 8-20 30-4-4Z"/><path stroke="#412920" stroke-width="4" d="M18 35l14 14"/><path stroke="#9e2a22" stroke-width="6" d="M9 55l13-13"/>',
 tollRing:'<circle cx="32" cy="34" r="18" fill="none" stroke="#d9aa4e" stroke-width="7"/><rect x="24" y="10" width="16" height="12" rx="3" fill="#e8c36a"/><path fill="#7c2f24" d="M28 13h8v6h-8Z"/>',
 grandyShield:'<circle cx="32" cy="32" r="24" fill="#6f7882" stroke="#2c241c" stroke-width="2.5"/><circle cx="32" cy="32" r="20" fill="#8b5a2f"/><path stroke="#5c391b" stroke-width="2" d="M22 14v36M32 12v40M42 14v36"/><path stroke="#5d6670" stroke-width="3.5" d="M12 32h40M32 12v40"/><circle cx="32" cy="32" r="7.5" fill="#9ea8b2" stroke="#363c42" stroke-width="2"/><circle cx="30" cy="30" r="2.2" fill="#e5edf4" stroke="none"/>',
 militiaBuckler:'<circle cx="32" cy="32" r="20" fill="#5e6770" stroke="#262c32" stroke-width="2.5"/><circle cx="32" cy="32" r="15" fill="#7c8691"/><circle cx="32" cy="32" r="6.5" fill="#d4a44a" stroke="#4f3812" stroke-width="2"/><circle cx="32" cy="15" r="1.8" fill="#d4a44a"/><circle cx="32" cy="49" r="1.8" fill="#d4a44a"/><circle cx="15" cy="32" r="1.8" fill="#d4a44a"/><circle cx="49" cy="32" r="1.8" fill="#d4a44a"/>',
 huntersBow:'<path fill="none" stroke="#8e5a2b" stroke-width="6" stroke-linecap="round" d="M20 8Q48 32 20 56"/><path fill="none" stroke="#e9d8b5" stroke-width="2" d="M20 8v48"/><rect x="30" y="27" width="6" height="10" rx="2" fill="#4f2c14" stroke="none"/><path stroke="#c49456" stroke-width="2.5" d="M12 32h38"/><path fill="#d8e2ea" d="M48 27l7 5-7 5-3-5Z"/>',
 none:'<circle cx="32" cy="32" r="20" fill="none" stroke="#bdad85" stroke-dasharray="4 5"/>'
}
icons.melBow='<path fill="none" stroke="#b98955" stroke-width="6" stroke-linecap="round" d="M18 6Q54 32 18 58"/><path fill="none" stroke="#f9e7c1" stroke-width="2" d="M18 6v52"/><path stroke="#bc824c" stroke-width="3" d="M7 32h48"/><path fill="#bec1c1" d="M55 26l7 6-7 6-5-6Z"/>'
icons.cudgel=icons.stick+'<path fill="#955833" d="M30 23L46 4l12 1 1 12-19 16Z"/><path stroke="#cfcebd" stroke-width="5" d="M37 17l10 10M45 9l10 10"/>'
icons.shoes='<path fill="#996345" d="M9 32l15-6 18 12 12 2 4 12H8Z"/><path stroke="#eaba79" stroke-width="4" d="M9 49h48M31 31l-6 7m13-3-5 7"/>'
export function icon(key){
 if(!icons[key])return '<img class="itemart" alt="" src="art/'+key+'.webp">'
 return '<svg class="itemart" aria-hidden="true" viewBox="0 0 64 64"><g stroke="#37261b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icons[key]+'</g></svg>'
}
export const supplies={
 apples:['Apple','Eat apple',40],
 bandages:['Bandage','Use bandage',65],
 pie:['Leslie’s pie','Eat pie',Infinity]
}
