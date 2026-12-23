// The night roof, painted once per size. Dark and calm: the heroes stand in front of it.
export const ZONES = {work:'#ff4fa3',ready:'#43d9ff',scheduled:'#7c80ff',mine:'#ffc53d',blocked:'#ff3b4e',exit:'#3ddc97'};
const SKY = 30, BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const rnd = i => (Math.sin(i * 127.1) * 43758.5453 % 1 + 1) % 1;

export function forgeDecor({width:W, height:H, vertical, rooms, seats}, art, waiting) {
  const canvas = Object.assign(document.createElement('canvas'),{width:W * 2,height:H * 2}), g = canvas.getContext('2d',{alpha:false}); g.scale(2,2); g.imageSmoothingEnabled = false;
  const R = (x,y,w,h,fill,alpha = 1) => { g.globalAlpha = alpha; g.fillStyle = fill; g.fillRect(x,y,w,h); g.globalAlpha = 1; };
  // Colour laid in dots on a grid, as many as `level` (0 to 1) says for that place.
  const dither = (x,y,w,h,fill,alpha,level) => {
    if (w < 1 || h < 1) return;
    const c = Object.assign(document.createElement('canvas'),{width:w,height:h}), z = c.getContext('2d'), dots = z.createImageData(w,h), rgba = [...[1,3,5].map(i => parseInt(fill.slice(i,i + 2),16)),alpha * 255];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (BAYER[(j % 4) * 4 + i % 4] / 16 < level(i / w,j / h)) { const k = (j * w + i) * 4; for (let n = 0; n < 4; n++) dots.data[k + n] = rgba[n]; }
    z.putImageData(dots,0,0); g.drawImage(c,x,y);
  };
  const prop = (n,x,y,shade = .42) => {
    const c = Object.assign(document.createElement('canvas'),{width:108,height:108}), z = c.getContext('2d'); z.drawImage(art.props,n * 108,0,108,108,0,0,108,108);
    z.globalCompositeOperation = 'source-atop'; z.fillStyle = `rgba(12,10,28,${shade})`; z.fillRect(0,0,108,108); g.drawImage(c,Math.round(x - 27),Math.round(y - 54),54,54);
  };

  R(0,0,W,H,'#151229');
  for (let y = SKY,row = 0; y < H; y += 16,row++) for (let x = row % 2 ? -16 : 0; x < W; x += 32) {
    const k = rnd(x * 7 + y * 3);
    R(x,y,32,16,['#17142c','#19162f','#151229'][k * 3 | 0]); R(x,y,32,.5,'#25203f'); R(x,y,.5,16,'#25203f');
    if (k > .8) R(x + 6 + k * 10,y + 7,9,.5,'#0e0c1e');
  }
  // Neon light on the wet floor.
  for (let i = 0; i < W / 46; i++) {
    const x = Math.round(rnd(i + 3) * W), w = 5 + rnd(i) * 12 | 0, y = SKY + rnd(i + 9) * (H - SKY) * .6 | 0;
    dither(x,y,w,Math.min(H - y,34 + rnd(i + 5) * 50 | 0),['#ff4fa3','#43d9ff','#7c5cff'][i % 3],.2,(u,v) => .55 * Math.sin(v * Math.PI));
  }
  // The city, then the edge of the roof.
  g.save(); g.beginPath(); g.rect(0,0,W,SKY - 3); g.clip();
  for (let x = 0,i = 0; x < W; x += 271,i++) { g.save(); g.translate(i % 2 ? x + 271.5 : x,-11); g.scale(i % 2 ? -1 : 1,1); g.drawImage(art.skyline,0,0,271.5,40); g.restore(); }
  g.restore();
  R(0,SKY - 3,W,4,'#2b2549'); R(0,SKY - 3,W,1,'#4a4074'); R(0,SKY + 1,W,1,'#0c0a1a');

  // Zones: a lit floor with a neon edge. The owner's lights up when a card waits.
  for (const [kind,colour] of Object.entries(ZONES)) {
    if (kind === 'exit') continue;
    const r = rooms[kind], top = Math.max(r.y,SKY + 2) + 2, x = r.x + 2, w = r.w - 4, h = r.y + r.h - 2 - top, lit = kind === 'mine' && waiting;
    R(x,top,w,h,colour,lit ? .17 : kind === 'work' ? .02 : .05);
    dither(x,top,w,h,colour,lit ? .34 : .16,(u,v) => (kind === 'work' ? .12 : .34) * v * v + (lit ? .1 : 0));
    for (const [a,b,c,d] of [[x,top,w,1],[x,top + h - 1,w,1],[x,top,1,h],[x + w - 1,top,1,h]]) R(a,b,c,d,colour,lit ? .95 : .55);
    if (kind === 'blocked') for (let i = 0; i < w - 4; i += 6) for (let j = 0; j < 3; j++) R(x + i + 2 - j,top + h - 4 + j,3,1,colour,.8);
  }
  // Ready cards go this way.
  const from = rooms.ready, chevron = (x,y,alpha) => { for (let i = 0; i < 4; i++) for (const s of [-1,1]) vertical ? R(x + s * (4 - i),y + i,1.5,1.5,ZONES.ready,alpha) : R(x + i,y + s * (4 - i),1.5,1.5,ZONES.ready,alpha); };
  for (let i = 0; i < 3; i++) vertical ? chevron(from.w - 12,8 + i * 5,.35 + i * .3) : chevron(from.w - 24 + i * 6,SKY + 12,.35 + i * .3);

  // The way out: a door and its green mat.
  const e = rooms.exit;
  if (vertical) { for (let x = 0; x < W; x += 6) R(x,e.y + 2,3,1,ZONES.exit,.7); dither(0,e.y + 3,W,e.h - 3,ZONES.exit,.4,(u,v) => .4 * (1 - v)); }
  else {
    prop(4,e.x + e.w / 2,86,.15); R(e.x + 10,87,e.w - 20,5,ZONES.exit,.8); dither(e.x + 6,92,e.w - 12,30,ZONES.exit,.5,(u,v) => .5 * (1 - v)); prop(5,e.x + e.w / 2 - 4,H - 6,.2);
    // Along the edge of the roof, right of the label: as much as there is room for.
    const w = rooms.work;
    for (const [n,x,y,free] of [[0,62,10,230],[7,112,12,280],[3,168,12,330],[1,240,14,400],[2,270,14,430]]) if (w.w >= free) prop(n,w.x + w.w - x,SKY + y);
  }
  // A station: four corners on the floor.
  for (const {x,y,scale} of seats) for (const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]) { const px = x + a * 15 * scale, py = y + b * 5 * scale; R(px - (a > 0 ? 4 : 0),py,4.5,1,ZONES.work,.4); R(px,py - (b > 0 ? 2 : 0),1,3,ZONES.work,.4); }
  return canvas;
}
