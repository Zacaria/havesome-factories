// The street, painted once per size: the shops' road where cards are at work, and four plazas around it. The heroes stand in front.
export const ZONES = {work:'#ff4fa3',ready:'#43d9ff',scheduled:'#7c80ff',mine:'#ffc53d',blocked:'#ff3b4e',exit:'#3ddc97'};
const INK = '#14151c', EDGE = '#2a2c35', CURB = '#b9bec8', LINE = '#24272d', BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
// A shop: its wall, its sign and awning, its lit window.
const SHOPS = [['#6b4a44','#e2483b','#ffd08a'],['#3f5560','#2fb6a0','#dff7ff'],['#584a6b','#d34f98','#ffc4ea'],['#6a5a42','#e59a2c','#ffe2a0'],['#44506e','#4c8dff','#cfe2ff']];
const rnd = i => (Math.sin(i * 127.1) * 43758.5453 % 1 + 1) % 1;

export function forgeDecor({width:W, height:H, vertical, rooms, seats, doors, walls, metro}, waiting) {
  const canvas = Object.assign(document.createElement('canvas'),{width:W * 2,height:H * 2}), g = canvas.getContext('2d',{alpha:false}); g.scale(2,2);
  const R = (x,y,w,h,fill,alpha = 1) => { g.globalAlpha = alpha; g.fillStyle = fill; g.fillRect(Math.round(x * 2) / 2,Math.round(y * 2) / 2,w,h); g.globalAlpha = 1; };
  // Colour laid in dots on a grid, as many as `level` (0 to 1) says for that place.
  const dither = (x,y,w,h,fill,alpha,level) => { g.globalAlpha = alpha; g.fillStyle = fill; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (BAYER[(j % 4) * 4 + i % 4] / 16 < level(i / w,j / h)) g.fillRect(Math.round(x) + i,Math.round(y) + j,1,1); g.globalAlpha = 1; };
  const blob = (x,y,rx,ry,fill,alpha) => { for (let j = -Math.floor(ry); j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - j * j / (ry * ry + .1))); if (w) R(Math.round(x) - w,Math.round(y) + j,w * 2,1,fill,alpha); } };
  // The writing of a sign: signs of no language.
  const writing = (x,y,n,fill,s = 1) => { for (let i = 0; i < n; i++) { const o = x + i * 8 * s; R(o,y,6 * s,1,fill); R(o + 2.5 * s,y,1,6 * s,fill); R(o,y + 3 * s,6 * s,1,fill); if (i % 2) R(o,y + 5 * s,6 * s,1,fill); else R(o,y + 3 * s,1,3 * s,fill); } };
  const paving = (x,y,w,h) => { R(x,y,w,h,'#767b86'); for (let j = 0,row = 0; j < h; j += 9,row++) { R(x,y + j,w,.5,'#626772'); for (let i = row % 2 * 9; i < w; i += 18) { R(x + i,y + j,.5,9,'#626772'); if (rnd(i + j * 7 + x) > .75) R(x + i + .5,y + j + .5,17.5,8.5,'#7e838e'); } } };

  const fronts = {
    // The road: shops, a pavement, lanes between the rows of heroes.
    work({x,y,w,h}, wall) {
      const walk = vertical ? 7 : 12, rows = [...new Set(seats.map(s => s.y))].sort((a,b) => a - b);
      R(x,y,w,h,'#3f434c'); for (let i = 0; i < w * h / 60; i++) R(x + rnd(i) * w,y + rnd(i + 700) * h,1,1,i % 2 ? '#494e58' : '#363a42');
      rows.slice(1).forEach((row,i) => { const m = vertical ? (rows[i] + row) / 2 - 14 : rows[i] + 36; for (let j = 8; j < w; j += 34) R(x + j,m,18,2,'#d9dce2',.6); });
      for (const [u,v] of [[.3,.62],[.78,.95]]) { blob(x + w * u,y + h * v,8,3.5,'#2c3037'); blob(x + w * u,y + h * v,6,2.4,'#555b66'); }
      paving(x,y + wall,w,walk); R(x,y + wall + walk,w,2,CURB); R(x,y + wall + walk + 2,w,1,LINE);
      const span = rooms.exit.x - x - 6, n = Math.max(1,Math.round(span / (vertical ? 56 : 78))), sw = span / n, top = vertical ? 9 : 26;
      R(x,y,w,wall,'#4a4f5c');
      for (let k = 0; k < n; k++) {
        const [face,sign,light] = SHOPS[k % SHOPS.length], o = x + Math.round(k * sw), F = (dx,dy,ww,hh,fill,alpha) => R(o + dx,y + dy,ww,hh,fill,alpha), s = Math.round((k + 1) * sw) - Math.round(k * sw);
        F(0,0,s,wall,face); F(0,3,s,.5,'#9aa0ae'); F(s - 1.5,0,1.5,wall,'#20222a');
        if (!vertical) { F(5,9,s - 12,11,INK); F(6,10,s - 14,9,sign); writing(o + 10,y + 11.5,Math.min(6,(s - 22) / 8 | 0),'#fff'); }
        for (let a = 0; a < s - 8; a += 6) { F(3 + a,top - 5,3,5,sign); F(6 + a,top - 5,3,5,'#f0ece2'); }
        F(5,top,s - 32,wall - top - 4,INK); F(6,top + 1,s - 34,wall - top - 6,light); for (let a = 0; a < s - 40; a += 7) F(8 + a,wall - 10,4,5,['#a5493c','#3d6f8c','#6f8a45','#8a5a9a'][(a / 7 + k) % 4]); F(5,wall - 4,s - 32,3,EDGE);
        F(s - 23,top,15,wall - top,INK); F(s - 22,top + 1,13,wall - top - 1,light,.75); F(s - 16,top + 1,1,wall - top - 1,INK);
      }
      R(x,y,w,3,EDGE);
    },
    // The metro: a roundel, a sign, stairs that go down towards the light.
    ready({x,y,w}, wall) {
      R(x,y,w,wall,'#4d5f74'); R(x,y,w,3,EDGE); for (let i = 0; i < w; i += 12) R(x + i,y + 3,.5,wall - 3,'#43546a');
      const m = metro, mid = m.x + m.w / 2, bottom = y + wall;
      R(m.x,m.y + 12,m.w,bottom - m.y - 12,'#c3cad6'); R(m.x + 3,m.y + 13,m.w - 6,bottom - m.y - 13,INK); blob(mid,m.y + 17,m.w * .28,4,'#ffe2a0',.55);
      const steps = Math.floor((bottom - m.y - 16) / 3); for (let j = 0; j < steps; j++) { const u = (j + 1) / steps, ww = (m.w - 8) * (.5 + u * .5); R(mid - ww / 2,bottom - (steps - j) * 3,ww,2,['#4a5263','#5d6677','#747d8d','#8d96a5','#a9b1be','#c3cad6'][Math.min(5,Math.floor(u * 5.9))]); }
      R(m.x + 4,m.y + 20,1.5,bottom - m.y - 20,'#f0b323'); R(m.x + m.w - 5.5,m.y + 20,1.5,bottom - m.y - 20,'#f0b323');
      R(m.x - 1,m.y + 1,m.w + 2,12,INK); R(m.x,m.y + 2,m.w,10,'#2f7de0'); blob(m.x + 8,m.y + 7,5,4.4,'#fff'); for (const [a,b,h] of [[-3,-2,5],[-2,-1,2],[-1,0,2],[0,-1,2],[1,-2,5]]) R(m.x + 8.5 + a,m.y + 7 + b,1,h,'#2f7de0');
      writing(m.x + 17,m.y + 4,Math.max(1,(m.w - 19) / 8 | 0),'#fff');
      // The map of the lines, left of the stairs.
      if (!vertical) { R(x + 12,y + 25,26,16,INK); R(x + 13,y + 26,24,14,'#e8eef8'); R(x + 15,y + 29,19,1.5,'#e2483b'); R(x + 15,y + 32,14,1.5,'#2f7de0'); R(x + 15,y + 35,17,1.5,'#3aa66b'); R(x + 22,y + 28,1.5,9,'#e59a2c'); }
    },
    // The capsule hotel.
    scheduled({x,y,w}, wall) {
      R(x,y,w,wall,'#4a466c'); R(x,y,w,3,EDGE);
      for (let j = vertical ? 3 : 1; j < wall - 8; j += 11) for (let i = 6; i < w - (vertical ? 6 : 44); i += 19) { const awake = rnd(i + j * 3) > .6; R(x + i,y + j + 1,16,9,'#1b1a2c'); R(x + i + 1,y + j + 2,14,7,awake ? '#c9b8ff' : '#2e2c4a'); R(x + i + 1,y + j + 7,14,2,'#7c80ff',.7); }
      R(x,y,w,3,EDGE);
    },
    // The counter: closed and dark, until a card waits on the owner.
    mine({x,y,w}, wall) {
      const F = (dx,dy,ww,hh,fill,alpha) => R(x + dx,y + dy,ww,hh,fill,alpha), cloth = vertical ? 21 : 26, bar = vertical ? 32 : 38, lamp = vertical ? 28 : 31;
      F(0,0,w,wall,waiting ? '#8a5a3a' : '#5f4334'); F(0,0,w,3,EDGE); if (!vertical) F(6,20,w - 14,6,'#8f2f27');
      if (waiting) F(8,cloth,w - 18,bar - cloth,'#ffdf94');
      for (let i = 0; i < w - 24; i += 14) F(9 + i,cloth,12,vertical ? 6 : 8,i / 14 % 2 ? '#e9dfca' : '#b23c30');
      F(6,bar,w - 14,wall - bar,'#8a6442'); F(6,bar,w - 14,1.5,'#c39162');
      for (let i = 20; i < w - 16; i += 32) { if (waiting) blob(x + i,y + lamp,9,8,'#ffc53d',.35); blob(x + i,y + lamp,5,5.5,INK); blob(x + i,y + lamp,4,4.5,waiting ? '#ffc53d' : '#77705f'); if (waiting) F(i - 1.5,lamp - 2,3,4,'#fff3c4'); }
      if (waiting) dither(x + 4,y + wall,w - 8,vertical ? 26 : 34,'#ffc53d',.42,(u,v) => (1 - v) * .8 * Math.sin(u * Math.PI)); else F(0,3,w,wall - 3,INK,.45);
    },
    // Roadworks: a fence, its red stripes and its lamps.
    blocked({x,y,w}, wall) {
      const F = (dx,dy,ww,hh,fill,alpha) => R(x + dx,y + dy,ww,hh,fill,alpha), top = 17, band = vertical ? 25 : 29;
      F(0,0,w,wall,'#3a3d46'); F(0,0,w,3,EDGE);
      for (let i = 0; i < w; i += 22) { F(i + 1,top,20,wall - top,'#c9ccd2'); F(i + 1,top,20,1.5,'#eceef2'); F(i + 19,top,2,wall - top,'#969ba6'); }
      for (let i = -8; i < w; i += 12) for (let j = 0; j < 7; j++) F(i + j,band + j,6,1,'#e2483b');
      for (let i = 11; i < w; i += 44) { F(i - 3,top - 5,6,5,INK); F(i - 2,top - 4,4,4,'#ff9d1e'); }
    }
  };
  for (const [kind,front] of Object.entries(fronts)) {
    const r = rooms[kind], wall = walls[kind]; g.save(); g.beginPath(); g.rect(r.x,r.y,r.w,r.h); g.clip();
    if (kind !== 'work') paving(r.x,r.y + wall,r.w,r.h - wall);
    dither(r.x,r.y + wall,r.w,7,'#0a0b10',.5,(u,v) => .8 - v * .8); front(r,wall); g.restore();
  }

  // Curbs and posts between the places, open where one crosses.
  const sides = doors.filter(d => d.type === 'side'), up = vertical ? 13 : 20;
  for (const [x,from,to,wall] of vertical ? [[0,0,rooms.ready.h,0],[rooms.ready.w,0,rooms.ready.h,walls.ready],[rooms.mine.w,rooms.mine.y,H,walls.mine]] : [[0,0,H,0],[rooms.work.x,0,H,walls.work],[rooms.mine.x,0,H,walls.work]]) {
    const curb = (a,b) => {
      R(x - 3,a,6,b - a,CURB); R(x + 3,a,1,b - a,LINE); R(x - 3,a,1,b - a,'#d9dce2');
      if (x) for (let y = Math.max(a,from + wall) + 3; y < b - 6; y += 12) { R(x - 1.5,y,3,9,LINE); R(x - 1,y,2,8,'#f0b323'); R(x - 1,y + 3,2,2,LINE); }
    };
    let y = from; sides.filter(d => d.x === x && d.y > from && d.y < to).sort((a,b) => a.y - b.y).forEach(d => { curb(y,d.y - up); y = d.y + 7; }); curb(y,to);
  }
  for (const d of sides) { R(d.x - 11,d.y - up,22,up + 7,'#3f434c'); for (let j = 1; j < up + 5; j += 5) R(d.x - 10,d.y - up + j,20,3,'#e6e8ec'); }
  R(0,H - 2,W,2,CURB);
  return canvas;
}

