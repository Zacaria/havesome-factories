// The Forge: a night roof in Neo-Tokyo, where each card is a hero that fights a drone.
import haiku from './art/haiku.webp';
import sonnet from './art/sonnet.webp';
import opus from './art/opus.webp';
import gpt from './art/gpt.webp';
import other from './art/other.webp';
import drone from './art/drone.webp';
import props from './art/props.webp';
import skyline from './art/skyline.webp';
import { AURA, levelOf, auraOfFrame, heroSheet } from './forge-art.js';

const HALO = '#c9b2ff',
  CYAN = '#6ff2ff',
  FIGHT = 3.6;
const rnd = (i) => (((Math.sin(i * 127.1) * 43758.5453) % 1) + 1) % 1;
// What a hero and its drone do along one fight (0 to 1): the hero's frame, the drone's.
const HERO = (p) => (p < 0.45 ? 0 : p < 0.58 ? 4 : p < 0.72 ? 5 : p < 0.82 ? 6 : p < 0.9 ? 7 : 0);
const DRONE = (p, t) =>
  p < 0.45
    ? ((t * 9) | 0) % 3
    : p < 0.6
      ? 3
      : p < 0.66
        ? 4
        : p < 0.72
          ? 5
          : p < 0.8
            ? 6
            : p < 0.88
              ? 7
              : -1;

// The middle of each hero's head in its 8 frames, from the feet, and the radius of the halo behind it, in layout pixels.
const HEADS = {
  haiku: {
    r: 14,
    at: [
      [7, -40],
      [8, -39],
      [9, -35],
      [9, -39],
      [6, -33],
      [7, -38],
      [5, -33],
      [7, -29],
    ],
  },
  sonnet: {
    r: 14,
    at: [
      [6, -44],
      [10, -41],
      [8, -41],
      [9, -40],
      [9, -41],
      [7, -38],
      [7, -35],
      [6, -44],
    ],
  },
  opus: {
    r: 14,
    at: [
      [3, -47],
      [4, -47],
      [19, -46],
      [23, -45],
      [4, -47],
      [6, -47],
      [12, -47],
      [5, -47],
    ],
  },
  gpt: {
    r: 23,
    at: [
      [8, -42],
      [6, -42],
      [8, -43],
      [10, -42],
      [10, -38],
      [8, -37],
      [6, -42],
      [7, -42],
    ],
  },
  other: {
    r: 18,
    at: [
      [4, -43],
      [5, -43],
      [4, -43],
      [5, -43],
      [9, -43],
      [7, -42],
      [10, -40],
      [4, -43],
    ],
  },
};

