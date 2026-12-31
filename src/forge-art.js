// The characters' pictures: decoded once per theme, in their project's colour, and the Forge's flames around them.
const HEROES = ['haiku', 'sonnet', 'opus', 'gpt', 'other'];
export const heroOf = (item) => (HEROES.includes(item.model) ? item.model : 'other');
// How far a card went, 0 to 3: under 20 turns, 20+, 50+, 100+.
export const levelOf = ({ turns }) =>
  !Number.isFinite(turns) || turns < 20 ? 0 : turns < 50 ? 1 : turns < 100 ? 2 : 3;

// Decoded once. Sheets are 8 frames in a row, at two pixels per layout pixel.
const loading = new Map();
export const loadArt = ({ id, images }) => {
  if (!loading.has(id))
    loading.set(
      id,
      Promise.all(
        Object.entries(images).map(
          ([name, url]) =>
            new Promise((done, fail) => {
              const image = new Image();
              image.onload = () => done([name, image]);
              image.onerror = () => fail(new Error('The « ' + name + ' » image could not load'));
              image.src = url;
            }),
        ),
      )
        .then((all) => ({ ...Object.fromEntries(all), sheets: new Map() }))
        .catch((error) => {
          loading.delete(id);
          throw error;
        }),
    );
  return loading.get(id);
};

const board = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
function rgbOf(colour) {
  const g = board(1, 1).getContext('2d');
  g.fillStyle = colour;
  g.fillRect(0, 0, 1, 1);
  const rgb = Array.from(g.getImageData(0, 0, 1, 1).data.slice(0, 3)),
    top = Math.max(...rgb, 1);
  // A dark colour would vanish on a dark floor.
  return top < 150 ? rgb.map((v) => (v * 150) / top + 12) : rgb;
}
// The garment is stored as pure green, whose value is the shade: it takes the project's colour.
export function heroSheet(art, name, colour, scale) {
  const { sheets } = art,
    id = [name, colour, scale].join(' ');
  if (sheets.has(id)) return sheets.get(id);
  const image = art[name];
  let sheet = board(image.width, image.height),
    g = sheet.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0);
  const data = g.getImageData(0, 0, sheet.width, sheet.height),
    d = data.data,
    rgb = rgbOf(colour);
  for (let i = 0; i < d.length; i += 4)
    if (!d[i] && !d[i + 2] && d[i + 1]) {
      const t = d[i + 1] / 255;
      for (let j = 0; j < 3; j++)
        d[i + j] =
          t < 0.68 ? (rgb[j] * t) / 0.68 : rgb[j] + (((255 - rgb[j]) * (t - 0.68)) / 0.32) * 0.65;
    }
  g.putImageData(data, 0, 0);
  if (scale !== 1) {
    const w = Math.round((image.width / 8) * scale),
      h = Math.round(image.height * scale),
      small = board(w * 8, h);
    g = small.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    for (let i = 0; i < 8; i++)
      g.drawImage(sheet, (i * image.width) / 8, 0, image.width / 8, image.height, i * w, 0, w, h);
    sheet = small;
  }
  const value = { canvas: sheet, w: sheet.width / 8, h: sheet.height, auras: new Map() };
  sheets.set(id, value);
  return value;
}

// Flames that hug the silhouette of a frame, on cells of one layout pixel: how high, how wide, and their two colours.
const FLAMES = [
  null,
  { up: 5, side: 1, colours: ['#ffd84a', '#fff1a8'] },
  { up: 10, side: 2, colours: ['#ff7a18', '#ffd84a'] },
  { up: 18, side: 4, colours: ['#ff2946', '#ff9a3d'] },
];
export const AURA = { left: 8, top: 22 };
export function auraOfFrame(sheet, frame, level, flicker, low, build) {
  const id = frame * 100 + level * 10 + flicker;
  if (sheet.auras.has(id) || !build) return sheet.auras.get(id);
  // `low`: rows are close, the flames must not hide the heroes behind.
  const { side, colours } = FLAMES[level],
    up = FLAMES[level].up * (low ? 0.7 : 1),
    w = Math.ceil(sheet.w / 2),
    h = Math.ceil(sheet.h / 2),
    W = w + AURA.left * 2,
    H = h + AURA.top;
  const source = sheet.canvas
      .getContext('2d')
      .getImageData(frame * sheet.w, 0, sheet.w, sheet.h).data,
    body = new Uint8Array(W * H),
    heat = new Float32Array(W * H);
  let seed = frame * 7919 + level * 104729 + flicker * 1299709 + 1;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (
        source[(Math.min(sheet.h - 1, y * 2) * sheet.w + Math.min(sheet.w - 1, x * 2)) * 4 + 3] >
        128
      )
        body[(y + AURA.top) * W + x + AURA.left] = 1;
  // Each column burns to its own height. The first level only burns here and there.
  const lick = Array.from(
      { length: W },
      (_, x) => 0.45 + rnd() * 0.75 + (x % 5 === flicker ? 0.25 : 0),
    ),
    patches = Array.from({ length: W * H }, () => rnd() > 0.7);
  for (let y = H - 1; y >= 0; y--)
    for (let x = 0; x < W; x++) {
      let near = 0;
      for (let s = -side; s <= side; s++)
        if (body[y * W + x + s]) near = Math.max(near, 1 - (Math.abs(s) / (side + 1)) * 0.55);
      if (level === 1 && !patches[(y >> 2) * W + ((x + (y >> 3)) >> 1)]) near = 0;
      const below =
        y < H - 1
          ? Math.max(heat[(y + 1) * W + x], heat[(y + 1) * W + x + (rnd() < 0.5 ? -1 : 1)] - 0.12)
          : 0;
      heat[y * W + x] = Math.max(near, below - (0.6 + rnd() * 0.8) / (up * lick[x]));
    }
  const canvas = board(W, H),
    g = canvas.getContext('2d'),
    cells = g.createImageData(W, H),
    inks = colours.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  heat.forEach((v, i) => {
    if (v > 0.12) {
      const ink = inks[v > 0.6 ? 1 : 0];
      for (let n = 0; n < 3; n++) cells.data[i * 4 + n] = ink[n];
      cells.data[i * 4 + 3] = 255;
    }
  });
  g.putImageData(cells, 0, 0);
  sheet.auras.set(id, canvas);
  return canvas;
}
