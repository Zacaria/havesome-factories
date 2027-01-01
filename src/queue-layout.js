// The queue as a house seen from above. A straight corridor runs from the entrance to the exit: ready cards wait
// outside, running cards sit at a desk, blocked cards wait in the two rooms next to the exit, delivered cards leave.
// houseLayout is pure: (width, desks, robots per room, enlarged) → rooms, desks and the way from any spot to the
// corridor. Wide: entrance on the left, exit on the right. Narrow: entrance on top, exit at the bottom.
const HOUSE_KINDS = ['ready', 'scheduled', 'work', 'mine', 'blocked'];
function houseLayout({ width, max, counts = {}, big = false, tall = 0 }) {
  const W = Math.max(300, Math.round(width)),
    vertical = W < (big ? 900 : 640),
    hall = big ? 20 : 13,
    label = big ? 30 : 24,
    half = Math.ceil(Math.max(1, max) / 2);
  const count = (kind) => counts[kind] || 0,
    step = vertical ? 70 : 84;
  const perRow = (w) => Math.max(1, Math.floor((w - 12) / step)),
    needs = (kind, w) => label + Math.ceil(Math.max(1, count(kind)) / perRow(w)) * 88 + 8;
  let height, mid, rooms, office, cols, rows, exitAt;
  if (!vertical) {
    const yard = Math.round(big ? Math.max(190, W * 0.19) : Math.min(210, Math.max(108, W * 0.17))),
      out = big ? 68 : 52;
    const wait = Math.round(big ? Math.max(190, W * 0.22) : Math.min(230, Math.max(108, W * 0.19)));
    const oW = W - yard - out - wait,
      inner = oW - 14;
    // The number of rows that gives the biggest robots; enlarged, never under a finger's size (the house then grows).
    const room = big ? Math.max(200, tall / 2 - hall - label - 6) : 88;
    let best = 0;
    cols = half;
    rows = 1;
    for (let r = 1; r <= 6; r++) {
      const c = Math.ceil(half / r),
        size = big
          ? Math.min((room / r - 16) * 0.8, (inner / c) * 0.66, 104)
          : Math.min((room / r) * 0.94, (inner / c) * 0.66);
      if (size > best + 0.5) {
        best = size;
        cols = c;
        rows = r;
      }
    }
    if (big && best < 56) {
      cols = Math.max(1, Math.min(half, Math.floor(inner / 92)));
      rows = Math.ceil(half / cols);
    }
    const side = big
      ? Math.max(
          label + rows * 92 + 6,
          needs('ready', yard),
          needs('scheduled', yard),
          needs('mine', wait),
          needs('blocked', wait),
        )
      : 0;
    height = big ? Math.max(tall, side * 2 + hall * 2) : 236;
    mid = Math.round(height / 2) + (big ? 0 : 7);
    exitAt = W - out;
    office = { x: yard, y: 0, w: oW, h: height };
    rooms = {
      ready: { x: 0, y: 0, w: yard - 4, h: mid - hall },
      scheduled: { x: 0, y: mid + hall, w: yard - 4, h: height - mid - hall },
      office,
      mine: { x: yard + oW, y: 0, w: wait, h: mid - hall },
      blocked: { x: yard + oW, y: mid + hall, w: wait, h: height - mid - hall },
      exit: { x: exitAt, y: 0, w: out, h: height },
    };
  } else {
    const yard = big ? Math.max(needs('ready', W / 2 - 24), needs('scheduled', W / 2 - 24)) : 88,
      wait = big ? Math.max(needs('mine', W / 2 - 24), needs('blocked', W / 2 - 24)) : 86,
      out = big ? 44 : 28;
    const inner = W / 2 - hall - 10;
    if (big) {
      cols = Math.max(1, Math.min(half, Math.floor(inner / 70)));
      rows = Math.ceil(half / cols);
    } else {
      cols = half <= 6 ? 2 : half <= 18 ? 3 : 4;
      cols = Math.min(half, cols);
      rows = Math.ceil(half / cols);
    }
    const oH = big
      ? label + rows * 88 + 8
      : label + Math.max(110, Math.min(half <= 8 ? 142 : half <= 18 ? 186 : 228, rows * 64)) + 4;
    height = yard + oH + wait + out;
    mid = Math.round(W / 2);
    exitAt = height - out;
    office = { x: 0, y: yard, w: W, h: oH };
    rooms = {
      ready: { x: 0, y: 0, w: mid - hall, h: yard - 4 },
      scheduled: { x: mid + hall, y: 0, w: W - mid - hall, h: yard - 4 },
      office,
      mine: { x: 0, y: yard + oH, w: mid - hall, h: wait },
      blocked: { x: mid + hall, y: yard + oH, w: W - mid - hall, h: wait },
      exit: { x: 0, y: exitAt, w: W, h: out },
    };
  }
  // Desks: two blocks on either side of the corridor, filled from the entrance.
  const blocks = vertical
    ? [
        { x: 7, y: office.y + label, w: mid - hall - 9, h: office.h - label - 4 },
        { x: mid + hall + 2, y: office.y + label, w: W - mid - hall - 9, h: office.h - label - 4 },
      ]
    : [
        { x: office.x + 7, y: label, w: office.w - 14, h: mid - hall - label },
        { x: office.x + 7, y: mid + hall + 2, w: office.w - 14, h: height - mid - hall - 8 },
      ];
  const dx = blocks[0].w / cols,
    dy = Math.min(blocks[0].h, blocks[1].h) / rows,
    name = big ? 16 : 0;
  const size = Math.floor(Math.min((dy - name) * (big ? 0.8 : 0.94), dx * 0.66, big ? 104 : 58)),
    desks = [];
  for (let i = 0; i < max; i++) {
    const b = blocks[i % 2],
      n = i >> 1,
      c = vertical ? n % cols : Math.floor(n / rows),
      r = vertical ? Math.floor(n / cols) : n % rows;
    const x = b.x + dx * (c + 0.5),
      y = b.y + dy * (r + 0.5) - name / 2;
    desks.push({ x, y, gate: vertical ? b.y + dy * r + 2 : b.x + dx * c + 1 });
  }
  // The other rooms: the biggest robots that all fit; past the smallest size, the last place shows « +N ».
  const places = {};
  for (const kind of ['ready', 'scheduled', 'mine', 'blocked']) {
    const r = rooms[kind],
      n = count(kind),
      w = r.w - 12,
      hh = r.h - label - 4;
    let s = big ? 56 : 44,
      per,
      lines;
    if (big) {
      per = perRow(r.w);
      lines = Math.max(1, Math.ceil(n / per));
    } else
      for (; ; s -= 4) {
        per = Math.max(1, Math.floor(w / (s + 6)));
        lines = Math.max(1, Math.floor(hh / (s + 2)));
        if (per * lines >= n || s <= 28) break;
      }
    const pitchX = Math.min(big ? 96 : s + 14, w / per),
      pitchY = big ? 88 : Math.min(s + 8, hh / lines),
      cap = per * lines;
    const near = kind === 'ready' && !vertical,
      x0 = near ? r.x + r.w - 6 : r.x + 6,
      dir = near ? -1 : 1;
    // Ready cards queue at the door; people waiting sit along the corridor side.
    places[kind] = {
      size: s,
      cap,
      shown: n <= cap ? n : cap - 1,
      at: (i) => {
        const x = x0 + dir * pitchX * ((i % per) + 0.5),
          y = r.y + label + pitchY * (Math.floor(i / per) + 0.5) - name / 2;
        return {
          x,
          y,
          gate:
            kind === 'ready' || kind === 'scheduled'
              ? vertical
                ? y
                : x
              : vertical
                ? r.y + r.h - 16
                : r.x + r.w - 20,
        };
      },
    };
  }
  const spot = (kind, i) => (kind === 'work' ? desks[i] : places[kind].at(i));
  const length = vertical ? height : W,
    along = (u) => (vertical ? { x: mid, y: u } : { x: u, y: mid });
  // Way from a spot to the corridor, always through a door or an aisle.
  const toHall = (p) => [
    { x: p.x, y: p.y },
    vertical ? { x: p.x, y: p.gate } : { x: p.gate, y: p.y },
    along(p.gate),
  ];
  const outside = { before: [along(-40)], after: [along(length + 40)] };
  return {
    width: W,
    height,
    vertical,
    mid,
    hall,
    label,
    rooms,
    desks,
    size,
    cell: { w: dx, h: dy },
    places,
    spot,
    toHall,
    outside,
    entrance: vertical ? office.y : office.x,
    exit: exitAt,
  };
}
// DOM data keys are strings. Prefix numbers and escape a leading # so 1, '1' and '#1' stay distinct.
const houseKey = ({ id }) => (typeof id === 'number' || id[0] === '#' ? `#${id}` : id);
// What changed between two readings: who moved, who arrived, who left (delivered or not).
function houseMoves(prev, next) {
  const index = (house) => {
    const m = new Map();
    HOUSE_KINDS.forEach(
      (kind) => void house[kind].forEach((item) => void m.set(houseKey(item), { kind, item })),
    );
    return m;
  };
  const before = index(prev),
    after = index(next),
    done = new Set((next.done || []).map(houseKey)),
    moves = [];
  after.forEach(({ kind, item }, key) => {
    const old = before.get(key);
    if (!old || old.kind !== kind) moves.push({ key, item, from: old ? old.kind : null, to: kind });
  });
  before.forEach(({ kind, item }, key) => {
    if (!after.has(key))
      moves.push({
        key,
        item,
        from: kind,
        to: done.has(key)
          ? 'delivered'
          : kind === 'ready' || kind === 'scheduled'
            ? 'away'
            : 'exit',
      });
  });
  return moves;
}

export { HOUSE_KINDS, houseKey, houseLayout, houseMoves };