function cast({ g, R, ring, INK, colourOf, works, alphaOf, state, scene }) {
  // What is left of this frame's time to make new flames, in milliseconds.
  let spare = 0;
  // The strike of each hero, from its place towards the drone. `p` goes from 0 to 1.
  function strike(a, p, to) {
    const { x, y, dir, scale: s } = a,
      at = (dx, dy) => [x + dir * dx * s, y + dy * s];
    if (a.hero === 'haiku') {
      for (let i = 0; i < 3; i++)
        ring(
          x,
          y - 4 - i * 5 * s,
          (24 - i * 4) * s,
          (7 - i) * s,
          i ? CYAN : '#e9ffff',
          i ? 1 : 2,
          (p * 1.3 + i * 0.3) % 1,
          ((p * 1.3 + i * 0.3) % 1) + 0.5,
        );
    } else if (a.hero === 'sonnet') {
      const [cx, cy] = at(8, -26);
      for (let i = 0; i < 46; i++) {
        const u = i / 46,
          b = -1.5 + u * 2.7;
        if (u > p * 1.6 || u < p * 1.6 - 0.95) continue;
        const thick = Math.sin(u * Math.PI) * 6 * s;
        for (let r = 0; r < thick + 1; r++)
          R(
            cx + dir * Math.cos(b) * (31 * s - r),
            cy + Math.sin(b) * (27 * s - r),
            1.5,
            1.5,
            r < 1 || r > thick - 1 ? '#38c8ff' : '#f2ffff',
          );
      }
    } else if (a.hero === 'opus') {
      const [hx, hy] = at(17, -36);
      for (let k = -1; k <= 1; k++)
        for (let i = 0; i < 16; i++) {
          const u = i / 15;
          if (u > p * 3) break;
          R(
            hx + (to.x - hx) * u,
            hy + (to.y - hy) * u + k * 5 * Math.sin(u * Math.PI),
            2,
            k ? 1 : 2,
            k ? '#8f9dff' : '#eafcff',
          );
        }
      if (p > 0.25) {
        ring(to.x, to.y, 12 * s, 12 * s, '#a878ff', 1.5);
        ring(to.x, to.y, (9 + p * 2) * s, (9 + p * 2) * s, '#6f4dff', 1);
      }
    } else if (a.hero === 'gpt') {
      const [mx, my] = at(26, -46),
        n = p < 0.6 ? 9 - p * 6 : 0;
      for (let i = 0; i < n; i++)
        R(
          mx + dir * i * 1.4 - 1,
          my - (n - i) / 2.4,
          2,
          Math.max(1, (n - i) / 1.2),
          i < 3 ? '#fff3c0' : i < 6 ? '#ffc53d' : '#ff7a18',
        );
      for (let i = 0; i < 9; i++) {
        const u = i / 8;
        if (Math.abs(u - p * 1.8) < 0.3)
          R(mx + (to.x - mx) * u, my + (to.y - my) * u, 3, 1.5, '#ffd98a');
      }
    } else {
      const [cx, cy] = at(33, -30);
      for (let i = 0; i < 2; i++) {
        const q = p - i * 0.25;
        if (q > 0)
          ring(cx, cy, (4 + q * 13) * s, (5 + q * 17) * s, i ? '#8f9dff' : CYAN, i ? 1 : 2);
      }
    }
  }
  // Opus is always surrounded by her screens: those behind her first, the others once she is drawn.
  function screens(a, t, front) {
    for (let i = 0; i < 4; i++) {
      const b = t * 0.7 + a.phase * 6 + (i * Math.PI) / 2,
        near = Math.sin(b);
      if (near > 0 !== front) continue;
      const w = near > 0 ? 9 : 7,
        h = near > 0 ? 7 : 5,
        x = Math.round(a.x + Math.cos(b) * 25 * a.scale - w / 2),
        y = Math.round(a.y - 34 * a.scale + near * 8 - h / 2);
      R(x, y, w, h, '#0d3550');
      R(x, y, w, 1, CYAN);
      R(x, y + h - 1, w, 1, '#2f9fc4');
      R(x, y, 1, h, '#2f9fc4');
      R(x + w - 1, y, 1, h, '#2f9fc4');
      R(x + 2, y + 2, w - 4 - ((i + (t | 0)) % 3), 1, CYAN);
      if (h > 5) R(x + 2, y + 4, w - 5, 1, '#4cc4e6');
    }
  }
  function lightning(a, t) {
    const beat = Math.floor(t * 3 + a.phase * 9);
    for (let k = 0; k < 2; k++) {
      let x = a.x + (k ? 1 : -1) * (13 + rnd(beat + k) * 6) * a.scale,
        y = a.y - 58 * a.scale;
      for (let i = 0; i < 6; i++) {
        const nx = x + (rnd(beat * 3 + k * 7 + i) - 0.5) * 13,
          ny = y + 9 * a.scale;
        for (let j = 0; j <= 6; j++)
          R(x + ((nx - x) * j) / 6, y + ((ny - y) * j) / 6, 1, 2, i % 2 ? '#ffd9e2' : '#ffffff');
        x = nx;
        y = ny;
      }
    }
  }
  // The halo behind the head of a card that thinks: a few dots, a whole ring, then a bright disc with rays. It turns
  // slowly and follows the head without jumping from frame to frame. Its dark edge keeps it apart from the flames.
  function halo(a, t, level, x, y, pose, flip) {
    const { r, at } = HEADS[a.hero],
      s = a.scale,
      to = [at[pose][0] * s * (flip ? -1 : 1), at[pose][1] * s],
      near = a.halo && !a.path.length ? 0.16 : 1;
    a.halo = to.map((v, i) => (near === 1 ? v : a.halo[i] + (v - a.halo[i]) * near));
    const cx = x + a.halo[0],
      cy = y + a.halo[1],
      R0 = (r + [-1, 0, 2][level - 1]) * s,
      turn = t / 24 + a.phase;
    g.fillStyle = `rgba(140,100,255,${[0.12, 0.3, 0.6][level - 1]})`;
    g.beginPath();
    g.arc(cx, cy, R0, 0, 7);
    g.fill();
    if (level > 1) ring(cx, cy, R0, R0, INK, 4);
    if (level > 1) ring(cx, cy, R0, R0, HALO, 2);
    else
      for (let i = 0; i < 12; i++) {
        const b = (i / 12 + turn) * Math.PI * 2;
        const dx = cx + Math.cos(b) * R0,
          dy = cy + Math.sin(b) * R0;
        R(dx - 2, dy - 2, 4, 4, INK);
        R(dx - 1, dy - 1, 2, 2, ((i + t / 1.5) | 0) % 12 < 4 ? '#f6f0ff' : HALO);
      }
    if (level === 3)
      for (let i = 0; i < 12; i++) {
        const b = (i / 12 + turn) * Math.PI * 2,
          long = i % 2 ? 2 : 5;
        for (let j = 0; j < long; j++)
          R(cx + Math.cos(b) * (R0 + 3 + j) - 1, cy + Math.sin(b) * (R0 + 3 + j) - 1, 2, 2, HALO);
      }
    // A light goes round the ring in eight seconds.
    if (level > 1) {
      const light = (t / 8 + a.phase) % 1;
      ring(cx, cy, R0, R0, '#f6f0ff', 2, light, light + 0.09 * level);
    }
  }

  function actor(a, t) {
    const here = !a.path.length,
      fighting = works(a),
      p = fighting ? (t / FIGHT + a.phase) % 1 : 0,
      { dir, scale: s } = a,
      floats = a.hero === 'opus';
    let pose = fighting ? HERO(p) : 0,
      flip = here ? dir < 0 : a.left,
      dx = 0;
    if (!here) pose = floats ? 2 + (((t * 5) | 0) % 2) : 1 + (((t * (a.run ? 13 : 9)) | 0) % 3);
    else if (fighting && a.hero === 'haiku' && p < 0.42) {
      dx = Math.sin((p / 0.42) * Math.PI * 2) * 5;
      pose = 1 + (((t * 7) | 0) % 3);
      flip = Math.cos((p / 0.42) * Math.PI * 2) * dir < 0;
    }
    const grey = a.kind === 'blocked' && here,
      x = Math.round(a.x + dx),
      lift = floats
        ? Math.round(4 + Math.sin(t * 1.7 + a.phase * 9) * 2)
        : here && !fighting && a.kind !== 'blocked' && Math.sin(t * 2.4 + a.phase * 20) > 0.3
          ? 0.5
          : 0,
      y = Math.round(a.y) + 1 - lift;
    const { art } = scene(),
      sheet = heroSheet(art, a.hero, grey ? '#7d7a90' : colourOf(a), s),
      level = a.kind === 'scheduled' || grey ? 0 : levelOf(a.item);
    g.save();
    g.globalAlpha = alphaOf(a);
    g.fillStyle = 'rgba(4,3,12,.6)';
    g.beginPath();
    g.ellipse(x, a.y, 15 * s, 4.5 * s, 0, 0, 7);
    g.fill();
    ring(x, a.y, 16 * s, 5 * s, colourOf(a), 1.5);
    if (floats && fighting) screens(a, t, false);
    // The body and its flames are mirrored together; the flames stay behind, then the halo.
    g.save();
    g.translate(x, y);
    if (flip) g.scale(-1, 1);
    // Flames not yet drawn are made a few at a time, so that no frame waits for all of them.
    if (a.burns !== sheet) {
      a.burns = sheet;
      a.flames = null;
    }
    if (level) {
      const began = performance.now(),
        flames = auraOfFrame(
          sheet,
          pose,
          level,
          ((t * 7 + a.phase * 5) | 0) % 3,
          !a.under,
          spare > 0 || !a.flames,
        );
      spare -= performance.now() - began;
      if (flames) a.flames = flames;
      if (a.flames) g.drawImage(a.flames, -sheet.w / 4 - AURA.left, -sheet.h / 2 - AURA.top);
    }
    if (a.item.thinking && !a.vanish) {
      g.restore();
      halo(a, t, a.item.thinking, x, y, pose, flip);
      g.save();
      g.translate(x, y);
      if (flip) g.scale(-1, 1);
    } else a.halo = null;
    if (grey) g.filter = 'brightness(.78) saturate(.4)';
    g.drawImage(
      sheet.canvas,
      pose * sheet.w,
      0,
      sheet.w,
      sheet.h,
      -sheet.w / 4,
      -sheet.h / 2,
      sheet.w / 2,
      sheet.h / 2,
    );
    g.restore();
    if (level === 3) lightning(a, t);
    if (level)
      for (let i = 0; i < level * 2; i++) {
        const u = (t * 0.5 + rnd(i + a.phase * 50)) % 1;
        R(
          x + (rnd(i * 3 + a.phase * 9) - 0.5) * 38 * s,
          y - 12 - u * (34 + level * 9) * s,
          1,
          u < 0.5 ? 2 : 1,
          level === 3 ? '#ff7a8a' : '#ffd84a',
        );
      }
    if (floats && fighting) screens(a, t, true);
    // The parcel of a delivery.
    if (a.run) {
      const bx = x + (flip ? -15 : 7),
        by = y - 22 * s;
      R(bx - 1, by - 1, 11, 10, INK);
      R(bx, by, 9, 8, '#ffd98a');
      R(bx + 4, by, 1.5, 8, '#3ddc97');
      R(bx, by, 9, 1, '#fff6da');
    }
    if (fighting) fight(a, t, p);
    if (here && !a.vanish) state(a, t, y);
    g.restore();
  }
  // The drone in front of a hero at work: it hovers, dives, breaks, and another one comes.
  function fight(a, t, p) {
    const { x, y, dir, scale: s } = a,
      high = a.hero === 'gpt' ? 45 : a.hero === 'opus' ? 38 : 31,
      q = p > 0.92 ? p - 1 : p,
      enter = Math.min(1, (q + 0.08) / 0.16);
    const to = {
        x: x + dir * (37 - (p > 0.45 && p < 0.6 ? (p - 0.45) * 30 : 0)) * s,
        y:
          y -
          high * s -
          (1 - enter) * 34 +
          (p < 0.6 || p > 0.9 ? Math.sin(t * 3.1 + a.phase * 20) * 2 : (p - 0.6) * 24),
      },
      shape = p > 0.92 ? ((t * 9) | 0) % 3 : DRONE(p, t);
    if (shape >= 0) {
      g.save();
      g.globalAlpha *= shape === 7 ? 0.6 : Math.max(0.15, enter);
      g.translate(Math.round(to.x), Math.round(to.y));
      if (dir < 0) g.scale(-1, 1);
      g.drawImage(scene().art.drone, shape * 72, 0, 72, 60, -18 * s, -15 * s, 36 * s, 30 * s);
      g.restore();
    }
    if (p >= 0.57 && p < 0.73) strike(a, (p - 0.57) / 0.16, to);
  }
  // The rain. Flames not yet drawn get a new share of time.
  function back(t) {
    const { width: W, height: H } = scene().layout;
    spare = 6;
    for (let i = 0; i < Math.min(40, W / 16); i++) {
      const u = (t * (0.9 + rnd(i) * 0.5) + rnd(i + 7)) % 1;
      g.fillStyle = 'rgba(160,190,255,.15)';
      g.fillRect(rnd(i + 20) * W - u * 14, u * H, 0.5, 7);
    }
  }
  function stations(shut) {
    const { props } = scene().art;
    shut.forEach(({ x, y, scale: s }) => {
      g.globalAlpha = 0.75;
      g.drawImage(
        props,
        6 * 108,
        0,
        108,
        108,
        Math.round(x - 21 * s),
        Math.round(y + 5 - 42 * s),
        42 * s,
        42 * s,
      );
      g.globalAlpha = 1;
    });
    return [];
  }
  return { actor, back, stations };
}

