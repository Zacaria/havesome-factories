// What the landing page's scenes share: the component, a fictional team that never stops, and the dither.
import React from 'react';
import { HavesomeFactories } from './havesome-factories.js';

export { projects } from '../projects.js';
export const Factory = HavesomeFactories.withReact(React),
  scenes = HavesomeFactories.factories;

const TITLES = [
  'Write the welcome email',
  'Check the evening route',
  'Choose the paper stock',
  'Review the signal plan',
  'Prepare the tide chart',
  'Organise the shelves',
  'Confirm the launch date',
  'Sketch a garden map',
  'Gather reference photos',
  'Draft the opening hours',
  'Plan a new stop',
  'Name the spring range',
];
const PROJECTS = ['shop', 'bus', 'garden', 'light', 'tide'],
  MODELS = ['sonnet', 'opus', 'haiku', 'gpt', 'other'],
  ACTIVITIES = ['write', 'browse', 'read', 'run', 'think', 'delegate'],
  TURNS = [34, 112, 8, 63, 27, 71, 5, 128, 41, 15];
export const card = (n) => ({
  id: 'abcdefgh'[n % 8] + n,
  title: TITLES[n % 12],
  project: PROJECTS[(n * 2 + ((n / 5) | 0)) % 5],
  model: MODELS[(n + ((n / 5) | 0)) % 5],
  activity: ACTIVITIES[n % 6],
  turns: TURNS[n % 10],
  thinking: 1 + ((n * 2) % 3),
});

export function team({ from = 1, work = 6, ready = 2, mine = 0, scheduled = 1, blocked = 1 } = {}) {
  let next = from;
  const take = (count) => Array.from({ length: count }, () => card(next++));
  return {
    work: take(work),
    ready: take(ready),
    mine: take(mine),
    scheduled: take(scheduled),
    blocked: take(blocked),
    done: [],
    delivered: 11,
    turn: 0,
    next,
  };
}
// Every desk stays taken: whoever leaves one hands it to the next card, so nobody else changes place.
export function ask(t) {
  const i = (t.turn * 5 + 2) % t.work.length,
    [first, ...ready] = t.ready;
  return {
    ...t,
    done: [],
    mine: [...t.mine, t.work[i]],
    work: t.work.with(i, first),
    ready: [...ready, card(t.next)],
    turn: t.turn + 1,
    next: t.next + 1,
  };
}
export function answer(t, id) {
  const back = t.mine.find((c) => c.id === id) || t.mine[0];
  if (!back) return t;
  const i = (t.turn * 3 + 1) % t.work.length;
  return {
    ...t,
    done: [t.work[i].id],
    delivered: t.delivered + 1,
    mine: t.mine.filter((c) => c !== back),
    work: t.work.with(i, back),
  };
}
// One leaves with its parcel, the next one takes the desk.
export function deliver(t) {
  const i = (t.turn * 5 + 2) % t.work.length,
    [first, ...ready] = t.ready;
  return {
    ...t,
    done: [t.work[i].id],
    delivered: t.delivered + 1,
    work: t.work.with(i, first),
    ready: [...ready, card(t.next)],
    turn: t.turn + 1,
    next: t.next + 1,
  };
}
const cardsOf = (t) =>
  ['work', 'ready', 'mine', 'scheduled', 'blocked'].flatMap((room) =>
    t[room].map((c) => ({ ...c, room })),
  );
export const stateOf = (t, projects) => ({
  cards: cardsOf(t),
  slots: t.work.length,
  done: t.done,
  delivered: t.delivered,
  projects,
});

export const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
export const hash = (x, y = 0) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
export function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    s = (v) => v * v * (3 - 2 * v),
    u = s(x - i),
    v = s(y - j);
  return (
    (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) +
    (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
  );
}
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
// Paints a canvas cell by cell, one canvas pixel per cell: `paint(x, y, t, w, h)` returns [r, g, b] or nothing.
// It keeps moving under « Reduce motion »: slow, no flash.
export function ditherCanvas(canvas, cell, paint, { fps = 10, size } = {}) {
  const g = canvas.getContext('2d');
  let last = -1e9,
    seen = true;
  new IntersectionObserver((list) => {
    seen = list.at(-1).isIntersecting;
  }).observe(canvas);
  const tick = (now) => {
    requestAnimationFrame(tick);
    if (!seen || now - last < 1000 / fps) return;
    last = now;
    const w = size || Math.ceil(canvas.clientWidth / cell),
      h = size || Math.ceil(canvas.clientHeight / cell);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const image = g.createImageData(w, h),
      row = paint.frame?.(now / 1000, w, h);
    for (let y = 0, k = 0; y < h; y++)
      for (let x = 0; x < w; x++, k += 4) {
        const c = paint(x, y, now / 1000, w, h, row);
        if (c) {
          image.data[k] = c[0];
          image.data[k + 1] = c[1];
          image.data[k + 2] = c[2];
          image.data[k + 3] = 255;
        }
      }
    g.putImageData(image, 0, 0);
  };
  requestAnimationFrame(tick);
}