// A sliding door in a front, `open` from 0 to 1. `R` draws on the scene.
export function forgeDoor(R, d, open, vertical) {
  const w = vertical ? 20 : 28, h = vertical ? 24 : 38, x = d.x - w / 2, y = d.y - h, leaf = Math.max(2,Math.round(w / 2 * (1 - open * .85))), lamp = ZONES[d.b === 'work' ? d.a : d.b];
  R(x - 2,y - 2,w + 4,h + 2,'#d9dce2'); R(x,y,w,h,'#07080f'); if (open > .1) R(x,y + h - 3,w,3,lamp);
  for (const px of [x,x + w - leaf]) { R(px,y,leaf,h,'#8fb6c9'); R(px,y + 5,leaf,6,'#eaf8ff'); R(px,y + h - 5,leaf,1,'#5d8297'); }
  if (open < .1) R(d.x,y,1,h,'#07080f'); R(x - 2,y - 2,w + 4,2,lamp); R(x,d.y,w,2,lamp);
}

// What moves in the street itself, behind the heroes: steam above the lit counter, a cat on the pavement.
export function forgeStreet(R, {rooms, walls, vertical}, waiting, t) {
  const {mine,work} = rooms;
  if (waiting) for (let i = 0; i < 6; i++) { const u = (t * .3 + i / 6) % 1, size = u < .6 ? 3 : 2; R(mine.x + mine.w * (i % 2 ? .66 : .34) + Math.sin(u * 7 + i) * 3,mine.y + walls.mine - 6 - u * 20,size,size,`rgba(255,255,255,${(.5 * (1 - u)).toFixed(2)})`); }
  const span = work.w + 30, u = (t * 14) % (span * 2), back = u > span, x = Math.round(work.x - 15 + (back ? span * 2 - u : u)), y = work.y + walls.work + (vertical ? 6 : 10), leg = t * 6 % 2 | 0, cat = '#17181f';
  if (x < work.x + 6 || x > work.x + work.w - 16) return;
  const head = x + (back ? -2 : 7); R(x,y - 6,9,4,cat); R(head,y - 9,4,4,cat); R(head,y - 10,1,1,cat); R(head + 3,y - 10,1,1,cat); R(head + (back ? 1 : 2),y - 8,1,1,'#ffd76a'); R(x + (back ? 9 : -2),y - 9,1,4,cat); R(x + leg,y - 2,1,2,cat); R(x + 7 - leg,y - 2,1,2,cat);
}
