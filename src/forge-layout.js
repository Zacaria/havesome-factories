// Where everything stands in the Forge and the kitchens: the queue's zones, at the queue's height. Pure, in layout pixels.
import { houseKey, houseLayout } from './queue-layout.js';

const FORGE_COLOURS = [
  '#e8565c',
  '#3fb4ec',
  '#8fd92a',
  '#ec7fc0',
  '#f0902c',
  '#b48cff',
  '#3fe0c0',
  '#c2905a',
  '#f2f2f8',
  '#7c8cff',
];
const forgeHash = (s) => {
  let n = 2166136261;
  for (const c of String(s)) n = Math.imul(n ^ c.codePointAt(0), 16777619) >>> 0;
  return n;
};
const forgeProject = (item) => item.project_slug || '';
// A project keeps its colour; one that shows up takes a colour nobody holds, while there are free ones.
const forgeColours = new Map();
function forgeColour(projects) {
  Array.from(new Set(projects))
    .sort()
    .forEach((project) => {
      if (forgeColours.has(project)) return;
      const held = new Set(forgeColours.values()),
        near = new Set(projects.map((p) => forgeColours.get(p)));
      const taken = held.size < FORGE_COLOURS.length ? held : near,
        start = forgeHash(project) % FORGE_COLOURS.length;
      const order = FORGE_COLOURS.map((_, i) => FORGE_COLOURS[(start + i) % FORGE_COLOURS.length]);
      forgeColours.set(project, order.find((c) => !taken.has(c)) || order[0]);
    });
  return forgeColours;
}

// `BACK`: the top of the walls along the city, `HALL`: the width of the passage to the exit, `WALL`: how tall a wall is drawn behind a title,
// `AISLE`: how far in front of the ready tables one walks.
const SIDES = ['ready', 'scheduled', 'mine', 'blocked'],
  LABEL = 22,
  NAMED = 76,
  BACK = 21,
  HALL = 24,
  WALL = 20,
  LOW = 12,
  AISLE = 4;
// A card keeps its station between readings; a freed one goes to a card still without.
const forgeSeats = new Map();
function seatCards(work, places) {
  const here = new Set(work.map(houseKey));
  forgeSeats.forEach((seat, key) => {
    if (!here.has(key) || seat >= places) forgeSeats.delete(key);
  });
  const used = new Set(forgeSeats.values()),
    rest = [];
  work.forEach((item) => {
    const key = houseKey(item);
    if (forgeSeats.has(key)) return;
    let seat = 0;
    while (used.has(seat)) seat++;
    if (seat >= places) {
      rest.push(item);
      return;
    }
    used.add(seat);
    forgeSeats.set(key, seat);
  });
  return rest;
}

