// The Trattoria: a warm Italian kitchen, where each model cooks its own dish.
import haiku from './art/trattoria/haiku.webp';
import sonnet from './art/trattoria/sonnet.webp';
import opus from './art/trattoria/opus.webp';
import gpt from './art/trattoria/gpt.webp';
import other from './art/trattoria/other.webp';
import props from './art/trattoria/props.webp';
import dishes from './art/trattoria/dishes.webp';
import hats from './art/trattoria/hats.webp';
import skyline from './art/trattoria/skyline.webp';
import { kitchen } from './kitchen.js';

const rnd = (i) => (((Math.sin(i * 127.1) * 43758.5453) % 1) + 1) % 1;
// Spaghetti, pizzas, lasagne and ice cream: a row of the dishes sheet each.
const SPAGHETTI = { row: 0, tall: [8, 16, 20, 29] },
  DISHES = {
    gpt: SPAGHETTI,
    other: SPAGHETTI,
    sonnet: { row: 1, tall: [8, 17, 23, 31] },
    opus: { row: 2, tall: [10, 13, 18, 25] },
    haiku: { row: 3, tall: [13, 18, 25, 31], cold: true },
  };
const cast = kitchen({
  heads: {
    haiku: {
      k: 1,
      at: [
        [-0.5, -40.5],
        [-0.5, -40.0],
        [2.5, -39.5],
        [0.5, -39.5],
        [-2.0, -40.5],
        [7.5, -37.0],
        [-1.0, -40.5],
        [-1.5, -40.5],
      ],
    },
    sonnet: {
      k: 1.05,
      at: [
        [-2.0, -44.5],
        [-2.0, -44.5],
        [-0.5, -44.5],
        [-1.0, -44.5],
        [4.0, -41.0],
        [-2.5, -44.5],
        [-3.5, -44.5],
        [-3.0, -44.5],
      ],
    },
    opus: {
      k: 1.05,
      at: [
        [-0.5, -43.5],
        [-1.5, -43.0],
        [-0.5, -43.0],
        [0.0, -43.0],
        [0.0, -43.0],
        [-1.0, -43.0],
        [-0.5, -43.0],
        [-1.5, -43.0],
      ],
    },
    gpt: {
      k: 1.3,
      at: [
        [-0.5, -42.5],
        [-1.0, -42.5],
        [2.5, -42.5],
        [0.5, -42.5],
        [0.0, -42.0],
        [0.0, -42.5],
        [0.0, -42.5],
        [-0.5, -42.5],
      ],
    },
    other: {
      k: 1.1,
      at: [
        [0.0, -37.5],
        [1.0, -37.5],
        [2.0, -37.5],
        [1.0, -37.5],
        [7.5, -36.5],
        [6.0, -36.5],
        [0.0, -37.5],
        [-2.0, -37.5],
      ],
    },
  },
  hats: [0, 6, 13, 21.5],
  dish: (hero) => DISHES[hero],
  // Pizza boxes.
  parcel({ R, INK, x, y, s, flip }) {
    for (let i = 0; i < 3; i++) {
      const bx = x + (flip ? -21 : 6),
        by = y - 20 * s - i * 4;
      R(bx - 0.5, by - 0.5, 16, 5, INK);
      R(bx, by, 15, 4, '#f1e4cc');
      R(bx, by, 15, 1, '#fff8ea');
      R(bx + 8, by + 1.5, 5, 1.5, '#d8402f');
    }
  },
});

const zones = {
  work: '#ff9a4a',
  ready: '#8fd0b0',
  scheduled: '#8f8bd8',
  mine: '#ffc53d',
  blocked: '#ff3b4e',
  exit: '#3ddc97',
};
const decor = {
  zones,
  ground: '#2c1812',
  // Ready: a wooden counter. Scheduled: a stone wall. Waiting on the owner: paper screens in a wooden frame, lit from inside
  // when a card waits. Blocked: a red and white barricade.
  walls: {
    ready: { cap: '#d8d2c4', edge: '#8d7a62', side: '#5a3a24' },
    scheduled: { cap: '#8a8494', edge: '#5c5768', side: '#3b3746' },
    mine: { cap: '#c98f4e', edge: '#7d4f28', side: '#4e2f1c' },
    blocked: { cap: '#f0ecf4', edge: '#8d2438', side: '#c8304a' },
  },
  faces: {
    ready({ R, block, x, y, w, h, right }) {
      R(x, y, w, h, '#5a3620');
      for (let a = x + 2; a < right; a += 14) {
        block(a, y + 2, 10, h - 5, '#6f4629');
        block(a + 1, y + 3, 8, 1, '#8a5a36');
        block(a - 2, y, 1, h, '#3c2314');
      }
      R(x, y + h - 2, w, 2, '#3c2314');
    },
    scheduled({ R, block, x, y, w, h, right }) {
      R(x, y, w, h, '#2a2733');
      for (let row = 0; row * 4 < h; row++)
        for (let a = x - (row % 2 ? 5 : 0); a < right; a += 10)
          block(
            a + 0.5,
            y + row * 4 + 0.5,
            9,
            Math.min(3.5, h - row * 4 - 0.5),
            rnd(a * 3 + row * 17) > 0.75 ? '#6b6678' : '#524d60',
          );
    },
  },
  slab(R, x, y, k) {
    R(x, y, 32, 16, ['#33201a', '#372119', '#2f1b15'][(k * 3) | 0]);
    R(x, y, 32, 0.5, '#1f110d');
    R(x, y, 0.5, 16, '#1f110d');
    if (k > 0.8) R(x + 6 + k * 10, y + 7, 9, 0.5, '#452c22');
  },
  // Warm light on the tiles.
  lights: ['#ffb05a', '#ff8a3a', '#ffd08a'],
  glow: 0.13,
  back({ g, R, W, art }) {
    const w = art.skyline.width >> 1;
    for (let x = 0; x < W; x += w) g.drawImage(art.skyline, x, -3, w, 31);
    R(0, 0, W, 30, '#1c0e08', 0.28);
  },
  ledge: ['#4a2c1c', '#8a5a36', '#150b08'],
  threshold: ['#7a5238', 0.9],
  front: ['#5a3620', '#a8744a'],
  // A door on the evening, and the scooter.
  exit({ R, dither, prop, e, H }) {
    R(e.x + 12, 40, e.w - 22, 44, '#1a0d08');
    R(e.x + 14, 42, e.w - 26, 42, '#33406e');
    dither(e.x + 14, 58, e.w - 26, 26, '#ff9a5a', 0.7, (_u, v) => v);
    R(e.x + 11, 38, e.w - 20, 3, '#8a5a36');
    R(e.x + 10, 85, e.w - 18, 5, zones.exit, 0.8);
    prop(6, e.x + e.w / 2, H - 8, 0.05);
  },
  // Each one along the back wall: its picture, how far from the right, how low, and the width it takes to show it.
  shade: '30,14,8',
  props: [
    [0, 32, 26, 230],
    [2, 88, 22, 290],
    [1, 144, 22, 350],
    [3, 196, 24, 410],
    [5, 246, 20, 470],
  ],
  dim: 0.36,
};

export const TRATTORIA = {
  id: 'trattoria',
  tables: true,
  images: { haiku, sonnet, opus, gpt, other, props, dishes, hats, skyline },
  cast,
  decor,
};