const zones = {
  work: '#ff4fa3',
  ready: '#43d9ff',
  scheduled: '#7c80ff',
  mine: '#ffc53d',
  blocked: '#ff3b4e',
  exit: '#3ddc97',
};
const decor = {
  zones,
  ground: '#151229',
  // Ready: a glass railing. Scheduled: a brick wall. Waiting on the owner: paper screens in a wooden frame, lit from inside
  // when a card waits. Blocked: a red and white barricade.
  walls: {
    ready: { cap: '#9fc6d8', edge: '#4e7488', side: '#2a4152' },
    scheduled: { cap: '#8d86c9', edge: '#565093', side: '#39346a' },
    mine: { cap: '#c98f4e', edge: '#7d4f28', side: '#4e2f1c' },
    blocked: { cap: '#f0ecf4', edge: '#8d2438', side: '#c8304a' },
  },
  faces: {
    ready({ R, block, x, y, w, h, right }) {
      R(x, y, w, h, '#17293a');
      R(x, y, w, h - 2, '#43d9ff', 0.22);
      for (let a = x + 2; a < right; a += 14) {
        for (let i = 0; i < h - 3; i++) block(a + 8 - i * 0.6, y + i, 2, 1, '#c9f4ff', 0.4);
        block(a - 2, y, 1.5, h, '#7fa9bd');
      }
      R(x, y + h - 2, w, 2, '#5d8397');
    },
    scheduled({ R, block, x, y, w, h, right }) {
      R(x, y, w, h, '#25214a');
      for (let row = 0; row * 4 < h; row++)
        for (let a = x - (row % 2 ? 5 : 0); a < right; a += 10)
          block(
            a + 0.5,
            y + row * 4 + 0.5,
            9,
            Math.min(3.5, h - row * 4 - 0.5),
            rnd(a * 3 + row * 17) > 0.75 ? '#5a53a0' : '#463f82',
          );
    },
  },
  slab(R, x, y, k) {
    R(x, y, 32, 16, ['#17142c', '#19162f', '#151229'][(k * 3) | 0]);
    R(x, y, 32, 0.5, '#25203f');
    R(x, y, 0.5, 16, '#25203f');
    if (k > 0.8) R(x + 6 + k * 10, y + 7, 9, 0.5, '#0e0c1e');
  },
  // Neon light on the wet floor.
  lights: ['#ff4fa3', '#43d9ff', '#7c5cff'],
  glow: 0.2,
  back({ g, W, art }) {
    for (let x = 0, i = 0; x < W; x += 271, i++) {
      g.save();
      g.translate(i % 2 ? x + 271.5 : x, -11);
      g.scale(i % 2 ? -1 : 1, 1);
      g.drawImage(art.skyline, 0, 0, 271.5, 40);
      g.restore();
    }
  },
  ledge: ['#2b2549', '#4a4074', '#0c0a1a'],
  threshold: ['#4a4074', 0.9],
  front: ['#4a4074', '#8a7fc0'],
  exit({ R, dither, prop, e, H }) {
    prop(4, e.x + e.w / 2, 86, 0.15);
    R(e.x + 10, 87, e.w - 20, 5, zones.exit, 0.8);
    dither(e.x + 6, 92, e.w - 12, 30, zones.exit, 0.5, (_u, v) => 0.5 * (1 - v));
    prop(5, e.x + e.w / 2 - 4, H - 6, 0.2);
  },
  // Each one along the edge of the roof: its picture, how far from the right, how low, and the width it takes to show it.
  shade: '12,10,28',
  props: [
    [0, 62, 10, 230],
    [7, 112, 12, 280],
    [3, 168, 12, 330],
    [1, 240, 14, 400],
    [2, 270, 14, 430],
  ],
  dim: 0.42,
};

export const FORGE = {
  id: 'forge',
  images: { haiku, sonnet, opus, gpt, other, drone, props, skyline },
  cast,
  decor,
};
