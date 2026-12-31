// The Workshop's robots: one silhouette per model, painted cell by cell on a 30 × 23 grid, and the project's tile on
// their chest. A tone is a CSS variable set by the robot, so the drawing takes the project's colour.
import { h, px, useEffect, useState } from './kit.js';
import { projectInitials } from './logo.js';
import { BOT } from './workshop-layout.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// Paints one moving part of a robot and returns its paths: a dark outline, then one path per tone.
function part(draw, outline = true) {
  const cells = new Map(),
    key = (x, y) => (y + 40) * 100 + x + 50;
  const r = (x, y, w, ht, tone) => {
    for (let j = 0; j < ht; j++) for (let i = 0; i < w; i++) cells.set(key(x + i, y + j), tone);
  };
  const line = (x0, y0, x1, y1, tone) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++)
      r(
        Math.round(x0 + ((x1 - x0) * i) / n) - 1,
        Math.round(y0 + ((y1 - y0) * i) / n) - 1,
        2,
        2,
        tone,
      );
  };
  // A plate: light on top, dithered towards the shade.
  const plate = (x, y, w, ht) => {
    r(x, y, w, ht, 'c');
    r(x, y, w, 1, 'l');
    for (let j = 1; j < ht; j++)
      for (let i = 0; i < w; i++)
        if (
          ((i / w) * 0.6 + (j / ht) * 0.6) * 0.82 - 0.12 >
          (BAYER[(j & 3) * 4 + (i & 3)] + 0.5) / 16
        )
          r(x + i, y + j, 1, 1, 'd');
  };
  draw({ r, line, plate });
  const tones = new Map(),
    add = (tone, x, y) => {
      if (!tones.has(tone)) tones.set(tone, new Map());
      const rows = tones.get(tone);
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y).push(x);
    };
  if (outline) {
    const edge = new Set();
    cells.forEach(
      (_, k) =>
        void [1, -1, 100, -100].forEach((d) => {
          if (!cells.has(k + d)) edge.add(k + d);
        }),
    );
    edge.forEach((k) => void add('ink', (k % 100) - 50, Math.floor(k / 100) - 40));
  }
  cells.forEach((tone, k) => void add(tone, (k % 100) - 50, Math.floor(k / 100) - 40));
  return Array.from(tones, ([tone, rows]) => {
    let d = '';
    rows.forEach((xs, y) => {
      xs.sort((a, b) => a - b);
      for (let i = 0, from = 0; i < xs.length; i++)
        if (xs[i + 1] !== xs[i] + 1) {
          d += `M${xs[from]} ${y}h${i - from + 1}v1h-${i - from + 1}z`;
          from = i + 1;
        }
    });
    return h('path', { key: tone, d, fill: `var(--${tone})` });
  });
}
const head =
  (x, y, w, ht, vx, vy, vw) =>
  ({ r }) => {
    r(x, y, w, ht, 's');
    r(vx, vy, vw, 3, 'ink');
  };
