// Where everything stands in the Forge's street: the queue's zones, at the queue's height. Pure, in layout pixels.
import { houseKey, houseLayout } from './queue-layout.js';

const FORGE_COLOURS = ['#e8565c','#3fb4ec','#8fd92a','#ec7fc0','#f0902c','#b48cff','#3fe0c0','#c2905a','#f2f2f8','#7c8cff'];
const forgeHash = s => { let n = 2166136261; for (const c of String(s)) n = Math.imul(n ^ c.codePointAt(0),16777619) >>> 0; return n; };
const forgeProject = item => item.project_slug || '';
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

const SIDES = ['ready','scheduled','mine','blocked'], LABEL = 22, NAMED = 88, APART = 8;
// A card keeps its station between readings; a freed one goes to a card still without.
const forgeSeats = new Map();
function seatCards(work, places) {
  const here = new Set(work.map(houseKey));
  forgeSeats.forEach((seat,key) => { if (!here.has(key) || seat >= places) forgeSeats.delete(key); });
  const used = new Set(forgeSeats.values()), rest = [];
  work.forEach(item => {
    const key = houseKey(item); if (forgeSeats.has(key)) return;
    let seat = 0; while (used.has(seat)) seat++;
    if (seat >= places) return rest.push(item);
    used.add(seat); forgeSeats.set(key,seat);
  });
  return rest;
}

