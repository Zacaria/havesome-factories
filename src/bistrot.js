// The Bistrot: a French restaurant kitchen in steel and copper, where everybody cooks in a copper pot.
import haiku from './art/bistrot/haiku.webp';
import sonnet from './art/bistrot/sonnet.webp';
import opus from './art/bistrot/opus.webp';
import gpt from './art/bistrot/gpt.webp';
import other from './art/bistrot/other.webp';
import props from './art/bistrot/props.webp';
import dishes from './art/bistrot/dishes.webp';
import hats from './art/bistrot/hats.webp';
import skyline from './art/bistrot/skyline.webp';
import { kitchen } from './kitchen.js';

const rnd = (i) => (((Math.sin(i * 127.1) * 43758.5453) % 1) + 1) % 1;
const POT = { row: 0, tall: [9, 15, 23, 31] };
const cast = kitchen({
  heads: {
    haiku: {
      k: 0.9,
      at: [
        [-1.0, -41.0],
        [1.0, -40.0],
        [2.5, -40.5],
        [0.5, -40.0],
        [6.0, -38.5],
        [1.0, -42.0],
        [-1.0, -42.0],
        [-1.5, -42.0],
      ],
    },
    sonnet: {
      k: 0.92,
      at: [
        [-1.0, -44.0],
        [0.0, -43.0],
        [2.0, -43.0],
        [1.0, -42.5],
        [9.0, -39.5],
        [7.0, -41.0],
        [-3.0, -44.0],
        [-1.0, -44.0],
      ],
    },
    opus: {
      k: 1.05,
      at: [
        [-2.0, -42.0],
        [-2.5, -42.0],
        [-1.5, -42.0],
        [-2.0, -42.0],
        [-2.0, -41.5],
        [-4.0, -42.0],
        [-3.5, -42.0],
        [-3.0, -42.0],
      ],
    },
    gpt: {
      k: 1.1,
      at: [
        [0.0, -47.0],
        [-1.0, -46.0],
        [0.0, -46.0],
        [0.0, -45.0],
        [0.0, -46.0],
        [0.0, -46.0],
        [-1.0, -46.0],
        [-1.0, -46.0],
      ],
    },
    other: {
      k: 1.05,
      at: [
        [0.0, -39.0],
        [3.0, -39.0],
        [4.0, -39.0],
        [1.0, -39.0],
        [4.0, -39.5],
        [4.0, -39.5],
        [-1.0, -41.0],
        [0.0, -41.0],
      ],
    },
  },
  hats: [0, 7, 15, 27],
  dish: () => POT,
  beside: true,
  low: 0.72,
  // A silver cloche.
  parcel({ g, art, x, y, s, flip }) {
    g.drawImage(
      art.dishes,
      4 * 76,
      0,
      76,
      64,
      Math.round(x + (flip ? -13 : 13) * s - 19),
      Math.round(y - 21 * s - 32),
      38,
      32,
    );
  },
});

const zones = {
  work: '#ff9a4a',
  ready: '#8fd0b0',
  scheduled: '#8ab8e6',
  mine: '#ffc53d',
  blocked: '#ff3b4e',
  exit: '#3ddc97',
};
const decor = {
  zones,
  ground: '#1f242b',
  // Ready: the steel pass. Scheduled: the cold room. Waiting on the owner: paper screens in a wooden frame, lit from inside
  // when a card waits. Blocked: a red and white barricade.
  walls: {
    ready: { cap: '#d3dae0', edge: '#7d8993', side: '#4b555e' },
    scheduled: { cap: '#b9cbd9', edge: '#6d8496', side: '#3d4d5b' },
    mine: { cap: '#d29a5c', edge: '#8a5528', side: '#4a3020' },
    blocked: { cap: '#f0ecf4', edge: '#8d2438', side: '#c8304a' },
  },
  faces: {
    ready({ R, block, x, y, w, h, right }) {
      R(x, y, w, h, '#4b555e');
      for (let a = x + 2; a < right; a += 14) {
        block(a, y + 2, 10, h - 5, '#8a969f');
        block(a + 1, y + 3, 8, 1, '#c3ccd3');
        block(a - 2, y, 1, h, '#343c44');
      }
      R(x, y + h - 2, w, 2, '#343c44');
    },
    scheduled({ R, block, x, y, w, h, right }) {
      R(x, y, w, h, '#3d4d5b');
      // The cold room: insulated panels, frost along the top.
      for (let a = x + 1; a < right; a += 22) {
        block(a, y + 1, 20, h - 3, '#7f97a9');
        block(a + 1, y + 2, 18, 1, '#a9c0d0');
        block(a + 16, y + 4, 1.5, Math.max(2, h - 9), '#c6d2db');
      }
      for (let a = x; a < right; a += 3) block(a, y, 2, (1 + rnd(a) * 3) | 0, '#e6f3fb', 0.8);
    },
  },
  // A checkered stone floor, kept dark.
  slab(R, x, y, k) {
    for (const a of [0, 16])
      R(
        x + a,
        y,
        16,
        16,
        a
          ? ['#2b313a', '#2d343d', '#2a3038'][(k * 3) | 0]
          : ['#232830', '#242a32', '#22272e'][(k * 3) | 0],
      );
    R(x, y, 32, 0.5, '#1a1e24');
    R(x, y, 0.5, 16, '#1a1e24');
    R(x + 16, y, 0.5, 16, '#1a1e24');
    if (k > 0.8) R(x + 6 + k * 10, y + 7, 9, 0.5, '#3a424d');
  },
  // Lamps and steel on the tiles.
  lights: ['#ffb878', '#a8c8e0', '#ffd9a8'],
  glow: 0.11,
  back({ g, R, W, art }) {
    const w = art.skyline.width >> 1;
    for (let x = 0; x < W; x += w) g.drawImage(art.skyline, x, -3, w, 31);
    R(0, 0, W, 30, '#10151c', 0.2);
  },
  ledge: ['#7d8993', '#d3dae0', '#0e1217'],
  threshold: ['#b87844', 0.8],
  front: ['#4b555e', '#a9b4bd'],
  // A door on the dining room, and the trolley.
  exit({ R, dither, prop, e, H }) {
    R(e.x + 12, 40, e.w - 22, 44, '#14181e');
    R(e.x + 14, 42, e.w - 26, 42, '#4a2024');
    dither(e.x + 14, 42, e.w - 26, 42, '#ffb45a', 0.75, (_u, v) => 0.9 - v);
    R(e.x + 11, 38, e.w - 20, 3, '#c98a50');
    R(e.x + 10, 85, e.w - 18, 5, zones.exit, 0.8);
    prop(6, e.x + e.w / 2, H - 8, 0.05);
  },
  // Each one along the back wall: its picture, how far from the right, how low, and the width it takes to show it.
  shade: '18,24,32',
  props: [
    [0, 32, 26, 230],
    [2, 88, 22, 290],
    [1, 144, 22, 350],
    [3, 196, 24, 410],
    [5, 246, 20, 470],
  ],
  dim: 0.36,
};

export const BISTROT = {
  id: 'bistrot',
  tables: true,
  images: { haiku, sonnet, opus, gpt, other, props, dishes, hats, skyline },
  cast,
  decor,
};
