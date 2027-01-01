// The ground, its walls and its doors, painted once per size in the theme's materials. Dark and calm: the characters stand in front of it.
const SKY = 30,
  BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rnd = (i) => (((Math.sin(i * 127.1) * 43758.5453) % 1) + 1) % 1;

const THICK = 6;
// The front of a wall, `w` by `h`, in its zone's material.
function paintFace(R, { faces }, kind, x, y, w, h, lit) {
  const right = x + w,
    block = (a, b, c, d, fill, alpha) => {
      const from = Math.max(x, a),
        to = Math.min(right, a + c);
      if (to > from) R(from, b, to - from, d, fill, alpha);
    };
  if (faces[kind]) faces[kind]({ R, block, x, y, w, h, right });
  else if (kind === 'mine') {
    R(x, y, w, h, '#5e3a20');
    for (let a = x + 1.5; a < right - 1; a += 11) {
      block(a, y + 1, 9.5, h - 3, lit ? '#ffdf92' : '#a08a63');
      block(a + 4.5, y + 1, 0.5, h - 3, '#7d4f28');
      block(a, y + 1 + Math.round((h - 3) / 2), 9.5, 0.5, '#7d4f28');
      if (lit) block(a + 2, y + 2, 5.5, h - 5, '#fff3cf', 0.5);
    }
  } else {
    // Boards on feet: the floor shows underneath.
    const board = Math.min(8, h - 3),
      at = y + (h > 14 ? 4 : 1);
    for (let a = x + 5; a < right; a += 26) {
      block(a, y, 2.5, h, '#7a7690');
      block(a - 1.5, y + h - 1.5, 5.5, 1.5, '#4c4862');
    }
    R(x, at, w, board, '#ece8f1');
    for (let i = 0; i < board; i++)
      for (let a = x - 14 + i; a < right; a += 12) block(a, at + i, 6, 1, '#e0334b');
    R(x, at + board, w, 1, '#8d2438');
  }
}
function paintWall(R, theme, { kind, flat, x, y, from, to, tall }, waiting) {
  const { cap, edge, side } = theme.walls[kind],
    long = to - from,
    lit = kind === 'mine' && waiting;
  if (long <= 0) return;
  if (flat) {
    R(from, y + tall, long, 3, '#07060f', 0.45);
    paintFace(R, theme, kind, from, y + 3, long, tall - 3, lit);
    R(from, y, long, 3, cap);
    R(from, y + 2.5, long, 0.5, edge);
  } else {
    // Seen from above: the top of the wall, then its end towards us.
    const left = x - THICK / 2,
      end = Math.min(9, long);
    R(left + THICK, from + 3, 3, long - 3, '#07060f', 0.4);
    R(left, from, THICK, long - end, cap);
    R(left + THICK - 1, from, 1, long - end, edge);
    R(left, from, 0.5, long - end, edge);
    for (let b = from + 4; b < to - end - 1; b += kind === 'blocked' ? 6 : 10)
      R(
        left + 0.5,
        b,
        THICK - 1.5,
        kind === 'blocked' ? 3 : 0.5,
        kind === 'blocked' ? '#e0334b' : edge,
      );
    R(left, to - end, THICK, end, side);
    R(left + 1, to - end + 1, THICK - 2, end - 2, lit ? '#ffdf92' : edge);
    R(left - 1, to, THICK + 2, 1.5, '#07060f', 0.45);
  }
}
// The door leaf, drawn at each frame: shut at 0, away in the wall at 1. A lamp on each post takes the zone's colour.
export function forgeDoor(R, theme, { kind, flat, x, y, from, to, tall }, open) {
  const { cap, edge, side } = theme.walls[kind],
    long = Math.round((to - from) * (1 - open)),
    lamp = theme.zones[kind],
    post = (a, b, h) => {
      R(a - 1, b - 1, 7, h + 2, '#0b0918');
      R(a, b, 5, h, edge);
      R(a, b, 5, 4, lamp);
      R(a + 1, b + 1, 2, 1, '#ffffff');
    };
  if (flat) {
    if (long > 1) {
      R(from, y + 4, long, tall - 4, side);
      R(from, y + 4, long, 2, cap);
      R(from + 1, y + 8, long - 2, tall - 10, edge);
      if (long > 9) {
        R(from + 3, y + 9, long - 6, 4, lamp);
        R(from + long - 5, y + tall - 5, 2, 2, '#ffffff');
      }
    }
    post(from - 3, y - 3, tall + 2);
    post(to - 2, y - 3, tall + 2);
  } else {
    if (long > 1) {
      R(x - 1, from, 3, long, side);
      R(x - 1, from, 2, long, cap);
      for (let b = from + 4; b < from + long - 3; b += 6) R(x - 1, b, 2, 3, lamp);
    }
    post(x - 3, from - 8, 9);
    post(x - 3, to - 4, 9);
  }
}

