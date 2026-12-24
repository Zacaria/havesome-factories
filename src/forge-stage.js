// The Forge's drawing: one hero per card on a night roof, on one canvas. No React here.
import { houseKey, houseMoves } from './queue-layout.js';
import { forgeHash, forgeProject, forgeWay } from './forge-layout.js';
import { AURA, auraOf, auraOfFrame, HEADS, heroOf, heroSheet } from './forge-art.js';
import { forgeDecor, forgeDoor } from './forge-decor.js';

const NO_PROJECT = '#a39cc4', HALO = '#c9b2ff', CYAN = '#6ff2ff', INK = '#0b0918', FIGHT = 3.6;
const rnd = i => (Math.sin(i * 127.1) * 43758.5453 % 1 + 1) % 1;
// What a hero and its drone do along one fight (0 to 1): the hero's frame, the drone's.
const HERO = p => p < .45 ? 0 : p < .58 ? 4 : p < .72 ? 5 : p < .82 ? 6 : p < .9 ? 7 : 0;
const DRONE = (p, t) => p < .45 ? (t * 9 | 0) % 3 : p < .6 ? 3 : p < .66 ? 4 : p < .72 ? 5 : p < .8 ? 6 : p < .88 ? 7 : -1;

export function forgeStage(canvas, root) {
  const g = canvas.getContext('2d',{alpha:false}), actors = new Map(), opened = new Map();
  let art = null, layout = null, decor = null, decorKey = '', shut = [], picked = null, colours = new Map(), previous = null, nodes = [], spare = 0, frame = 0, last = 0, seen = true;
  // One layout pixel is two canvas pixels; everything drawn by hand sits on whole layout pixels.
  const R = (x,y,w,h,fill) => { g.fillStyle = fill; g.fillRect(Math.round(x),Math.round(y),w,h); };
  const ring = (x,y,rx,ry,fill,size = 1,from = 0,to = 1) => { const n = Math.ceil((rx + ry) * 3.2); for (let i = Math.floor(n * from); i < n * to; i++) { const a = i / n * Math.PI * 2; R(x + Math.cos(a) * rx - size / 2,y + Math.sin(a) * ry - size / 2,size,size,fill); } };

  const colourOf = a => a.project ? colours.get(a.project) || NO_PROJECT : NO_PROJECT;
  const fights = a => a.kind === 'work' && !a.path.length && !a.vanish && !a.item.stale && a.item.activity !== 'idle';
  const alphaOf = a => (picked != null && a.project !== picked ? .16 : 1) * (a.kind === 'scheduled' && !a.path.length ? .5 : 1) * (1 - a.gone);

  // The strike of each hero, from its place towards the drone. `p` goes from 0 to 1.
  function strike(a, p, to) {
    const {x,y,dir,scale:s} = a, at = (dx,dy) => [x + dir * dx * s,y + dy * s];
    if (a.hero === 'haiku') {
      for (let i = 0; i < 3; i++) ring(x,y - 4 - i * 5 * s,(24 - i * 4) * s,(7 - i) * s,i ? CYAN : '#e9ffff',i ? 1 : 2,(p * 1.3 + i * .3) % 1,(p * 1.3 + i * .3) % 1 + .5);
    } else if (a.hero === 'sonnet') {
      const [cx,cy] = at(8,-26);
      for (let i = 0; i < 46; i++) { const u = i / 46, b = -1.5 + u * 2.7; if (u > p * 1.6 || u < p * 1.6 - .95) continue; const thick = Math.sin(u * Math.PI) * 6 * s; for (let r = 0; r < thick + 1; r++) R(cx + dir * Math.cos(b) * (31 * s - r),cy + Math.sin(b) * (27 * s - r),1.5,1.5,r < 1 || r > thick - 1 ? '#38c8ff' : '#f2ffff'); }
    } else if (a.hero === 'opus') {
      const [hx,hy] = at(17,-36);
      for (let k = -1; k <= 1; k++) for (let i = 0; i < 16; i++) { const u = i / 15; if (u > p * 3) break; R(hx + (to.x - hx) * u,hy + (to.y - hy) * u + k * 5 * Math.sin(u * Math.PI),2,k ? 1 : 2,k ? '#8f9dff' : '#eafcff'); }
      if (p > .25) { ring(to.x,to.y,12 * s,12 * s,'#a878ff',1.5); ring(to.x,to.y,(9 + p * 2) * s,(9 + p * 2) * s,'#6f4dff',1); }
    } else if (a.hero === 'gpt') {
      const [mx,my] = at(26,-46), n = p < .6 ? 9 - p * 6 : 0;
      for (let i = 0; i < n; i++) R(mx + dir * i * 1.4 - 1,my - (n - i) / 2.4,2,Math.max(1,(n - i) / 1.2),i < 3 ? '#fff3c0' : i < 6 ? '#ffc53d' : '#ff7a18');
      for (let i = 0; i < 9; i++) { const u = i / 8; if (Math.abs(u - p * 1.8) < .3) R(mx + (to.x - mx) * u,my + (to.y - my) * u,3,1.5,'#ffd98a'); }
    } else {
      const [cx,cy] = at(33,-30);
      for (let i = 0; i < 2; i++) { const q = p - i * .25; if (q > 0) ring(cx,cy,(4 + q * 13) * s,(5 + q * 17) * s,i ? '#8f9dff' : CYAN,i ? 1 : 2); }
    }
  }
  // Opus is always surrounded by her screens: those behind her first, the others once she is drawn.
  function screens(a, t, front) {
    for (let i = 0; i < 4; i++) {
      const b = t * .7 + a.phase * 6 + i * Math.PI / 2, near = Math.sin(b); if (near > 0 !== front) continue;
      const w = near > 0 ? 9 : 7, h = near > 0 ? 7 : 5, x = Math.round(a.x + Math.cos(b) * 25 * a.scale - w / 2), y = Math.round(a.y - 34 * a.scale + near * 8 - h / 2);
      R(x,y,w,h,'#0d3550'); R(x,y,w,1,CYAN); R(x,y + h - 1,w,1,'#2f9fc4'); R(x,y,1,h,'#2f9fc4'); R(x + w - 1,y,1,h,'#2f9fc4'); R(x + 2,y + 2,w - 4 - (i + (t | 0)) % 3,1,CYAN); if (h > 5) R(x + 2,y + 4,w - 5,1,'#4cc4e6');
    }
  }
  function lightning(a, t) {
    const beat = Math.floor(t * 3 + a.phase * 9);
    for (let k = 0; k < 2; k++) {
      let x = a.x + (k ? 1 : -1) * (13 + rnd(beat + k) * 6) * a.scale, y = a.y - 58 * a.scale;
      for (let i = 0; i < 6; i++) { const nx = x + (rnd(beat * 3 + k * 7 + i) - .5) * 13, ny = y + 9 * a.scale; for (let j = 0; j <= 6; j++) R(x + (nx - x) * j / 6,y + (ny - y) * j / 6,1,2,i % 2 ? '#ffd9e2' : '#ffffff'); x = nx; y = ny; }
    }
  }
  // The halo behind the head of a card that thinks: a few dots, a whole ring, then a bright disc with rays. It turns
  // slowly and follows the head without jumping from frame to frame. Its dark edge keeps it apart from the flames.
  function halo(a, t, level, x, y, pose, flip) {
    const {r,at} = HEADS[a.hero], s = a.scale, to = [at[pose][0] * s * (flip ? -1 : 1),at[pose][1] * s], near = a.halo && !a.path.length ? .16 : 1;
    a.halo = to.map((v,i) => near === 1 ? v : a.halo[i] + (v - a.halo[i]) * near);
    const cx = x + a.halo[0], cy = y + a.halo[1], R0 = (r + [-1,0,2][level - 1]) * s, turn = t / 24 + a.phase;
    g.fillStyle = `rgba(140,100,255,${[.12,.3,.6][level - 1]})`; g.beginPath(); g.arc(cx,cy,R0,0,7); g.fill();
    if (level > 1) ring(cx,cy,R0,R0,INK,4);
    if (level > 1) ring(cx,cy,R0,R0,HALO,2);
    else for (let i = 0; i < 12; i++) { const b = (i / 12 + turn) * Math.PI * 2; const dx = cx + Math.cos(b) * R0, dy = cy + Math.sin(b) * R0; R(dx - 2,dy - 2,4,4,INK); R(dx - 1,dy - 1,2,2,(i + t / 1.5 | 0) % 12 < 4 ? '#f6f0ff' : HALO); }
    if (level === 3) for (let i = 0; i < 12; i++) { const b = (i / 12 + turn) * Math.PI * 2, long = i % 2 ? 2 : 5; for (let j = 0; j < long; j++) R(cx + Math.cos(b) * (R0 + 3 + j) - 1,cy + Math.sin(b) * (R0 + 3 + j) - 1,2,2,HALO); }
    // A light goes round the ring in eight seconds.
    if (level > 1) { const light = (t / 8 + a.phase) % 1; ring(cx,cy,R0,R0,'#f6f0ff',2,light,light + .09 * level); }
  }
  const sign = (a, fill, ink) => { const x = Math.round(a.x + 13 * a.scale), y = Math.round(a.y - 50 * a.scale) - 8; R(x - 1,y - 1,14,16,INK); R(x,y,12,14,fill); return (dx,dy,w,h) => R(x + dx,y + dy,w,h,ink); };

  function hero(a, t) {
    const here = !a.path.length, fighting = fights(a), p = fighting ? (t / FIGHT + a.phase) % 1 : 0, {dir,scale:s} = a, floats = a.hero === 'opus';
    let pose = fighting ? HERO(p) : 0, flip = here ? dir < 0 : a.left, dx = 0;
    if (!here) pose = floats ? 2 + (t * 5 | 0) % 2 : 1 + (t * (a.run ? 13 : 9) | 0) % 3;
    else if (fighting && a.hero === 'haiku' && p < .42) { dx = Math.sin(p / .42 * Math.PI * 2) * 5; pose = 1 + (t * 7 | 0) % 3; flip = Math.cos(p / .42 * Math.PI * 2) * dir < 0; }
    const grey = a.kind === 'blocked' && here, x = Math.round(a.x + dx), lift = floats ? Math.round(4 + Math.sin(t * 1.7 + a.phase * 9) * 2) : here && !fighting && a.kind !== 'blocked' && Math.sin(t * 2.4 + a.phase * 20) > .3 ? .5 : 0, y = Math.round(a.y) + 1 - lift;
    const sheet = heroSheet(art,a.hero,grey ? '#7d7a90' : colourOf(a),s), level = a.kind === 'scheduled' || grey ? 0 : auraOf(a.item);
    g.save(); g.globalAlpha = alphaOf(a);
    g.fillStyle = 'rgba(4,3,12,.6)'; g.beginPath(); g.ellipse(x,a.y,15 * s,4.5 * s,0,0,7); g.fill(); ring(x,a.y,16 * s,5 * s,colourOf(a),1.5);
    if (floats && fighting) screens(a,t,false);
    // The body and its flames are mirrored together; the flames stay behind, then the halo.
    g.save(); g.translate(x,y); if (flip) g.scale(-1,1);
    // Flames not yet drawn are made a few at a time, so that no frame waits for all of them.
    if (a.burns !== sheet) { a.burns = sheet; a.flames = null; }
    if (level) { const began = performance.now(), flames = auraOfFrame(sheet,pose,level,(t * 7 + a.phase * 5 | 0) % 3,!a.under,spare > 0 || !a.flames); spare -= performance.now() - began; if (flames) a.flames = flames; if (a.flames) g.drawImage(a.flames,-sheet.w / 4 - AURA.left,-sheet.h / 2 - AURA.top); }
    if (a.item.thinking && !a.vanish) { g.restore(); halo(a,t,a.item.thinking,x,y,pose,flip); g.save(); g.translate(x,y); if (flip) g.scale(-1,1); } else a.halo = null;
    if (grey) g.filter = 'brightness(.78) saturate(.4)';
    g.drawImage(sheet.canvas,pose * sheet.w,0,sheet.w,sheet.h,-sheet.w / 4,-sheet.h / 2,sheet.w / 2,sheet.h / 2);
    g.restore();
    if (level === 3) lightning(a,t);
    if (level) for (let i = 0; i < level * 2; i++) { const u = (t * .5 + rnd(i + a.phase * 50)) % 1; R(x + (rnd(i * 3 + a.phase * 9) - .5) * 38 * s,y - 12 - u * (34 + level * 9) * s,1,u < .5 ? 2 : 1,level === 3 ? '#ff7a8a' : '#ffd84a'); }
    if (floats && fighting) screens(a,t,true);
    // The parcel of a delivery.
    if (a.run) { const bx = x + (flip ? -15 : 7), by = y - 22 * s; R(bx - 1,by - 1,11,10,INK); R(bx,by,9,8,'#ffd98a'); R(bx + 4,by,1.5,8,'#3ddc97'); R(bx,by,9,1,'#fff6da'); }
    if (fighting) fight(a,t,p);
    if (here && !a.vanish) state(a,t,y);
    g.restore();
  }
  // The drone in front of a hero at work: it hovers, dives, breaks, and another one comes.
  function fight(a, t, p) {
    const {x,y,dir,scale:s} = a, high = a.hero === 'gpt' ? 45 : a.hero === 'opus' ? 38 : 31, q = p > .92 ? p - 1 : p, enter = Math.min(1,(q + .08) / .16);
    const to = {x:x + dir * (37 - (p > .45 && p < .6 ? (p - .45) * 30 : 0)) * s,y:y - high * s - (1 - enter) * 34 + (p < .6 || p > .9 ? Math.sin(t * 3.1 + a.phase * 20) * 2 : (p - .6) * 24)}, shape = p > .92 ? (t * 9 | 0) % 3 : DRONE(p,t);
    if (shape >= 0) {
      g.save(); g.globalAlpha *= shape === 7 ? .6 : Math.max(.15,enter); g.translate(Math.round(to.x),Math.round(to.y)); if (dir < 0) g.scale(-1,1);
      g.drawImage(art.drone,shape * 72,0,72,60,-18 * s,-15 * s,36 * s,30 * s); g.restore();
    }
    if (p >= .57 && p < .73) strike(a,(p - .57) / .16,to);
  }
  // What a card that is not fighting says: it waits on the owner, it is blocked, it sleeps, it gives no news.
  function state(a, t, y) {
    if (a.kind === 'mine' || a.kind === 'work' && a.item.stale) {
      const jump = a.kind === 'mine' ? Math.max(0,Math.sin(t * 3 + a.phase * 9)) * 3 : 0; g.save(); g.translate(0,-Math.round(jump));
      const ink = sign(a,'#ffc53d',INK); if (a.kind === 'mine') { ink(5,2,2,6); ink(5,10,2,2); } else { ink(3,2,6,2); ink(7,4,2,3); ink(5,7,2,2); ink(5,10,2,2); } g.restore();
    } else if (a.kind === 'blocked') {
      const w = 17 * a.scale; for (let i = 0; i < 4; i++) { const x = a.x - w + i * w * 2 / 3; R(x,a.y - 44 * a.scale,1.5,46 * a.scale,(t * 1.5 + i | 0) % 4 ? '#ff3b4e' : '#ff8a96'); }
      R(a.x - w - 2,a.y - 45 * a.scale,w * 2 + 5,2,'#8d1f35'); R(a.x - w - 2,a.y + 2,w * 2 + 5,2,'#8d1f35');
      const x = Math.round(a.x + 15 * a.scale), sy = Math.round(a.y - 47 * a.scale); for (let j = -7; j <= 7; j++) { const w = Math.round(Math.sqrt(52 - j * j)); if (w) R(x - w,sy + j,w * 2,1,'#ff3b4e'); } R(x - 4,sy - 1,8,3,'#fff');
    } else if (a.kind === 'scheduled') for (let i = 0; i < 2; i++) {
      const u = (t * .28 + a.phase * 3 + i * .5) % 1, x = Math.round(a.x + 11 + u * 6), zy = Math.round(y - 38 * a.scale - u * 12); g.globalAlpha = Math.sin(u * Math.PI) * .95; for (const [dx,dy,w] of [[0,0,5],[3,1,1],[2,2,1],[1,3,1],[0,4,5]]) R(x + dx,zy + dy,w,1,'#c9ccff');
    }
  }
  function draw(t) {
    g.setTransform(1,0,0,1,0,0); g.drawImage(decor,0,0); g.scale(2,2); g.imageSmoothingEnabled = false;
    const {width:W,height:H} = layout; spare = 6;
    for (let i = 0; i < Math.min(40,W / 16); i++) { const u = (t * (.9 + rnd(i) * .5) + rnd(i + 7)) % 1; g.fillStyle = 'rgba(160,190,255,.15)'; g.fillRect(rnd(i + 20) * W - u * 14,u * H,.5,7); }
    // A door opens when somebody comes near it.
    layout.doors.filter(d => d.kind).forEach(d => {
      const near = Array.from(actors.values()).some(a => a.path.length && [d.pa,d.pb].some(p => Math.hypot(p.x - a.x,p.y - a.y) < 30)), key = d.a + d.b, open = Math.max(0,Math.min(1,(opened.get(key) || 0) + (near ? .2 : -.1)));
      opened.set(key,open); forgeDoor(R,d,open);
    });
    shut.forEach(({x,y,scale:s}) => { g.globalAlpha = .75; g.drawImage(art.props,6 * 108,0,108,108,Math.round(x - 21 * s),Math.round(y + 5 - 42 * s),42 * s,42 * s); g.globalAlpha = 1; });
    Array.from(actors.values()).sort((a,b) => a.y - b.y || a.x - b.x).forEach(a => hero(a,t));
  }

  const length = (from, path) => path.reduce((sum,p,i) => sum + Math.hypot(p.x - (i ? path[i - 1] : from).x,p.y - (i ? path[i - 1] : from).y),0);
  function send(a, path, run) { a.path = path; a.run = !!run; a.speed = Math.max(run ? 150 : 90,length(a,path) / 5); }
  // A new reading. The first one puts everybody in place, as does a new size; afterwards nobody jumps.
  function update(house, next, closed, pick, palette) {
    const resized = !layout || layout.width !== next.width || layout.height !== next.height, moves = new Map((previous ? houseMoves(previous,house) : []).map(m => [m.key,m]));
    const still = !previous || resized; previous = house; layout = next; shut = closed; picked = pick; colours = palette;
    if (resized) { canvas.width = next.width * 2; canvas.height = next.height * 2; }
    const key = [next.width,next.height,next.seats.length,next.vertical,house.mine.length > 0].join(' '); if (key !== decorKey) { decorKey = key; decor = null; }
    layout.placed.forEach((to,key) => {
      let a = actors.get(key);
      if (!a) { a = {key,phase:forgeHash(key) % 997 / 997,...layout.doors[0].pa,room:'outside',gone:0,path:[],home:null}; actors.set(key,a); }
      const moved = !a.home || a.home.x !== to.x || a.home.y !== to.y || a.vanish;
      Object.assign(a,{item:to.item,kind:to.kind,dir:to.dir,scale:to.scale,under:to.under,hero:heroOf(to.item),project:forgeProject(to.item),home:{x:to.x,y:to.y},vanish:false});
      if (still) Object.assign(a,{x:to.x,y:to.y,path:[],run:false,room:a.kind,gone:0}); else if (moved) send(a,[...forgeWay(layout.doors,a.room,a.kind),a.home]);
    });
    actors.forEach((a,key) => {
      if (layout.placed.has(key) || a.vanish) return;
      if (still) return void actors.delete(key);
      a.vanish = true;
      const to = moves.get(key)?.to, chip = layout.chips.find(c => c.items.some(item => houseKey(item) === key));
      // Still here, only past the last place: to the « +N ». Otherwise out, by the entrance if it never started.
      send(a,chip ? [...forgeWay(layout.doors,a.room,chip.kind),{x:chip.x,y:chip.y + 18}] : to === 'away' ? forgeWay(layout.doors,a.room,'outside') : [...forgeWay(layout.doors,a.room,'exit'),layout.out],to === 'delivered');
    });
    nodes = Array.from(root.querySelectorAll('.forge-bot, .forge-logo')); follow();
  }
  function step(dt) {
    actors.forEach((a,key) => {
      let left = a.speed * dt;
      while (a.path.length && left > 0) {
        const p = a.path[0], d = Math.hypot(p.x - a.x,p.y - a.y); if (Math.abs(p.x - a.x) > .5) a.left = p.x < a.x;
        if (d <= left) { a.x = p.x; a.y = p.y; left -= d; a.path.shift(); if (p.room) a.room = p.room; } else { a.x += (p.x - a.x) * left / d; a.y += (p.y - a.y) * left / d; left = 0; }
      }
      // The lift's doors close behind the one who leaves.
      a.gone = Math.max(0,Math.min(1,a.gone + (a.vanish && a.room === 'exit' && !a.path.length ? dt : -dt) * 5));
      if (!a.path.length && a.vanish && (a.room !== 'exit' || a.gone === 1)) actors.delete(key);
    });
  }
  // Buttons and project plates follow their hero's feet.
  function follow() {
    let leaving = 0, walking = 0; actors.forEach(a => { if (a.vanish) leaving++; else if (a.path.length) walking++; });
    nodes.forEach(el => {
      const a = actors.get(el.dataset.key); if (!a) return;
      const plate = el.classList.contains('forge-logo'), x = plate && !a.under ? a.x - a.dir * 15 : a.x, left = (x * layout.z).toFixed(1) + 'px', top = ((a.y + (plate ? a.under ? 7 : 5 : 3)) * layout.z).toFixed(1) + 'px';
      if (el.style.left !== left) el.style.left = left; if (el.style.top !== top) el.style.top = top;
      // A name on the move would pass over the others.
      if (plate && el.hasAttribute('data-walks') !== a.path.length > 0) el.toggleAttribute('data-walks');
    });
    if (root.dataset.leaving !== String(leaving)) root.dataset.leaving = leaving;
    if (root.dataset.walking !== String(walking)) root.dataset.walking = walking;
  }
  const tick = now => {
    frame = requestAnimationFrame(tick); const dt = now - last; if (dt < 33 || !layout) return; last = now;
    step(Math.min(dt,100) / 1000); follow(); if (!art) return;
    decor ||= forgeDecor(layout,art,previous.mine.length > 0); draw(now / 1000);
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
    update, art:images => { art = images; },
    stop:() => { cancelAnimationFrame(frame); frame = 0; seen = false; watch.disconnect(); document.removeEventListener('visibilitychange',run); }
  };
}