// Walls and the doors in them. A wall belongs to the zone it closes (`kind`) and stops at each door; `flat` ones run
// across the drawing, the others up and down. `aisle`: how far in front of the tables one walks past ready cards. `pa` and `pb` are where one stands on either side of a door.
function forgeWalls(rooms, W, H, vertical, big, aisle) {
  const { ready, scheduled, work, mine, hall, blocked, exit } = rooms,
    feet = (r) => r.y + (big ? LABEL + 66 : r.h - (vertical ? 9 : 30)),
    entry = feet(ready) + aisle,
    doors = [],
    walls = [];
  const side = (a, b, kind, x, y) =>
    doors.push({
      a,
      b,
      kind,
      x,
      from: y - 17,
      to: y + 5,
      pa: { x: a === 'outside' ? -40 : x - 10, y },
      pb: { x: x + 10, y },
    });
  const face = (a, b, kind, x, y, tall, wide = 12) =>
    doors.push({
      a,
      b,
      kind,
      flat: true,
      y,
      tall,
      from: x - wide,
      to: x + wide,
      pa: { x, y: y - 2 },
      pb: { x, y: y + tall + 4 },
    });
  const cut = (flat, kind, line, from, to, tall) => {
    doors
      .filter(
        (d) =>
          d.kind && !d.flat === !flat && (flat ? d.y : d.x) === line && d.from > from && d.to < to,
      )
      .sort((a, b) => a.from - b.from)
      .forEach((d) => {
        walls.push({ kind, flat, [flat ? 'y' : 'x']: line, from, to: d.from, tall });
        from = d.to;
      });
    walls.push({ kind, flat, [flat ? 'y' : 'x']: line, from, to, tall });
  };
  const across = (kind, y, from, to, tall = WALL) => cut(true, kind, y, from, to, tall),
    down = (kind, x, from, to) => cut(false, kind, x, from, to),
    end = W - 3;
  side('outside', 'ready', 'ready', 3, entry);
  if (vertical) {
    side('ready', 'scheduled', 'scheduled', scheduled.x, entry);
    face('ready', 'work', 'ready', ready.w - 17, work.y, WALL);
    face('work', 'hall', null, hall.x + hall.w / 2, mine.y, WALL);
    side('mine', 'hall', 'mine', hall.x, feet(mine));
    side('hall', 'blocked', 'blocked', blocked.x, feet(blocked));
    face('hall', 'exit', null, hall.x + hall.w / 2, exit.y, LOW);
    across('ready', BACK, 0, ready.w, LOW);
    across('scheduled', BACK, scheduled.x, W, LOW);
    across('ready', work.y, 0, ready.w);
    across('scheduled', work.y, scheduled.x, W);
    for (const [kind, r] of [
      ['mine', mine],
      ['blocked', blocked],
    ]) {
      across(kind, r.y, r.x, r.x + r.w);
      across(kind, exit.y, r.x, r.x + r.w, LOW);
    }
    down('ready', 3, BACK, work.y);
    down('scheduled', scheduled.x, BACK, work.y);
    down('scheduled', end, BACK, work.y);
    down('mine', 3, mine.y, exit.y);
    down('mine', hall.x, mine.y, exit.y);
    down('blocked', blocked.x, blocked.y, exit.y);
    down('blocked', end, blocked.y, exit.y);
  } else {
    const way = hall.y + hall.h - 5;
    side('ready', 'work', 'ready', work.x, entry);
    face('ready', 'scheduled', 'scheduled', ready.w - 19, scheduled.y, WALL);
    side('work', 'mine', 'mine', mine.x, feet(mine));
    side('work', 'hall', null, hall.x, way);
    side('work', 'blocked', 'blocked', blocked.x, feet(blocked));
    side('hall', 'exit', null, exit.x, way);
    across('ready', BACK, 0, ready.w, LOW);
    across('scheduled', scheduled.y, 0, scheduled.w);
    across('mine', BACK, mine.x, exit.x, LOW);
    across('mine', hall.y, mine.x, exit.x, LOW);
    across('blocked', blocked.y, blocked.x, exit.x);
    for (const x of [3, work.x]) {
      down('ready', x, BACK, scheduled.y);
      down('scheduled', x, scheduled.y, H);
    }
    for (const x of [mine.x, exit.x]) {
      down('mine', x, BACK, hall.y + LOW);
      down('blocked', x, blocked.y, H);
    }
  }
  return { walls, doors };
}
// The way from a zone to another, door by door. `room`: the zone one is in from that step on.
function forgeWay(doors, from, to) {
  const reached = new Map([[from, null]]),
    queue = [from],
    way = [];
  while (queue.length && !reached.has(to)) {
    const at = queue.shift();
    doors.forEach((d) => {
      const next = d.a === at ? d.b : d.b === at ? d.a : null;
      if (next && !reached.has(next)) {
        reached.set(next, { at, d });
        queue.push(next);
      }
    });
  }
  for (let room = to; reached.get(room); room = reached.get(room).at) {
    const { d } = reached.get(room),
      [before, after] = d.b === room ? [d.pa, d.pb] : [d.pb, d.pa];
    way.unshift(before, { ...after, room });
  }
  return way;
}

// The whole walk, up to `to`. In a zone with tables (`lanes`), one goes along the front of a row and between two columns,
// never through a table. `seated`: that end is a place at a table.
function forgeWalk({ doors, lanes }, from, room, to, kind) {
  const way = forgeWay(doors, room, kind),
    path = [],
    lane = (room, { x }) =>
      lanes[room].xs.reduce((best, v) => (Math.abs(v - x) < Math.abs(best - x) ? v : best));
  const goal = to.seated ? { x: to.x, y: to.y + lanes[kind].front } : { x: to.x, y: to.y };
  // From a point of the aisles to another one of the same zone: by the front of the first row.
  const cross = (room, a, b) => {
    const { y } = lanes[room],
      x = lane(room, a),
      next = lane(room, b);
    path.push({ x, y: a.y }, { x, y }, { x: next, y }, { x: next, y: b.y });
  };
  // Turned back in a doorway: out of it first.
  const within = (v, a, b) => v >= Math.min(a, b) && v <= Math.max(a, b),
    door =
      lanes[room] &&
      doors.find(
        (d) =>
          (d.a === room || d.b === room) &&
          within(from.x, d.pa.x, d.pb.x) &&
          within(from.y, d.pa.y, d.pb.y),
      );
  if (door) {
    from = door.a === room ? door.pa : door.pb;
    path.push(from);
  }
  const first = way[0] || goal;
  if (from.seated && lanes[room]) {
    const y = from.y + lanes[room].front,
      x = lane(room, first);
    path.push({ x: from.x, y }, { x, y }, { x, y: first.y });
  } else if (lanes[room]) cross(room, from, first);
  way.forEach((p, i) => {
    path.push(p);
    if (p.room && lanes[p.room]) cross(p.room, p, way[i + 1] || goal);
  });
  return [...path, goal, { x: to.x, y: to.y }];
}