// `z`: how many CSS pixels a layout pixel takes. Enlarged, the street grows until everybody has a place.
function forgeLayout(house, desks, {width, big = false, tall = 0}) {
  const z = big && width >= 1120 ? 2 : 1, W = Math.max(300,Math.floor(width / z)), counts = Object.fromEntries(SIDES.map(kind => [kind,house[kind].length]));
  const total = Math.max(1,desks.drawn || 0,desks.open || 0,house.work.length), base = houseLayout({width:W,max:total,counts});
  const vertical = big ? W < 520 : base.vertical, half = Math.floor(W / 2);
  const yard = vertical ? half : Math.round(Math.min(210,Math.max(132,W * .17))), wait = vertical ? W - half : Math.round(Math.min(230,Math.max(170,W * .19)));
  const officeW = vertical ? W : W - yard - wait, minRow = big ? 78 : vertical ? 46 : 60, minPitch = big ? 62 : 54;
  const per = w => Math.max(1,Math.floor((w - 6) / (big ? 50 : 44))), needs = (kind,w) => LABEL + 16 + Math.ceil(Math.max(1,counts[kind]) / per(w)) * 78 + 4;
  const workNeeds = w => LABEL + Math.ceil(total / Math.floor((w - 8) / minPitch)) * minRow + 6;
  let H, rooms;
  if (vertical) {
    const top = big ? Math.max(needs('ready',half),needs('scheduled',half)) : 88, low = big ? Math.max(needs('mine',half),needs('blocked',half)) : 86;
    H = Math.round(big ? Math.max(tall / z,top + low + workNeeds(W)) : base.height);
    const y = H - low;
    rooms = {ready:{x:0,y:0,w:half,h:top},scheduled:{x:half,y:0,w:W - half,h:top},work:{x:0,y:top,w:W,h:y - top},mine:{x:0,y,w:half,h:low},blocked:{x:half,y,w:W - half,h:low},exit:{x:W - 28,y:top,w:20,h:26}};
  } else {
    const top = big ? Math.max(needs('ready',yard),needs('mine',wait)) : 0, low = big ? Math.max(needs('scheduled',yard),needs('blocked',wait)) : 0;
    H = Math.round(big ? Math.max(tall / z,top + low,workNeeds(officeW)) : base.height);
    const mid = Math.round(big ? Math.max(top,Math.min(H - low,H / 2)) : H / 2), x = yard + officeW;
    rooms = {ready:{x:0,y:0,w:yard,h:mid},scheduled:{x:0,y:mid,w:yard,h:H - mid},work:{x:yard,y:0,w:officeW,h:H},mine:{x,y:0,w:wait,h:mid},blocked:{x,y:mid,w:wait,h:H - mid},exit:{x:x - 40,y:0,w:28,h:46}};
  }

  // Each place has a front at its back. One goes from place to place by a crossing (`side`) or by a door in a front (`face`);
  // `pa` and `pb` are where one stands on either side.
  const front = vertical ? 36 : 46, walls = {ready:front,scheduled:front,work:vertical ? 26 : 46,mine:front,blocked:front}, feet = r => r.y + (big ? LABEL + 66 : r.h - (vertical ? 9 : 30)), doors = [];
  const side = (a, b, x, y) => doors.push({type:'side',a,b,x,y,pa:{x:a === 'street' ? -40 : x - 9,y},pb:{x:x + 9,y}});
  const face = (a, b, x, inside) => { const y = rooms[b].y + walls[b]; doors.push({type:'face',a,b,x,y,pa:{x,y:inside ? y : rooms[b].y - 3},pb:{x,y:y + 5}}); };
  side('street','ready',0,feet(rooms.ready));
  if (vertical) { side('ready','scheduled',half,feet(rooms.ready)); face('ready','work',half - 24); face('work','mine',half - 16); face('work','blocked',W - 18); }
  else { side('ready','work',yard,feet(rooms.ready)); face('ready','scheduled',yard - 24); side('work','mine',rooms.mine.x,feet(rooms.mine)); side('work','blocked',rooms.blocked.x,feet(rooms.blocked)); }
  face('exit','work',rooms.exit.x + rooms.exit.w / 2,true);
  // The metro stands clear of the zone's title.
  const entrance = Math.min(60,rooms.ready.w - 100), metro = {x:rooms.ready.w - entrance - 7,y:0,w:entrance,h:front};

  // Stations: the number of rows that leaves each hero the most room. Neighbouring rows look opposite ways.
  const work = rooms.work, inner = work.w - 8, most = Math.max(1,Math.floor(inner / minPitch)), lines = Math.max(1,Math.floor((work.h - LABEL) / minRow));
  let rows = lines, best = 0;
  for (let r = 1; r <= lines; r++) {
    const cols = Math.ceil(total / r), room = Math.min(inner / cols / 62,(work.h - LABEL) / r / (vertical ? 52 : 84));
    if (cols <= most && room > best + .01) { best = room; rows = r; }
  }
  const cols = Math.min(most,Math.ceil(total / rows)), places = Math.min(total,cols * rows), pitch = inner / cols, rowH = (work.h - LABEL) / rows;
  const roomy = rowH >= 74;
  // Close neighbours are drawn smaller, flames included, so that nobody touches anybody.
  const scale = big || roomy && !vertical && pitch >= 58 ? 1 : Math.max(.6,Math.min(.8,Math.floor(Math.min(pitch / 78,(rowH - 12) / 61) * 20) / 20));
  // `name`: how wide the project's plate may be under the feet, in CSS pixels; 0 shows the logo alone.
  // Without room under the feet, that logo sits at the back foot.
  const spot = (x, y, dir, scale, under, pitch, rowH) => ({x:Math.round(x),y:Math.round(y),dir,scale,under,flame:under ? .7 : .5,name:under && pitch * z >= NAMED ? Math.floor(Math.min(pitch * z - APART,130)) : 0,w:Math.floor(Math.min(big ? 60 : 46,pitch - 2)),h:Math.floor(Math.min(big ? 56 : 50,rowH - 5))});
  const seats = Array.from({length:places},(_,i) => { const row = i % rows, col = Math.floor(i / rows);
    return spot(work.x + 4 + pitch * (col + .5) + (row % 2 ? 1 : -1) * (pitch * z >= NAMED ? 5 : 11 * scale),work.y + LABEL + rowH * row + Math.min(rowH - (roomy ? 30 : 8),rowH / 2 + 34),row % 2 ? -1 : 1,scale,roomy,pitch,rowH); });
  const rest = seatCards(house.work,places), placed = new Map(), chips = [];
  house.work.forEach(item => { const key = houseKey(item), seat = forgeSeats.get(key); if (seat != null) placed.set(key,{key,item,kind:'work',seat,...seats[seat]}); });
  if (rest.length) chips.push({kind:'work',items:rest,x:rooms.exit.x - 98,y:work.y + 13});

  // The other zones: one row, or as many as needed when enlarged. Ready cards queue at the edge of the work zone.
  for (const kind of SIDES) {
    const r = rooms[kind], list = house[kind], n = per(r.w), shown = !big && list.length > n ? n - 1 : list.length, roomy = big || !vertical;
    const step = Math.min(roomy ? 130 : 92,(r.w - 8) / Math.min(n,Math.max(1,shown < list.length ? n : list.length)));
    const at = i => {
      const x = 4 + step * (i % n + .5), y = big ? LABEL + 16 + 78 * (Math.floor(i / n) + 1) - 28 : r.h - (roomy ? 30 : 9);
      return spot(kind === 'ready' && !vertical ? r.x + r.w - x : r.x + x,r.y + y,1,big ? 1 : .8,roomy,step,big ? 78 : 60);
    };
    list.slice(0,shown).forEach((item,i) => placed.set(houseKey(item),{key:houseKey(item),item,kind,...at(i)}));
    if (shown < list.length) chips.push({kind,items:list.slice(shown),x:at(shown).x,y:at(shown).y - 18});
  }
  return {width:W,height:H,z,vertical,big,rooms,walls,doors,metro,seats,placed,chips};
}

// The way from a place to another, crossing by crossing. `inside`: that step is walked behind the doors.
function forgeWay(doors, from, to) {
  const reached = new Map([[from,null]]), queue = [from], way = [];
  while (queue.length && !reached.has(to)) { const at = queue.shift(); doors.forEach(d => { const next = d.a === at ? d.b : d.b === at ? d.a : null; if (next && !reached.has(next)) { reached.set(next,{at,d}); queue.push(next); } }); }
  for (let room = to; reached.get(room); room = reached.get(room).at) { const {d} = reached.get(room), [before,after] = d.b === room ? [d.pa,d.pb] : [d.pb,d.pa]; way.unshift(before,{...after,room,inside:d.type === 'face'}); }
  return way;
}

export { forgeHash, forgeProject, forgeColour, forgeLayout, forgeWay };
