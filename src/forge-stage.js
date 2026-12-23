// The Forge's drawing: a pixel-art workshop on one 640 × 400 canvas, one android per card. No React here.
import { houseKey, houseMoves } from './queue-layout.js';
import { FORGE_CAST, FORGE_COLOURS, FORGE_FPS, FORGE_POST, FORGE_ROWS, FORGE_SEATS, forgeHash, forgeProject } from './forge-layout.js';

const forgeRnd = i => (Math.sin(i * 127.1) * 43758.5453 % 1 + 1) % 1;
// The drawing and the movement: androids walk from where they are to where the last reading puts them.
export function forgeStage(canvas, root) {
  const main = canvas.getContext('2d'), actors = new Map(), tints = new Map(), rnd = forgeRnd;
  let g = main, art = null, picked = null, colours = new Map(), previous = null, chips = [], frame = 0, last = 0, seen = true;
  const R = (x,y,w,ht,fill) => { g.fillStyle = fill; g.fillRect(Math.round(x),Math.round(y),w,ht); };
  const O = (x,y,r,fill) => { for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); R(x - w,y + j,w * 2,1,fill); } };
  // The decor that never moves, drawn once.
  function paintDecor() {
    R(0,0,640,400,'#140f22');
    for (let ty = 96; ty < 400; ty += 32) for (let tx = 0; tx < 640; tx += 32) {
      const k = rnd(tx * 7 + ty);
      R(tx,ty,32,32,['#2c2250','#2f2454','#2a204c'][k * 3 | 0]); R(tx,ty,32,1,'#41326e'); R(tx,ty,1,32,'#3a2c63'); R(tx + 31,ty,1,32,'#1d1638'); R(tx,ty + 31,32,1,'#1d1638');
      for (const [a,d] of [[3,3],[27,3],[3,27],[27,27]]) { R(tx + a,ty + d,2,2,'#1d1638'); R(tx + a,ty + d,1,1,'#584694'); }
      if (k > .8) { R(tx + 9,ty + 12,8,1,'#1d1638'); R(tx + 16,ty + 13,5,1,'#1d1638'); R(tx + 20,ty + 14,1,5,'#1d1638'); }
      for (let s = 0; s < 6; s++) R(tx + rnd(tx + ty + s) * 30,ty + rnd(tx * 3 + s) * 30,1,1,'#3d2f6b');
    }
    for (let x = 0; x < 640; x += 8) {
      const ht = 84 + rnd(x) * 20 | 0;
      R(x,0,8,ht,'#1c1434'); R(x,ht - 10,8,7,'#3a2b62'); R(x + 1,ht - 12,6,2,'#55408a'); R(x,ht - 3,8,4,'#120d24');
      for (let s = 0; s < 9; s++) R(x + rnd(x + s) * 7,rnd(x * 5 + s) * (ht - 14),2 + rnd(s + x) * 4 | 0,2,['#261b46','#2e2254','#150f2a'][s % 3]);
    }
    for (const [x,y] of [[20,70],[178,62],[332,74],[470,58]]) for (const [dx,ht] of [[0,26],[7,38],[15,22]]) {
      R(x + dx,y + 24 - ht,7,ht,'#5d8f1e'); R(x + dx + 1,y + 21 - ht,4,3,'#b6ff3b'); R(x + dx + 1,y + 24 - ht,2,ht,'#d9ff8a'); R(x + dx + 5,y + 24 - ht,2,ht,'#3d6312');
    }
    R(0,30,480,9,'#4a4368'); R(0,30,480,2,'#8a83ad'); R(0,37,480,2,'#2a2542');
    for (let x = 14; x < 480; x += 56) { R(x,28,7,13,'#6c648f'); R(x + 1,28,2,13,'#aaa3c9'); }
    // The furnace.
    R(222,20,76,84,'#4a2c3a'); R(226,16,68,6,'#6a4050');
    for (let ry = 24; ry < 100; ry += 10) for (let rx = 224; rx < 280; rx += 18) { const o = ((ry / 10) % 2) * 9; R(rx + o,ry,16,8,'#5c3646'); R(rx + o,ry,16,2,'#7a4a5a'); }
    R(238,58,44,46,'#160a10'); R(234,54,52,6,'#8a8fa8');
    // Outside: the cave mouth, the sky, the mountains and the cliff the water falls from.
    g.save(); g.beginPath(); g.moveTo(496,400); g.lineTo(496,150); g.quadraticCurveTo(505,30,590,16); g.lineTo(640,12); g.lineTo(640,400); g.clip();
    ['#4a3f86','#6a4a8e','#9a5f8c','#d17f70','#eea65e','#f8cc75','#fbe39a'].forEach((f,i) => R(490,i * 30,150,31,f)); O(604,150,16,'#fff3c4');
    for (const [x,y] of [[540,70],[600,50]]) { O(x,y,6,'#fbe3c4'); O(x + 9,y + 2,5,'#fbe3c4'); O(x - 9,y + 3,4,'#fbe3c4'); }
    for (let x = 490; x < 640; x++) { R(x,186 - Math.abs((x % 80) - 40),1,220,'#8a5a86'); R(x,226 - Math.abs(((x + 30) % 56) - 28),1,180,'#5c3d72'); }
    for (let x = 490; x < 640; x += 7) { const ht = 10 + rnd(x) * 14 | 0; for (let j = 0; j < ht; j += 3) R(x - j / 4,262 - ht + j,1 + j / 2,3,'#2f4a3a'); }
    R(490,262,150,140,'#33285a');
    R(586,150,54,200,'#4d3a6e'); for (let s = 0; s < 90; s++) R(588 + rnd(s) * 48,156 + rnd(s + 9) * 190,8,3,s % 3 ? '#65508a' : '#33264f');
    R(584,144,56,10,'#5f9a2a'); for (let x = 586; x < 640; x += 5) R(x,150,3,4 + rnd(x) * 8,'#5f9a2a'); R(584,144,56,3,'#8fd92a');
    g.restore();
    g.strokeStyle = '#120d24'; g.lineWidth = 22; g.beginPath(); g.moveTo(492,286); g.lineTo(494,150); g.quadraticCurveTo(505,30,590,14); g.lineTo(650,8); g.stroke();
    g.strokeStyle = '#3a2b62'; g.lineWidth = 12; g.stroke();
    for (let s = 0; s < 34; s++) { const u = s / 34, x = u < .4 ? 492 + u * 5 : 494 + (u - .4) * 240, y = u < .4 ? 286 - u * 340 : 150 - Math.sin((u - .4) * 2.6) * 136; O(x + (rnd(s) - .5) * 10,y + (rnd(s + 3) - .5) * 8,3 + rnd(s + 7) * 4 | 0,s % 2 ? '#4d3a7c' : '#2a1f4a'); }
    // The bridge out.
    R(472,296,168,26,'#5a4470'); for (let x = 472; x < 640; x += 14) { R(x,296,12,26,'#7a5a6a'); R(x,296,12,3,'#a8808a'); R(x + 5,302,2,2,'#2a1f3a'); R(x + 5,314,2,2,'#2a1f3a'); }
    for (let x = 478; x < 640; x += 28) { R(x,274,4,24,'#3a2b4a'); R(x,274,4,2,'#a8808a'); R(x,318,4,16,'#3a2b4a'); }
    R(472,278,168,3,'#c2905a'); R(472,322,168,6,'#2a1f3a');
    // Waiting for a desk: the rope at the entrance. Waiting for the owner: the yellow floor. Stopped: the dull mat.
    R(8,368,208,6,'#201840'); for (let x = 10; x < 216; x += 40) { R(x,366,4,18,'#8a83ad'); R(x - 1,364,6,4,'#ffd45a'); } R(12,370,200,3,'#c2455a');
    R(232,330,156,48,'#7a5a18'); R(235,333,150,42,'#a57c1e'); for (let x = 240; x < 380; x += 12) R(x,337,6,34,'#b98d28');
    R(394,336,112,42,'#1d1638'); R(397,339,106,36,'#3a3160'); for (let x = 402; x < 498; x += 16) R(x,342,2,30,'#2a2247');
  }
  const pose = Object.assign(document.createElement('canvas'),{width:96,height:88}).getContext('2d');
  const decor = document.createElement('canvas'); decor.width = 640; decor.height = 400;
  g = decor.getContext('2d'); paintDecor(); g = main;
  // The machine of a station; t stands still when nobody works there.
  function station(x, y, job, t) {
    R(x + 24,y + 52,44,6,'rgba(0,0,0,.35)');
    if (job === 0) {
      R(x + 34,y + 36,26,7,'#aab0c8'); R(x + 34,y + 36,26,2,'#e4e8f8'); R(x + 28,y + 37,8,4,'#8a90a8'); R(x + 40,y + 43,14,9,'#666c86'); R(x + 36,y + 50,22,6,'#8a90a8');
      R(x + 44,y + 33,10,3,(t * 4 | 0) % 2 ? '#ffd45a' : '#ff7a2b');
      const hit = (t * 10) % 12;
      if (hit >= 6 && hit < 9.5) for (let k = 0; k < 14; k++) { const a = (hit - 6) / 3.5, d = rnd(k) * 3.14; R(x + 48 + Math.cos(d) * a * 24,y + 33 - Math.sin(d) * a * 20,2,2,k % 2 ? '#fff2b0' : '#ffa23b'); }
    } else if (job === 1) {
      R(x + 30,y + 40,38,14,'#4a4368'); R(x + 30,y + 40,38,3,'#8a83ad'); R(x + 34,y + 32,30,8,'#7d86a8'); R(x + 36,y + 34,4,4,'#3b415c'); R(x + 56,y + 34,4,4,'#3b415c');
      O(x + 42,y + 30,(t * 20 | 0) % 3 + 2,'rgba(150,235,255,.55)');
      for (let k = 0; k < 16; k++) { const a = (t * 1.6 + k / 16) % 1; R(x + 42 + (rnd(k) - .5) * 40 * a,y + 30 - Math.sin(a * 3.14) * 20 * rnd(k + 3) + a * 14,2,2,a < .5 ? '#f0ffff' : '#5fd4f5'); }
    } else if (job === 2) {
      R(x + 32,y + 44,36,10,'#3a3160'); R(x + 32,y + 44,36,3,'#6c5aa8'); R(x + 44,y + 52,12,6,'#2a2247');
      R(x + 34,y + 10,32,34,'rgba(110,255,190,.14)'); R(x + 34,y + 10,32,1,'#7dffc0');
      for (let k = 0; k < 6; k++) R(x + 37,y + 14 + k * 5,6 + ((k * 7 + (t * 5 | 0)) % 20),2,'#7dffc0');
      R(x + 34,y + 10 + (t * 30 % 34),32,1,'#e0fff0');
    } else if (job === 4) {
      R(x + 36,y + 40,24,14,'#4a4368'); R(x + 36,y + 40,24,2,'#8a83ad'); O(x + 48,y + 34,11,'#8a83ad'); O(x + 48,y + 34,8,'#c9cbe0');
      for (let k = 0; k < 4; k++) { const a = t * 9 + k * 1.57; R(x + 47 + Math.cos(a) * 6,y + 33 + Math.sin(a) * 6,2,2,'#6c648f'); }
      O(x + 48,y + 34,2,'#2a2247');
      for (let k = 0; k < 16; k++) { const u = (t * 2.2 + rnd(k)) % 1; R(x + 38 - u * 22 * rnd(k + 2),y + 28 - Math.sin(u * 2.6) * 18 * rnd(k + 4) + u * 12,2,2,u < .4 ? '#fff2b0' : '#ff9a2b'); }
    } else if (job === 5) {
      R(x + 38,y + 18,34,28,'#1d3f7a'); R(x + 38,y + 18,34,2,'#7fb4ff'); R(x + 42,y + 24,14,1,'#a9d0ff'); R(x + 42,y + 24,1,14,'#a9d0ff'); R(x + 42,y + 38,24,1,'#a9d0ff'); O(x + 62,y + 30,5,'#a9d0ff'); O(x + 62,y + 30,4,'#1d3f7a');
      R(x + 42 + (t * 9 % 26),y + 21,2,22,'#e0f0ff'); R(x + 42,y + 46,3,10,'#3a3160'); R(x + 65,y + 46,3,10,'#3a3160');
    } else {
      const paint = FORGE_COLOURS[(t / 4 | 0) % 6], old = FORGE_COLOURS[((t / 4 | 0) + 5) % 6], u = (t / 4) % 1;
      R(x + 34,y - 2,36,58,'rgba(140,210,255,.16)'); R(x + 34,y - 2,36,2,'#aaa3c9'); R(x + 34,y - 2,2,58,'#6c648f'); R(x + 68,y - 2,2,58,'#6c648f'); R(x + 51,y,2,12,'#8a90a8');
      R(x + 45,y + 12,14,26,'#140f22'); R(x + 46,y + 13,12,24,old); R(x + 46,y + 13,12,24 * u | 0,paint); R(x + 48,y + 14,2,22,'rgba(255,255,255,.5)');
      g.save(); g.globalAlpha *= .5; for (let k = 0; k < 14; k++) { const q = (t * 1.5 + k / 14) % 1; O(x + 30 + q * 18,y + 24 + (rnd(k) - .5) * 22 * q,1 + q * 3 | 0,paint); } g.restore();
    }
  }
  function gear(x, y, r, a, fill) { for (let k = 0; k < 8; k++) { const b = a + k * .785; R(x + Math.cos(b) * r - 3,y + Math.sin(b) * r - 3,6,6,fill); } O(x,y,r,fill); O(x,y,r * .55 | 0,'#2a2247'); O(x,y,3,'#aaa3c9'); }
  // Gears, fire, smoke, waterfall, birds, conveyor and drone.
  function scenery(t) {
    gear(112,58,18,t,'#6c648f'); gear(140,80,11,-t * 1.6 + .4,'#8a83ad'); gear(404,66,16,-t,'#6c648f');
    for (let k = 0; k < 22; k++) { const u = (t * 1.4 + rnd(k)) % 1, ht = 28 * (1 - u); R(242 + rnd(k + 5) * 34 + Math.sin(t * 6 + k) * 2,104 - u * 38 - ht / 4,4,ht / 3 + 2,u < .35 ? '#fff0a8' : u < .65 ? '#ffa23b' : '#e0453a'); }
    g.fillStyle = `rgba(255,140,50,${.1 + Math.sin(t * 9) * .02 + Math.sin(t * 5) * .02})`; g.beginPath(); g.ellipse(260,112,74,30,0,0,7); g.fill();
    for (let k = 0; k < 10; k++) { const u = (t * .35 + k / 10) % 1; O(452 + Math.sin(k + t) * 6,96 - u * 62,3 + u * 9 | 0,`rgba(220,215,240,${.28 * (1 - u)})`); }
    for (let x = 0; x < 18; x++) { R(592 + x,152,1,208,x % 4 ? '#4aa8d8' : '#7cc8ea'); for (let k = 0; k < 5; k++) R(592 + x,152 + (k * 43 + t * 120 + rnd(x) * 60) % 200,1,7 + rnd(x + k) * 8,'#e8f8ff'); }
    R(590,150,22,4,'#e8f8ff'); R(512,362,128,38,'#2f7fb4');
    for (let k = 0; k < 16; k++) { const u = (t * .5 + rnd(k)) % 1; R(601 + (k % 2 ? 1 : -1) * u * 70,366 + rnd(k + 2) * 30,10 * (1 - u) + 2 | 0,2,'#bfe8fa'); }
    for (let k = 0; k < 20; k++) { const u = (t * .9 + rnd(k)) % 1; O(601 + (rnd(k + 7) - .5) * 40,364 - u * 22,2 + (1 - u) * 4 | 0,`rgba(235,250,255,${.75 * (1 - u)})`); }
    g.drawImage(decor,472,272,168,62,472,272,168,62);
    for (let x = 0; x < 18; x += 3) R(592 + x,328 + (t * 90 + x * 7) % 28,2,6,'#e8f8ff');
    for (let k = 0; k < 3; k++) { const x = 520 + ((t * 14 + k * 40) % 120), y = 60 + k * 22 + Math.sin(t + k) * 5, flap = (t * 5 + k | 0) % 2 ? -3 : 3; R(x,y,3,2,'#3a2b52'); R(x - 4,y + flap,4,2,'#3a2b52'); R(x + 3,y + flap,4,2,'#3a2b52'); }
    R(0,286,470,12,'#161128'); R(0,286,470,2,'#6c648f'); R(0,296,470,2,'#4a4368');
    for (let x = 0; x < 466; x += 14) { const p = x + (t * 22 % 14); R(p,289,3,6,'#8fd92a'); R(p + 3,291,2,2,'#8fd92a'); }
    const x = (t * 40 % 720) - 40, y = 108 + Math.sin(t * 3) * 6 | 0;
    R(x,y,20,10,'#c9cbe0'); R(x,y,20,3,'#f0f2ff'); R(x + 13,y + 4,5,4,(t * 3 | 0) % 2 ? '#ff6b6b' : '#7a2a36'); R(x + 5,y + 10,10,6,'#8fd92a');
    for (const o of [-6,16]) { const blade = (t * 20 | 0) % 2 ? 12 : 5; R(x + o + 5 - blade / 2,y - 4,blade,2,'#fff'); R(x + o + 4,y - 3,2,4,'#666a8c'); }
  }
  // The sheet filled with one colour, drawn one pixel around the sprite: the outline of its project.
  function tint(cast, colour) {
    const key = cast + colour;
    if (!tints.has(key)) {
      const sheet = art[cast], copy = document.createElement('canvas'); copy.width = sheet.width; copy.height = sheet.height;
      const z = copy.getContext('2d'); z.drawImage(sheet,0,0); z.globalCompositeOperation = 'source-in'; z.fillStyle = colour; z.fillRect(0,0,copy.width,copy.height);
      tints.set(key,copy);
    }
    return tints.get(key);
  }
  const alphaOf = a => (picked != null && a.project !== picked ? .18 : 1) * (a.kind === 'blocked' && !a.path.length ? .55 : 1);
  const busy = a => a.kind === 'work' && !a.item.stale && a.item.activity !== 'idle';
  function android(a, t) {
    const here = !a.path.length, colour = colours.get(a.project) || FORGE_COLOURS[0], courier = a.cast === 2, working = here && busy(a), pacing = working && courier;
    let row = 2, fps = 5, flip = a.kind === 'mine' || a.kind === 'blocked', load = false;
    if (!here) { row = a.run && courier ? 1 : 0; fps = a.run ? 20 : 13; flip = a.left; load = a.run; }
    else if (pacing) { row = 0; fps = 11; flip = a.back; load = !a.back; }
    else if (working) { row = 1; fps = FORGE_FPS[a.cast]; }
    const cx = Math.round(a.x), fy = Math.round(a.y), f = ((t + a.phase) * fps | 0) % 12;
    g.save(); g.globalAlpha = alphaOf(a);
    g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(cx,fy,17,5,0,0,7); g.fill();
    g.strokeStyle = colour; g.lineWidth = 2; g.beginPath(); g.ellipse(cx,fy,16,5,0,0,7); g.stroke();
    if (working && (a.cast === 1 || a.cast === 5)) { R(cx - 13,fy - 24,20,5,'#6c5aa8'); R(cx - 9,fy - 19,4,17,'#3a3160'); R(cx + 1,fy - 19,4,17,'#3a3160'); }
    // Body and outline are put together first, so a faded android does not turn into its project's colour.
    const scene = g; g = pose; g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,96,88); g.translate(48,8); if (flip) g.scale(-1,1);
    if (art) {
      const outline = tint(a.cast,colour);
      for (const [ox,oy] of [[1,0],[-1,0],[0,1],[0,-1]]) g.drawImage(outline,f * 80,row * 80,80,80,-40 + ox,oy,80,80);
      g.drawImage(art[a.cast],f * 80,row * 80,80,80,-40,0,80,80);
    }
    // The crate carried out.
    if (load) { R(-15,22,9,17,'#140f22'); R(-14,23,7,15,'#8fd92a'); R(-13,25,2,11,'#d9ff8a'); R(-15,22,9,2,'#aab0c8'); }
    g = scene; g.drawImage(pose.canvas,cx - 48,fy - 81);
    g.restore();
    // Only the owner's cards call, with the bouncing « ! ».
    if (a.kind === 'mine' && here && !a.vanish) {
      const b = Math.sin(t * 4 + a.phase * 7) * 3 | 0;
      g.save(); g.globalAlpha = alphaOf(a);
      R(cx - 8,fy - 94 + b,16,20,'#140f22'); R(cx - 6,fy - 92 + b,12,16,'#ffd45a'); R(cx - 1,fy - 89 + b,3,7,'#140f22'); R(cx - 1,fy - 80 + b,3,3,'#140f22');
      g.restore();
    }
  }
  function draw(t) {
    g.drawImage(decor,0,0); scenery(t);
    const floor = [];
    actors.forEach(a => {
      const post = a.kind === 'work' && !a.vanish && FORGE_POST[a.cast];
      if (post) { const seat = FORGE_SEATS[a.seat]; floor.push([seat.y,0,() => { g.save(); g.globalAlpha = alphaOf(a); station(seat.x + post[1],seat.y - 52,post[0],busy(a) && !a.path.length ? t + a.phase : 0); g.restore(); }]); }
      floor.push([a.y,1,() => android(a,t)]);
    });
    floor.sort((a,b) => a[0] - b[0] || a[1] - b[1]).forEach(part => part[2]());
    // Fireflies, above everyone.
    for (let k = 0; k < 44; k++) { const s = 8 + k % 5 * 5; R((rnd(k) * 480 + t * 7 + Math.sin(t + k) * 6) % 480,400 - (rnd(k + 1) * 400 + t * s) % 390,k % 7 ? 1 : 2,k % 7 ? 1 : 2,k % 3 ? '#b6ff3b' : '#ffd45a'); }
  }
  // Along the floor when the height does not change, else through the aisle above the conveyor.
  const way = (from, to) => Math.abs(from.y - to.y) < 2 ? [{x:to.x,y:to.y}] : [{x:from.x,y:282},{x:to.x,y:282},{x:to.x,y:to.y}];
  const length = (from, path) => path.reduce((sum,p,i) => sum + Math.hypot(p.x - (i ? path[i - 1] : from).x,p.y - (i ? path[i - 1] : from).y),0);
  function send(a, path, speed, run) { a.path = path; a.speed = Math.max(speed,length(a,path) / 5); a.run = !!run; a.pace = 0; a.back = false; }
  // A new reading. The first one puts everybody in place; afterwards nobody jumps.
  function update(house, layout, pick, palette) {
    picked = pick; colours = palette; chips = layout.chips;
    const first = !previous, moves = new Map((previous ? houseMoves(previous,house) : []).map(m => [m.key,m]));
    previous = house;
    layout.placed.forEach((to,key) => {
      let a = actors.get(key);
      if (!a) {
        const hash = forgeHash(key);
        // Someone new comes in by the entrance, on the left.
        a = {key,cast:hash % FORGE_CAST.length,phase:(hash % 97) / 40,x:first ? to.x : -30,y:to.y,home:null,path:[],pace:0};
        actors.set(key,a);
      }
      const moved = !a.home || a.home.x !== to.x || a.home.y !== to.y;
      Object.assign(a,{item:to.item,kind:to.kind,seat:to.seat,project:forgeProject(to.item),home:{x:to.x,y:to.y}});
      if (a.vanish || moved) { a.vanish = false; if (first) { a.x = to.x; a.y = to.y; } else send(a,a.x < 0 && to.y < 282 ? [{x:8,y:282},{x:to.x,y:282},{x:to.x,y:to.y}] : way(a,to),90); }
    });
    actors.forEach((a,key) => {
      if (layout.placed.has(key) || a.vanish) return;
      a.vanish = true;
      const move = moves.get(key), to = move && move.to;
      // Still waiting, only past the last place: to the « +N ».
      const hidden = chips.find(chip => chip.items.some(item => houseKey(item) === key));
      if (hidden) { a.kind = hidden.kind; send(a,way(a,{x:hidden.x,y:hidden.kind === 'work' ? FORGE_SEATS[0].y : FORGE_ROWS[hidden.kind].y}),90); }
      else if (to === 'away' || to === 'scheduled') send(a,way(a,{x:-40,y:a.y}),90);
      // Out over the bridge; a delivery runs, its crate in its arms.
      else send(a,[{x:a.x,y:282},{x:462,y:282},{x:492,y:318},{x:680,y:318}],to === 'delivered' ? 150 : 90,to === 'delivered');
    });
  }
  function step(dt) {
    actors.forEach((a,key) => {
      let left = a.speed * dt;
      while (a.path.length && left > 0) {
        const p = a.path[0], d = Math.hypot(p.x - a.x,p.y - a.y);
        if (Math.abs(p.x - a.x) > .5) a.left = p.x < a.x;
        if (d <= left) { a.x = p.x; a.y = p.y; left -= d; a.path.shift(); } else { a.x += (p.x - a.x) * left / d; a.y += (p.y - a.y) * left / d; left = 0; }
      }
      if (a.path.length) return;
      a.run = false;
      if (a.vanish) return void actors.delete(key);
      // The courier works on foot: to and fro in front of its station, shorter when the next one is taken.
      if (a.cast === 2 && busy(a)) {
        const seat = FORGE_SEATS[a.seat], next = Array.from(actors.values()).some(o => o !== a && o.kind === 'work' && FORGE_SEATS[o.seat] && FORGE_SEATS[o.seat].row === seat.row && FORGE_SEATS[o.seat].col === seat.col + 1);
        const reach = next ? (canvas.clientWidth < 560 ? 4 : 20) : 40;
        a.pace = Math.max(0,a.pace + (a.back ? -1 : 1) * 30 * dt);
        if (a.pace >= reach) { a.back = true; a.pace = Math.max(reach,a.pace - 60 * dt); } else if (a.pace <= 0) a.back = false;
        a.x = a.home.x + a.pace;
      } else if (Math.abs(a.x - a.home.x) > .5) send(a,[{x:a.home.x,y:a.home.y}],40);
    });
  }
  // Buttons and logos follow their android's feet.
  function follow() {
    let leaving = 0, walking = 0;
    actors.forEach(a => { if (a.vanish) leaving++; else if (a.path.length) walking++; });
    root.querySelectorAll('.forge-bot, .forge-logo').forEach(el => {
      const a = actors.get(el.dataset.key); if (!a) return;
      const left = (a.x / 6.4).toFixed(2) + '%', top = (a.y / 4).toFixed(2) + '%';
      if (el.style.left !== left) el.style.left = left;
      if (el.style.top !== top) el.style.top = top;
    });
    if (root.dataset.leaving !== String(leaving)) root.dataset.leaving = leaving;
    if (root.dataset.walking !== String(walking)) root.dataset.walking = walking;
  }
  const tick = now => {
    frame = requestAnimationFrame(tick);
    const dt = now - last; if (dt < 33) return; last = now;
    step(Math.min(dt,100) / 1000); draw(now / 1000); follow();
  };
  // The loop runs only while the drawing is on screen and the page visible.
  const run = () => {
    const on = seen && !document.hidden;
    if (on && !frame) { last = performance.now() - 34; frame = requestAnimationFrame(tick); }
    if (!on && frame) { cancelAnimationFrame(frame); frame = 0; }
  };
  const watch = new IntersectionObserver(list => { seen = list[list.length - 1].isIntersecting; run(); });
  watch.observe(canvas); document.addEventListener('visibilitychange',run); run();
  return {
    update:(...reading) => { update(...reading); follow(); },
    art:images => { art = images; },
    stop:() => { cancelAnimationFrame(frame); frame = 0; seen = false; watch.disconnect(); document.removeEventListener('visibilitychange',run); }
  };
}