const eyes = (x, y, w) => [
  'w-eyes',
  part(({ r }) => {
    r(x + 1, y + 1, 2, 1, 'eye');
    r(x + w - 3, y + 1, 2, 1, 'eye');
  }, false),
];
// A right arm, at rest and raised to call.
const arm = (x, y) => [
  [
    'w-hand',
    part(({ r, line }) => {
      line(x, y, x + 1, y + 5, 'a');
      r(x, y + 5, 3, 2, 's');
    }),
  ],
  [
    'w-call',
    part(({ r, line }) => {
      line(x, y, x + 1, y - 4, 'a');
      r(x, y - 7, 3, 3, 's');
    }),
  ],
];
// The halo behind the head of a robot that thinks: a dotted ring, a whole ring, then a whole ring with rays. Its cells
// are shared between four groups that light up one after another, so the light goes round slowly.
const HALO = { rx: 9, ry: 7 };
function haloOf([cx, cy], level) {
  const inside = (x, y, more) =>
      Math.hypot((x + 0.5 - cx) / (HALO.rx + more), (y + 0.5 - cy) / (HALO.ry + more)) < 1,
    groups = ['', '', '', ''],
    cell = (x, y) => `M${x} ${y}h1v1h-1z`;
  let disc = '';
  for (let y = cy - 10; y < cy + 10; y++)
    for (let x = Math.floor(cx) - 13; x < cx + 13; x++) {
      const edge = (more) =>
          inside(x, y, more) &&
          !(
            inside(x - 1, y, more) &&
            inside(x + 1, y, more) &&
            inside(x, y - 1, more) &&
            inside(x, y + 1, more)
          ),
        turn = (Math.atan2(y + 0.5 - cy, x + 0.5 - cx) / Math.PI / 2 + 1) % 1;
      if (inside(x, y, 0)) disc += cell(x, y);
      if (
        (edge(0) && (level > 1 || Math.floor(turn * 24) % 2)) ||
        (level > 2 && edge(2) && Math.floor(turn * 24) % 2)
      )
        groups[Math.floor(turn * 4)] += cell(x, y);
    }
  return h(
    'g',
    { className: 'w-halo', 'data-level': level },
    h('path', { d: disc, className: 'w-glow' }),
    ...groups.map((d, i) =>
      h('g', { key: i, style: { animationDelay: i * 1.5 - 6 + 's' } }, h('path', { d })),
    ),
  );
}
// Each robot: its parts in drawing order, the top left corner of the 10 × 10 tile and the middle of the head.
// `float`: everything hovers.
const ROBOTS = {
  haiku: () => ({
    tile: [-5, -14],
    head: [0.5, -17],
    float: true,
    parts: [
      [
        '',
        part(({ r, plate }) => {
          [-9, 9].forEach((x) => void r(x - 1, -17, 3, 3, 'iron'));
          r(-9, -14, 19, 2, 'iron');
          r(-4, -19, 9, 4, 's');
          r(-4, -19, 9, 3, 'ink');
          plate(-6, -15, 12, 12);
          r(-5, -3, 2, 2, 'iron');
          r(3, -3, 2, 2, 'iron');
        }),
      ],
      ['w-blade', part(({ r }) => [-9, 9].forEach((x) => void r(x - 3, -18, 7, 1, 's')))],
      ['w-blade w-turned', part(({ r }) => [-9, 9].forEach((x) => void r(x - 1, -18, 3, 1, 's')))],
      eyes(-4, -19, 9),
    ],
  }),
  sonnet: () => ({
    tile: [-5, -14],
    head: [0, -17],
    parts: [
      ['w-leg', part(({ r }) => r(-5, -3, 3, 3, 'iron'))],
      ['w-leg w-other', part(({ r }) => r(2, -3, 3, 3, 'iron'))],
      [
        '',
        part(({ r, plate }) => {
          r(-8, -14, 2, 7, 'a');
          r(-9, -8, 3, 2, 's');
          plate(-6, -15, 12, 12);
        }),
      ],
      [
        'w-head',
        [
          ...part((draw) => {
            head(-5, -20, 10, 5, -4, -19, 8)(draw);
            draw.r(3, -21, 1, 1, 'a');
          }),
          h('g', { key: 'eyes', className: 'w-eyes' }, eyes(-4, -19, 8)[1]),
        ],
      ],
      ...arm(7, -13),
    ],
  }),
  opus: () => ({
    tile: [-5, -15],
    head: [0, -18],
    parts: [
      [
        '',
        part(({ r, plate }) => {
          r(-11, -4, 22, 4, 'iron');
          r(-10, -3, 20, 2, 'ink');
          r(-10, -16, 20, 12, 'd');
          plate(-10, -16, 4, 12);
          plate(6, -16, 4, 12);
          r(-6, -16, 12, 1, 'l');
          r(-12, -15, 2, 7, 'a');
          r(-12, -8, 3, 2, 's');
        }),
      ],
      [
        'w-track',
        part(({ r }) => {
          for (let i = 0; i < 5; i++) r(-9 + i * 4, -2, 2, 1, 's');
        }, false),
      ],
      [
        'w-track w-turned',
        part(({ r }) => {
          for (let i = 0; i < 5; i++) r(-8 + i * 4, -2, 2, 1, 's');
        }, false),
      ],
      [
        'w-head',
        [
          ...part(head(-5, -21, 10, 5, -4, -20, 8)),
          h('g', { key: 'eyes', className: 'w-eyes' }, eyes(-4, -20, 8)[1]),
        ],
      ],
      ...arm(11, -14),
    ],
  }),
  gpt: () => ({
    tile: [-5, -14],
    head: [4, -18],
    parts: [
      [
        '',
        part(({ r, plate }) => {
          r(-7, -3, 14, 3, 'iron');
          r(-5, -2, 2, 1, 's');
          r(3, -2, 2, 1, 's');
          plate(-6, -15, 12, 12);
        }),
      ],
      [
        '',
        part(({ r, line }) => {
          line(-4, -15, -7, -19, 'a');
          r(-8, -20, 3, 3, 'c');
        }),
      ],
      [
        'w-hand w-tool',
        [
          ...part(({ r, line }) => {
            line(-5, -18, 3, -19, 'a');
            r(2, -21, 6, 5, 's');
            r(3, -20, 4, 3, 'ink');
            r(8, -19, 2, 1, 'sun');
          }),
          h(
            'g',
            { key: 'eyes', className: 'w-eyes' },
            part(({ r }) => r(4, -19, 2, 1, 'eye'), false),
          ),
        ],
      ],
    ],
  }),
  other: () => ({
    tile: [-5, -13],
    head: [0, -15],
    parts: [
      ['w-leg', part(({ r }) => r(-4, -2, 3, 2, 'iron'))],
      ['w-leg w-other', part(({ r }) => r(1, -2, 3, 2, 'iron'))],
      ['', part(({ plate }) => plate(-6, -14, 12, 12))],
      [
        'w-head',
        [
          ...part(head(-6, -17, 12, 3, -6, -17, 12)),
          h('g', { key: 'eyes', className: 'w-eyes' }, eyes(-6, -17, 12)[1]),
        ],
      ],
      ...arm(7, -11),
    ],
  }),
};
const built = new Map(),
  robotOf = (model) => {
    if (!built.has(model)) built.set(model, ROBOTS[model]());
    return built.get(model);
  };

