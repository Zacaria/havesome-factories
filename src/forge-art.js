// The Forge's pictures: heroes in their project's colour and the flames around them.
import haiku from './art/haiku.webp';
import sonnet from './art/sonnet.webp';
import opus from './art/opus.webp';
import gpt from './art/gpt.webp';
import other from './art/other.webp';
import drone from './art/drone.webp';
import props from './art/props.webp';
import skyline from './art/skyline.webp';

const HEROES = {haiku,sonnet,opus,gpt,other}, ART = {...HEROES,drone,props,skyline};
export const heroOf = item => Object.hasOwn(HEROES,item.model) ? item.model : 'other';
export const auraOf = item => Math.max(0,Math.min(3,Math.floor(item.aura) || 0));

// The middle of each hero's head in its 8 frames, from the feet, and the radius of the halo behind it, in layout pixels.
export const HEADS = {
  haiku:{r:14,at:[[7,-40],[8,-39],[9,-35],[9,-39],[6,-33],[7,-38],[5,-33],[7,-29]]},
  sonnet:{r:14,at:[[6,-44],[10,-41],[8,-41],[9,-40],[9,-41],[7,-38],[7,-35],[6,-44]]},
  opus:{r:14,at:[[3,-47],[4,-47],[19,-46],[23,-45],[4,-47],[6,-47],[12,-47],[5,-47]]},
  gpt:{r:23,at:[[8,-42],[6,-42],[8,-43],[10,-42],[10,-38],[8,-37],[6,-42],[7,-42]]},
  other:{r:18,at:[[4,-43],[5,-43],[4,-43],[5,-43],[9,-43],[7,-42],[10,-40],[4,-43]]}
};

// Decoded once. Sheets are 8 frames in a row, at two pixels per layout pixel.
let loading = null;
export const loadForgeArt = () => loading || (loading = Promise.all(Object.entries(ART).map(([name,url]) => new Promise((done,fail) => {
  const image = new Image(); image.onload = () => done([name,image]); image.onerror = () => fail(new Error('The « ' + name + ' » image could not load')); image.src = url;
}))).then(Object.fromEntries).catch(error => { loading = null; throw error; }));

const board = (width, height) => Object.assign(document.createElement('canvas'),{width,height});
function rgbOf(colour) {
  const g = board(1,1).getContext('2d'); g.fillStyle = colour; g.fillRect(0,0,1,1);
  const rgb = Array.from(g.getImageData(0,0,1,1).data.slice(0,3)), top = Math.max(...rgb,1);
  // A dark colour would vanish on the night roof.
  return top < 150 ? rgb.map(v => v * 150 / top + 12) : rgb;
}
// The garment is stored as pure green, whose value is the shade: it takes the project's colour.
const sheets = new Map();
export function heroSheet(art, name, colour, scale) {
  const id = [name,colour,scale].join(' '); if (sheets.has(id)) return sheets.get(id);
  const image = art[name]; let sheet = board(image.width,image.height), g = sheet.getContext('2d',{willReadFrequently:true}); g.drawImage(image,0,0);
  const data = g.getImageData(0,0,sheet.width,sheet.height), d = data.data, rgb = rgbOf(colour);
  for (let i = 0; i < d.length; i += 4) if (!d[i] && !d[i + 2] && d[i + 1]) { const t = d[i + 1] / 255; for (let j = 0; j < 3; j++) d[i + j] = t < .68 ? rgb[j] * t / .68 : rgb[j] + (255 - rgb[j]) * (t - .68) / .32 * .65; }
  g.putImageData(data,0,0);
  if (scale !== 1) {
    const w = Math.round(image.width / 8 * scale), h = Math.round(image.height * scale), small = board(w * 8,h); g = small.getContext('2d',{willReadFrequently:true}); g.imageSmoothingQuality = 'high';
    for (let i = 0; i < 8; i++) g.drawImage(sheet,i * image.width / 8,0,image.width / 8,image.height,i * w,0,w,h);
    sheet = small;
  }
  const value = {canvas:sheet,w:sheet.width / 8,h:sheet.height,auras:new Map()};
  sheets.set(id,value); return value;
}

// Flames that hug the silhouette of a frame, on cells of one layout pixel: how high, how wide, and their two colours.
const FLAMES = [null,{up:5,side:1,colours:['#ffd84a','#fff1a8']},{up:10,side:2,colours:['#ff7a18','#ffd84a']},{up:18,side:4,colours:['#ff2946','#ff9a3d']}];
export const AURA = {left:8,top:22};
export function auraOfFrame(sheet, frame, level, flicker, low, build) {
  const id = frame * 100 + level * 10 + flicker; if (sheet.auras.has(id) || !build) return sheet.auras.get(id);
  // `low`: rows are close, the flames must not hide the heroes behind.
  const {side,colours} = FLAMES[level], up = FLAMES[level].up * (low ? .7 : 1), w = Math.ceil(sheet.w / 2), h = Math.ceil(sheet.h / 2), W = w + AURA.left * 2, H = h + AURA.top;
  const source = sheet.canvas.getContext('2d').getImageData(frame * sheet.w,0,sheet.w,sheet.h).data, body = new Uint8Array(W * H), heat = new Float32Array(W * H);
  let seed = frame * 7919 + level * 104729 + flicker * 1299709 + 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (source[(Math.min(sheet.h - 1,y * 2) * sheet.w + Math.min(sheet.w - 1,x * 2)) * 4 + 3] > 128) body[(y + AURA.top) * W + x + AURA.left] = 1;
  // Each column burns to its own height. The first level only burns here and there.
  const lick = Array.from({length:W},(_,x) => .45 + rnd() * .75 + (x % 5 === flicker ? .25 : 0)), patches = Array.from({length:W * H},() => rnd() > .7);
  for (let y = H - 1; y >= 0; y--) for (let x = 0; x < W; x++) {
    let near = 0;
    for (let s = -side; s <= side; s++) if (body[y * W + x + s]) near = Math.max(near,1 - Math.abs(s) / (side + 1) * .55);
    if (level === 1 && !patches[(y >> 2) * W + (x + (y >> 3) >> 1)]) near = 0;
    const below = y < H - 1 ? Math.max(heat[(y + 1) * W + x],heat[(y + 1) * W + x + (rnd() < .5 ? -1 : 1)] - .12) : 0;
    heat[y * W + x] = Math.max(near,below - (.6 + rnd() * .8) / (up * lick[x]));
  }
  const canvas = board(W,H), g = canvas.getContext('2d'), cells = g.createImageData(W,H), inks = colours.map(c => [1,3,5].map(i => parseInt(c.slice(i,i + 2),16)));
  heat.forEach((v,i) => { if (v > .12) { const ink = inks[v > .6 ? 1 : 0]; for (let n = 0; n < 3; n++) cells.data[i * 4 + n] = ink[n]; cells.data[i * 4 + 3] = 255; } });
  g.putImageData(cells,0,0);
  sheet.auras.set(id,canvas); return canvas;
}
