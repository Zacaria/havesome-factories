import { houseKey } from './queue-layout.js';

// Where each kind waits, in art pixels (x, y are the feet). `cap` androids at most, else the last place is « +N ».
const FORGE_ROWS = {ready:{x:196,step:-34,y:372,cap:6}, mine:{x:250,step:36,y:372,cap:4}, blocked:{x:412,step:36,y:372,cap:3}};
// On a phone, further apart: the logos keep a readable size without touching.
const FORGE_NARROW = {ready:{x:196,step:-52,y:372,cap:4}, mine:{x:248,step:52,y:372,cap:3}, blocked:{x:422,step:52,y:372,cap:2}};
// The sixteen work stations: two rows of eight, the first eight taken in a checkerboard so a small team spreads out;
// far enough apart that a logo at someone's feet hides neither the head in front nor a « ! ».
const FORGE_SEATS = Array.from({length:16},(_,i) => { const col = i % 8, row = (col + (i >> 3)) % 2; return {col,row,x:28 + col * 56,y:row ? 260 : 170}; });
const FORGE_CAST = ['smith','hologram','courier','welder','grinder','drafter','painter'];
// Per character: the machine it works at and where that stands, left of or beyond its feet; the work row's speed.
const FORGE_POST = [[0,-20],[2,0],null,[1,-20],[4,-18],[5,-20],[6,-14]], FORGE_FPS = [10,6,11,6,8,5,6];
const FORGE_COLOURS = ['#e8565c','#3fb4ec','#8fd92a','#ec7fc0','#f0902c','#b48cff','#3fe0c0','#c2905a','#f2f2f8','#7c8cff'];
const forgeHash = s => { let n = 2166136261; for (const c of s) n = Math.imul(n ^ c.codePointAt(0),16777619) >>> 0; return n; };
const forgeProject = item => item.project_slug || item.project || '';
// A project keeps its colour; one that shows up takes a colour nobody holds, while there are free ones.
const forgeColours = new Map();
function forgeColour(projects) {
  Array.from(new Set(projects)).sort().forEach(project => {
    if (forgeColours.has(project)) return;
    const held = new Set(forgeColours.values()), near = new Set(projects.map(p => forgeColours.get(p)));
    const taken = held.size < FORGE_COLOURS.length ? held : near, start = forgeHash(project) % FORGE_COLOURS.length;
    const order = FORGE_COLOURS.map((_,i) => FORGE_COLOURS[(start + i) % FORGE_COLOURS.length]);
    forgeColours.set(project,order.find(c => !taken.has(c)) || order[0]);
  });
  return forgeColours;
}
// A card keeps its station between readings; a freed one goes to a card still without.
const forgeSeats = new Map();
function forgeLayout(house, narrow) {
  const placed = new Map(), chips = [], here = new Set(house.work.map(houseKey));
  forgeSeats.forEach((_,key) => { if (!here.has(key)) forgeSeats.delete(key); });
  const used = new Set(forgeSeats.values()), rest = [];
  house.work.forEach(item => {
    const key = houseKey(item);
    let seat = forgeSeats.get(key);
    if (seat == null) { seat = 0; while (used.has(seat)) seat++; if (seat >= FORGE_SEATS.length) return rest.push(item); used.add(seat); forgeSeats.set(key,seat); }
    placed.set(key,{key,item,kind:'work',seat,x:FORGE_SEATS[seat].x,y:FORGE_SEATS[seat].y});
  });
  if (rest.length) chips.push({kind:'work',x:456,y:80,items:rest});
  for (const kind of ['ready','mine','blocked']) {
    const row = (narrow ? FORGE_NARROW : FORGE_ROWS)[kind], list = house[kind], shown = list.length > row.cap ? row.cap - 1 : list.length;
    list.slice(0,shown).forEach((item,i) => placed.set(houseKey(item),{key:houseKey(item),item,kind,x:row.x + row.step * i,y:row.y}));
    // Above the heads, where a phone's wider-than-a-slot chip covers no android.
    if (shown < list.length) chips.push({kind,x:Math.min(458,Math.max(32,row.x + row.step * shown)),y:row.y - 88,items:list.slice(shown)});
  }
  return {placed,chips};
}

export { FORGE_ROWS, FORGE_NARROW, FORGE_SEATS, FORGE_CAST, FORGE_POST, FORGE_FPS, FORGE_COLOURS, forgeHash, forgeProject, forgeColours, forgeColour, forgeLayout };