// `tables`: each place at work has a table, as in the kitchens. `z`: how many CSS pixels a layout pixel takes. Enlarged, the roof grows until everybody has a place.
function forgeLayout(house, desks, { width, big = false, tall = 0, tables = false }) {
  const z = big && width >= 1120 ? 2 : 1,
    W = Math.max(300, Math.floor(width / z)),
    counts = Object.fromEntries(SIDES.map((kind) => [kind, house[kind].length]));
  const total = Math.max(1, desks.drawn || 0, desks.open || 0, house.work.length),
    base = houseLayout({ width: W, max: total, counts });
  const vertical = big ? W < 520 : base.vertical,
    half = Math.floor(W / 2),
    out = vertical ? 28 : 52;
  const yard = vertical ? half : Math.round(Math.min(210, Math.max(132, W * 0.17))),
    wait = vertical ? W - half : Math.round(Math.min(230, Math.max(162, W * 0.19)));
  // Enlarged, a kitchen's rows are farther apart: at work (`minRow`) and aside (`line`), no plate hides what stands over a head.
  const line = tables ? 100 : 78,
    officeW = vertical ? W : W - yard - wait - out,
    minRow = big ? (tables ? 132 : 78) : vertical ? 46 : 60,
    minPitch = big ? 62 : 54;
  // In a kitchen, whoever waits on the owner or is blocked has no table: they stand closer.
  const per = (w, kind) =>
      Math.max(
        1,
        Math.floor(
          (w - 6) / (big ? 50 : tables && (kind === 'mine' || kind === 'blocked') ? 28 : 44),
        ),
      ),
    needs = (kind, w) =>
      LABEL + 98 + (Math.ceil(Math.max(1, counts[kind]) / per(w, kind)) - 1) * line;
  const workNeeds = (w) => LABEL + Math.ceil(total / Math.floor((w - 8) / minPitch)) * minRow + 6;
  let H, rooms;
  if (vertical) {
    const top = big ? Math.max(needs('ready', half), needs('scheduled', half)) : 88,
      side = half - HALL / 2,
      low = big ? Math.max(needs('mine', side), needs('blocked', side)) : 86;
    H = Math.round(big ? Math.max(tall / z, top + low + out + workNeeds(W)) : base.height);
    const y = H - out - low;
    rooms = {
      ready: { x: 0, y: 0, w: half, h: top },
      scheduled: { x: half, y: 0, w: W - half, h: top },
      work: { x: 0, y: top, w: W, h: y - top },
      mine: { x: 0, y, w: side, h: low },
      hall: { x: side, y, w: HALL, h: low },
      blocked: { x: side + HALL, y, w: W - side - HALL, h: low },
      exit: { x: 0, y: H - out, w: W, h: out },
    };
  } else {
    const top = big ? Math.max(needs('ready', yard), needs('mine', wait) + HALL / 2) : 0,
      low = big ? Math.max(needs('scheduled', yard), needs('blocked', wait) + HALL / 2) : 0;
    H = Math.round(big ? Math.max(tall / z, top + low, workNeeds(officeW)) : base.height);
    const mid = Math.round(big ? Math.max(top, Math.min(H - low, H / 2)) : H / 2),
      x = yard + officeW;
    rooms = {
      ready: { x: 0, y: 0, w: yard, h: mid },
      scheduled: { x: 0, y: mid, w: yard, h: H - mid },
      work: { x: yard, y: 0, w: officeW, h: H },
      mine: { x, y: 0, w: wait, h: mid - HALL / 2 },
      hall: { x, y: mid - HALL / 2, w: wait, h: HALL },
      blocked: { x, y: mid + HALL / 2, w: wait, h: H - mid - HALL / 2 },
      exit: { x: W - out, y: 0, w: out, h: H },
    };
  }

  // Stations: the number of rows that leaves each hero the most room. Neighbouring rows look opposite ways.
  const work = rooms.work,
    inner = work.w - 8,
    most = Math.max(1, Math.floor(inner / minPitch)),
    lines = Math.max(1, Math.floor((work.h - LABEL) / minRow));
  let rows = lines,
    best = 0;
  for (let r = 1; r <= lines; r++) {
    const cols = Math.ceil(total / r),
      room = Math.min(inner / cols / 62, (work.h - LABEL) / r / (vertical ? 52 : 84));
    if (cols <= most && room > best + 0.01) {
      best = room;
      rows = r;
    }
  }
  const cols = Math.min(most, Math.ceil(total / rows)),
    places = Math.min(total, cols * rows),
    pitch = inner / cols,
    head = tables && vertical && !big ? LABEL + 7 : LABEL,
    rowH = (work.h - head) / rows,
    shift = rows > 1 ? Math.min(6, pitch * 0.1) : 0;
  const roomy = rowH >= 74,
    scale = big || (roomy && !vertical && pitch >= 58) ? 1 : 0.8;
  // `name`: how wide the project's plate may be under the feet, in CSS pixels; 0 shows the logo alone.
  // Without room under the feet, that logo sits at the back foot.
  const spot = (x, y, dir, scale, under, pitch, rowH) => ({
    x: Math.round(x),
    y: Math.round(y),
    dir,
    scale,
    under,
    name: under && pitch * z >= NAMED ? Math.floor(Math.min(pitch * z - 6, 130)) : 0,
    w: Math.floor(Math.min(big ? 60 : 46, pitch - 2)),
    h: Math.floor(Math.min(big ? 56 : 50, rowH - 5)),
  });
  const seats = Array.from({ length: places }, (_, i) => {
    const row = i % rows,
      col = Math.floor(i / rows);
    return spot(
      work.x + 4 + pitch * (col + 0.5) + (row % 2 ? shift : -shift),
      work.y + head + rowH * row + Math.min(rowH - (roomy ? 30 : 8), rowH / 2 + 34),
      row % 2 ? -1 : 1,
      scale,
      roomy,
      pitch,
      rowH,
    );
  });
  const lanes = {};
  if (tables) {
    const front = roomy ? 10 : 6;
    lanes.work = {
      xs: Array.from({ length: cols + 1 }, (_, i) => work.x + 4 + pitch * i),
      y: seats[0].y + front,
      front,
    };
  }
  // With one open station per worker, a departing card can leave a neighbour in a closed station.
  const available = desks.max === null ? Math.min(places, house.work.length) : places;
  const rest = seatCards(house.work, available),
    placed = new Map(),
    chips = [];
  house.work.forEach((item) => {
    const key = houseKey(item),
      seat = forgeSeats.get(key);
    if (seat != null) placed.set(key, { key, item, kind: 'work', seat, ...seats[seat] });
  });
  if (rest.length)
    chips.push({ kind: 'work', items: rest, x: work.x + work.w - 24, y: work.y + 12 });

  // The other zones: one row, or as many as needed when enlarged. Ready cards queue at the edge of the work zone.
  for (const kind of SIDES) {
    const r = rooms[kind],
      list = house[kind],
      n = per(r.w, kind),
      shown = !big && list.length > n ? n - 1 : list.length,
      roomy = big || !vertical;
    const step = Math.min(
      92,
      (r.w - 8) / Math.min(n, Math.max(1, shown < list.length ? n : list.length)),
    );
    const at = (i) => {
      const x = 4 + step * ((i % n) + 0.5),
        y = big ? LABEL + 66 + line * Math.floor(i / n) : r.h - (roomy ? 30 : 9);
      return spot(
        kind === 'ready' && !vertical ? r.x + r.w - x : r.x + x,
        r.y + y,
        1,
        big ? 1 : 0.8,
        roomy,
        step,
        big ? 78 : 60,
      );
    };
    if (tables && kind === 'ready' && roomy)
      lanes.ready = {
        xs: Array.from({ length: Math.min(n, Math.max(1, shown)) }, (_, i) => at(i).x - 20),
        y: at(0).y + AISLE,
        front: AISLE,
      };
    list
      .slice(0, shown)
      .forEach(
        (item, i) => void placed.set(houseKey(item), { key: houseKey(item), item, kind, ...at(i) }),
      );
    if (shown < list.length)
      chips.push({ kind, items: list.slice(shown), x: at(shown).x, y: at(shown).y - 18 });
  }
  // Outside: into the lift on the right, out by the kitchen's back door, or down past the edge.
  const { hall, exit } = rooms,
    end = vertical
      ? { x: hall.x + hall.w / 2, y: H + 60 }
      : { x: exit.x + exit.w / 2, y: tables ? H - 14 : 92 };
  return {
    width: W,
    height: H,
    z,
    vertical,
    big,
    rooms,
    ...forgeWalls(rooms, W, H, vertical, big, lanes.ready ? AISLE : 0),
    out: end,
    seats,
    lanes,
    placed,
    chips,
  };
}

export { forgeHash, forgeProject, forgeColour, forgeLayout, forgeWay, forgeWalk };