// The ground behind a logo: dark, light or grey, whichever leaves its edge the most visible. Only the edge counts: the
// rest of the logo never touches the ground. An image that cannot be read gets the grey, where black and white both show.
const GROUNDS = { dark: '#0b0e13', light: '#ffffff', grey: '#767676' },
  grounds = new Map();
const light = (r, g, b) => {
  const [x, y, z] = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
};
const LEVELS = { dark: light(11, 14, 19), light: 1, grey: light(118, 118, 118) };
export function groundOf(data, size) {
  const alpha = (x, y) =>
      x < 0 || y < 0 || x >= size || y >= size ? 0 : data[(y * size + x) * 4 + 3],
    lost = { dark: 0, light: 0, grey: 0 };
  let edge = 0;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      if (
        alpha(x, y) < 128 ||
        Math.min(alpha(x - 1, y), alpha(x + 1, y), alpha(x, y - 1), alpha(x, y + 1)) >= 128
      )
        continue;
      edge++;
      const i = (y * size + x) * 4,
        own = light(data[i], data[i + 1], data[i + 2]);
      for (const name in lost) {
        const [a, b] = [own, LEVELS[name]].sort((p, q) => q - p);
        if ((a + 0.05) / (b + 0.05) < 2) lost[name]++;
      }
    }
  if (!edge || lost.dark <= edge * 0.15) return 'dark';
  if (lost.light <= edge * 0.15) return 'light';
  return Object.keys(lost).sort((a, b) => lost[a] - lost[b])[0];
}
function readGround(url) {
  if (!grounds.has(url))
    grounds.set(
      url,
      new Promise((done) => {
        const image = new Image();
        image.crossOrigin = 'anonymous';
        image.onerror = () => done('grey');
        image.onload = () => {
          try {
            const size = 32,
              canvas = Object.assign(document.createElement('canvas'), {
                width: size,
                height: size,
              }),
              g = canvas.getContext('2d', { willReadFrequently: true }),
              w = image.naturalWidth || 1,
              ht = image.naturalHeight || 1,
              k = (size - 2) / Math.max(w, ht);
            g.drawImage(image, (size - w * k) / 2, (size - ht * k) / 2, w * k, ht * k);
            done(groundOf(g.getImageData(0, 0, size, size).data, size));
          } catch {
            done('grey');
          }
        };
        image.src = url;
      }).then((name) => {
        grounds.set(url, name);
        return name;
      }),
    );
  return grounds.get(url);
}
// The project's tile: the whole logo, never stretched, or the initials of the project. Neither known: the bare chest.
function Tile({ at: [x, y], logo, name }) {
  const [, seen] = useState(0),
    ground = logo ? readGround(logo) : 'dark';
  useEffect(() => {
    let here = true;
    if (ground.then) ground.then(() => here && seen((n) => n + 1));
    return () => {
      here = false;
    };
  }, [logo]);
  if (!logo && !name) return null;
  const known = ground.then ? 'grey' : ground;
  return h(
    'g',
    { className: 'w-tile', 'data-ground': logo ? known : 'none' },
    px(x, y, 10, 10, GROUNDS[known]),
    logo
      ? h('image', {
          href: logo,
          x: x + 0.5,
          y: y + 0.5,
          width: 9,
          height: 9,
          preserveAspectRatio: 'xMidYMid meet',
        })
      : h(
          'text',
          {
            x: x + 5,
            y: y + 5.3,
            textAnchor: 'middle',
            dominantBaseline: 'central',
            fontSize: 6.4,
            className: 'w-letters',
          },
          projectInitials(name),
        ),
  );
}
export function Robot({ item, model, colour, halo }) {
  const { tile, head: middle, float, parts } = robotOf(model),
    tiled = h(Tile, { key: 'tile', at: tile, logo: item.logo, name: item.project });
  // The tile sits on the body, under the arms and the head that may pass in front of it.
  const at = Math.max(
    1,
    parts.findIndex(([name]) => /head|blade|tool/.test(name)),
  );
  const drawn = parts.map(([name, paths], i) =>
    h('g', { key: i, className: name || undefined }, paths),
  );
  drawn.splice(at, 0, tiled);
  return h(
    'svg',
    {
      className: 'w-robot',
      viewBox: `${-BOT.left} ${-BOT.foot} ${BOT.w} ${BOT.h}`,
      shapeRendering: 'crispEdges',
      'aria-hidden': true,
      style: { '--own': colour },
    },
    px(-9, -1, 18, 2, 'black', { fillOpacity: 0.28 }),
    h('g', { className: float ? 'w-float' : undefined }, halo && haloOf(middle, halo), drawn),
    h(
      'g',
      { className: 'w-bar' },
      ...Array.from({ length: 8 }, (_, i) =>
        px(-12 + i * 3, -3, 3, 3, i % 2 ? '#fff' : 'var(--red)', { key: i }),
      ),
    ),
  );
}
