// Where everything stands in the Workshop, never higher than the Queue at the same width. Pure, in CSS pixels.
// A robot is drawn on a grid of 30 × 23 cells; `scale` is how many CSS pixels a cell takes.
import { houseLayout } from './queue-layout.js';

export const BOT = { w: 30, h: 23, left: 14, foot: 22 };
const SIDES = ['ready', 'scheduled', 'mine', 'blocked'],
  TITLE = 15,
  BELT = 16,
  NEXT = 55;
// The narrowest station: a robot, then at least 5 cells of its screens in the clear.
const STATION = 34;

export function workshopLayout({ width, max, counts = {}, big = false, tall = 0 }) {
  const W = Math.max(300, Math.round(width)),
    total = Math.max(1, max),
    queue = houseLayout({ width: W, max: total, counts, big, tall });
  const vertical = queue.vertical,
    title = big ? 26 : TITLE,
    near = big ? 72 : NEXT,
    side = 2;
  const count = (kind) => counts[kind] || 0,
    per = (w) => Math.max(1, Math.floor((w - 2) / near)),
    line = BOT.h * side + (big ? 18 : 0);
  const needs = (kind, w) => title + Math.ceil(Math.max(1, count(kind)) / per(w)) * line + 4;
  const nameOf = (scale) => (scale < 1.5 ? 0 : big ? 32 : vertical ? 11 : 13);
  // The biggest robots that fit in `lines(scale)` rows on a width; past the smallest, stations get narrower.
  const fit = (w, room, stations) => {
    for (const scale of big ? [6, 5, 4, 3, 2] : [3, 2, 1.5, 1]) {
      const rowH = BOT.h * scale + nameOf(scale),
        most = Math.max(1, Math.floor((w - 8) / (STATION * scale)));
      const rows = Math.ceil(stations / most),
        last = scale === (big ? 2 : 1);
      if (rows * rowH <= room || last) {
        const lines = big || !last ? rows : Math.min(rows, Math.max(1, Math.floor(room / rowH)));
        return { scale, rows: lines, cols: Math.ceil(stations / lines), rowH };
      }
    }
  };
  let H,
    rooms,
    grid,
    belt = null,
    bands;
  if (vertical) {
    const half = Math.round(W / 2),
      out = big ? 72 : 56,
      low = Math.round((W - out) / 2);
    const top = big ? Math.max(needs('ready', half), needs('scheduled', half)) : 65,
      down = big ? Math.max(needs('mine', low), needs('blocked', low)) : 64;
    const room = Math.max(0, queue.height - top - down - title - (big ? 6 : 0));
    grid = fit(W, room, total);
    const oH = title + grid.rows * grid.rowH + (big ? 6 : 0);
    H = top + oH + down;
    rooms = {
      ready: { x: 0, y: 0, w: half, h: top },
      scheduled: { x: half, y: 0, w: W - half, h: top },
      office: { x: 0, y: top, w: W, h: oH },
      mine: { x: 0, y: top + oH, w: low, h: down },
      blocked: { x: low, y: top + oH, w: low, h: down },
      exit: { x: low * 2, y: top + oH, w: W - low * 2, h: down },
    };
    bands = [{ y: top + title, h: oH - title }];
  } else {
    const clamp = (v, low, high) => Math.round(Math.max(low, Math.min(high, v)));
    const yard = big ? clamp(W * 0.19, 110, 310) : clamp(W * 0.137, 118, 180),
      wait = big ? clamp(W * 0.19, 110, 310) : clamp(W * 0.157, 140, 196),
      out = big ? 90 : clamp(W * 0.065, 60, 80);
    const oW = W - yard - wait - out,
      half = Math.ceil(total / 2);
    const high = (queue.height - BELT) / 2,
      room = Math.max(0, high - title - (big ? 6 : 0));
    grid = fit(oW, room, half);
    const h = Math.floor(
        big
          ? Math.max(
              high,
              title + grid.rows * grid.rowH + 6,
              needs('ready', yard),
              needs('scheduled', yard),
              needs('mine', wait),
              needs('blocked', wait),
            )
          : high,
      ),
      low = h + BELT;
    H = h * 2 + BELT;
    belt = { y: h, h: BELT };
    rooms = {
      ready: { x: 0, y: 0, w: yard, h },
      scheduled: { x: 0, y: low, w: yard, h },
      office: { x: yard, y: 0, w: oW, h: H },
      mine: { x: W - out - wait, y: 0, w: wait, h },
      blocked: { x: W - out - wait, y: low, w: wait, h },
      exit: { x: W - out, y: 0, w: out, h: H },
    };
    bands = [
      { y: title, h: h - title },
      { y: low + title, h: h - title },
    ];
  }
  // Robots are placed by the middle of their box, on whole pixels.
  const place = (x, foot, scale) => ({
    x: Math.round(x),
    y: Math.round(foot) - (BOT.foot - BOT.h / 2) * scale,
    foot: Math.round(foot),
  });
  const { scale, rows, cols, rowH } = grid,
    cell = (rooms.office.w - 8) / cols,
    pitch = bands[0].h / rows,
    wide = Math.min(cell / scale - 1, 46);
  // The robot on the left of its station, its screens on the right; the free height goes to the screens.
  const screenW = Math.max(Math.min(9, wide - 14), Math.min(14, wide - 28)),
    above = (pitch - nameOf(scale)) / scale - 1,
    screenH = Math.max(6, Math.min(9, Math.floor((above - 8) / 3))),
    base = Math.max(4, Math.min(9, Math.floor(above - screenH * 3 - 1)));
  const desks = Array.from({ length: total }, (_, i) => {
    const band = bands[i % bands.length],
      n = Math.floor(i / bands.length),
      row = Math.floor(n / cols),
      left = rooms.office.x + 4 + cell * (n % cols),
      mid = left + cell / 2;
    const foot = Math.round(band.y + pitch * (row + 1) - nameOf(scale) - scale),
      x0 = Math.round(mid - (wide * scale) / 2);
    return {
      ...place(x0 + 15 * scale, foot, scale),
      left: x0,
      mid: Math.round(mid),
      name: foot + scale,
    };
  });
  // The other rooms: rows of robots from the door; without room for all, the last place shows « +N ».
  const places = {};
  for (const kind of SIDES) {
    const r = rooms[kind],
      n = count(kind),
      cols = per(r.w),
      lines = big
        ? Math.max(1, Math.ceil(n / cols))
        : Math.max(1, Math.floor((r.h - title - 2) / line)),
      cap = cols * lines,
      step = (r.w - 2) / cols;
    places[kind] = {
      size: BOT.w * side,
      cap,
      shown: n <= cap ? n : cap - 1,
      at: (i) => {
        const col = i % cols,
          row = Math.floor(i / cols),
          x = kind === 'ready' ? r.x + r.w - step * (col + 0.5) : r.x + step * (col + 0.5);
        return place(
          x,
          big ? r.y + title + line * (row + 1) - 20 : r.y + r.h - 4 - line * row,
          side,
        );
      },
    };
  }
  // From a place to the belt, along it, then to the next place. Without a belt, straight.
  const along = belt && belt.y + BELT - 3 - (BOT.foot - BOT.h / 2) * 2,
    gate = rooms.exit.y + rooms.exit.h - 30;
  return {
    width: W,
    height: H,
    vertical,
    rooms,
    belt,
    desks,
    scale,
    cell,
    rowH: pitch,
    wide,
    named: nameOf(scale) > 0,
    screen: { w: screenW, h: screenH, base },
    side,
    places,
    spot: (kind, i) => (kind === 'work' ? desks[i] : places[kind].at(i)),
    toHall: (p) =>
      belt
        ? [
            { x: p.x, y: p.y },
            { x: p.x, y: along },
          ]
        : [{ x: p.x, y: p.y }],
    outside: belt
      ? { before: [{ x: -50, y: along }], after: [{ x: W + 50, y: along }] }
      : {
          before: [{ x: -50, y: 38 }],
          after: [
            { x: W - 20, y: gate },
            { x: W + 50, y: gate },
          ],
        },
  };
}