export function forgeDecor(
  { width: W, height: H, vertical, rooms, seats, lanes, walls, doors },
  art,
  theme,
  waiting,
) {
  const { zones, ledge, threshold, front } = theme;
  const canvas = Object.assign(document.createElement('canvas'), { width: W * 2, height: H * 2 }),
    g = canvas.getContext('2d', { alpha: false });
  g.scale(2, 2);
  g.imageSmoothingEnabled = false;
  const R = (x, y, w, h, fill, alpha = 1) => {
    g.globalAlpha = alpha;
    g.fillStyle = fill;
    g.fillRect(x, y, w, h);
    g.globalAlpha = 1;
  };
  // Colour laid in dots on a grid, as many as `level` (0 to 1) says for that place.
  const dither = (x, y, w, h, fill, alpha, level) => {
    if (w < 1 || h < 1) return;
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }),
      z = c.getContext('2d'),
      dots = z.createImageData(w, h),
      rgba = [...[1, 3, 5].map((i) => parseInt(fill.slice(i, i + 2), 16)), alpha * 255];
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++)
        if (BAYER[(j % 4) * 4 + (i % 4)] / 16 < level(i / w, j / h)) {
          const k = (j * w + i) * 4;
          for (let n = 0; n < 4; n++) dots.data[k + n] = rgba[n];
        }
    z.putImageData(dots, 0, 0);
    g.drawImage(c, x, y);
  };
  const prop = (n, x, y, shade) => {
    const c = Object.assign(document.createElement('canvas'), { width: 108, height: 108 }),
      z = c.getContext('2d');
    z.drawImage(art.props, n * 108, 0, 108, 108, 0, 0, 108, 108);
    z.globalCompositeOperation = 'source-atop';
    z.fillStyle = `rgba(${theme.shade},${shade})`;
    z.fillRect(0, 0, 108, 108);
    g.drawImage(c, Math.round(x - 27), Math.round(y - 54), 54, 54);
  };

  R(0, 0, W, H, theme.ground);
  for (let y = SKY, row = 0; y < H; y += 16, row++)
    for (let x = row % 2 ? -16 : 0; x < W; x += 32) theme.slab(R, x, y, rnd(x * 7 + y * 3));
  // Light on the floor.
  for (let i = 0; i < W / 46; i++) {
    const x = Math.round(rnd(i + 3) * W),
      w = (5 + rnd(i) * 12) | 0,
      y = (SKY + rnd(i + 9) * (H - SKY) * 0.6) | 0;
    dither(
      x,
      y,
      w,
      Math.min(H - y, (34 + rnd(i + 5) * 50) | 0),
      theme.lights[i % 3],
      theme.glow,
      (_u, v) => 0.55 * Math.sin(v * Math.PI),
    );
  }
  // What stands at the back, then its edge.
  g.save();
  g.beginPath();
  g.rect(0, 0, W, SKY - 3);
  g.clip();
  theme.back({ g, R, W, art });
  g.restore();
  R(0, SKY - 3, W, 4, ledge[0]);
  R(0, SKY - 3, W, 1, ledge[1]);
  R(0, SKY + 1, W, 1, ledge[2]);

  // Zones are told apart by what closes them, never by the floor: those farther up first, so that nearer walls stand in front.
  walls
    .slice()
    .sort((a, b) => (a.flat ? a.y : a.to) - (b.flat ? b.y : b.to))
    .forEach((wall) => void paintWall(R, theme, wall, waiting));
  // A threshold on the floor at each door.
  doors.forEach(
    ({ flat, x, y, from, to, tall }) =>
      void (flat
        ? R(from + 2, y + tall, to - from - 4, 3, ...threshold)
        : [-9, 4].forEach((a) => void R(x + a, from + 3, 4, to - from - 6, ...threshold))),
  );
  R(0, H - 2.5, W, 2.5, front[0]);
  R(0, H - 2.5, W, 0.5, front[1]);

  // The way out: a door and its green mat.
  const e = rooms.exit;
  if (vertical) {
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 5; k++)
        for (const s of [-1, 1])
          R(W / 2 + s * (5 - k) - 0.5, e.y + 12 + i * 5 + k, 1.5, 1.5, zones.exit, 0.4 + i * 0.25);
  } else {
    const y = rooms.hall.y + rooms.hall.h - 6;
    for (let x = rooms.hall.x + 10; x < e.x - 4; x += 12)
      for (let k = 0; k < 3; k++)
        for (const s of [-1, 1]) R(x + k, y + s * (2 - k), 1, 1, zones.exit, 0.75);
    theme.exit({ R, dither, prop, e, H });
    // Along the back, right of the label: as much as there is room for.
    const w = rooms.work;
    for (const [n, x, y, free] of theme.props)
      if (w.w >= free) prop(n, w.x + w.w - x, SKY + y, theme.dim);
  }
  // A station without a table: four corners on the floor.
  if (!lanes.work)
    for (const { x, y, scale } of seats)
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        const px = x + a * 15 * scale,
          py = y + b * 5 * scale;
        R(px - (a > 0 ? 4 : 0), py, 4.5, 1, zones.work, 0.4);
        R(px, py - (b > 0 ? 2 : 0), 1, 3, zones.work, 0.4);
      }
  return canvas;
}
