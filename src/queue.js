// The Queue scene: the house, its robots and their moves.
import { h, px, useRef, moreProps, workLabel } from './kit.js';
import { logoPattern, projectInitials } from './logo.js';
import { HOUSE_KINDS, houseKey, houseLayout } from './queue-layout.js';
import { HouseLeaver, useMoves, useSize } from './moves.js';

// A card keeps its desk between readings; a freed desk is reused, lowest first.
const houseDesks = new Map();
function seatDesks(work) {
  const here = new Set(work.map(houseKey));
  houseDesks.forEach((_, key) => {
    if (!here.has(key)) houseDesks.delete(key);
  });
  const used = new Set(houseDesks.values());
  work.forEach((item) => {
    const key = houseKey(item),
      at = houseDesks.get(key);
    if (at != null && at < Math.max(work.length, seatDesks.max || 0)) return;
    used.delete(at);
    let n = 0;
    while (used.has(n)) n++;
    used.add(n);
    houseDesks.set(key, n);
  });
}
// The robot, drawn on a 24 × 24 grid: four builds per project hash (or card id), tinted and dithered like the
// project's logo pattern, its logo or initials on the chest. All the drawing is here.
const BOT_SHADE = (() => {
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  let d = '';
  for (let y = 0; y < 18; y++)
    for (let x = 0; x < 28; x++)
      if (bayer[(y % 4) * 4 + (x % 4)] < (x / 28) * 9 + (y / 18) * 8 - 3)
        d += `M${x / 2} ${y / 2}h.5v.5h-.5z`;
  return d;
})();
function botArt({ id, project_slug, project: name, logo, colour }, letters) {
  const seed = project_slug || id;
  const color = colour || logoPattern(seed).color,
    dark = `color-mix(in srgb,${color} 38%,black)`,
    light = `color-mix(in srgb,${color} 55%,white)`;
  let hash = 7;
  for (const c of Array.from(seed)) hash = Math.imul(hash ^ c.codePointAt(0), 16777619) >>> 0;
  const build = (hash >>> 9) % 4,
    eyes = 'white',
    glass = `color-mix(in srgb,${color} 12%,black)`;
  const head = [
    [px(8, 3, 8, 1, light), px(7, 4, 10, 5, color), px(8, 5, 8, 3, glass)],
    [px(6, 3, 12, 1, light), px(6, 4, 12, 5, color), px(7, 5, 10, 3, glass)],
    [px(8, 1, 8, 1, light), px(8, 2, 8, 7, color), px(9, 4, 6, 3, glass)],
    [px(5, 4, 14, 1, light), px(5, 5, 14, 4, color), px(6, 5, 12, 3, glass)],
  ][build];
  const crest = [
    [px(11.5, 0, 1, 3, dark), px(11, 0, 2, 1, light)],
    [px(6, 0, 1, 2, light), px(7, 1, 1, 2, color), px(17, 0, 1, 2, light), px(16, 1, 1, 2, color)],
    [px(6, 2, 2, 3, dark), px(16, 2, 2, 3, dark), px(11, 0, 2, 1, light)],
    [px(10, 1, 4, 1, light), px(9, 2, 6, 2, color), px(11, 0, 2, 1, light)],
  ][build];
  const top = [5, 5, 4.5, 5.5][build],
    look = build === 3 ? [8, 14] : [9, 13];
  const text = projectInitials(name);
  return h(
    'svg',
    { viewBox: '0 0 24 24', shapeRendering: 'crispEdges', 'aria-hidden': true },
    px(5, 22.5, 14, 1.5, 'black', { fillOpacity: 0.28 }),
    h(
      'g',
      { className: 'b-wheels' },
      px(5, 20, 4, 3, dark),
      px(15, 20, 4, 3, dark),
      px(6, 21, 1, 1, light, { className: 'b-hub' }),
      px(16, 21, 1, 1, light, { className: 'b-hub' }),
    ),
    h(
      'g',
      { className: 'b-body' },
      px(5, 10, 14, 10, color),
      px(4, 11, 1, 8, dark),
      px(19, 11, 1, 8, dark),
      px(5, 10, 14, 1, light),
      h('path', { d: BOT_SHADE, transform: 'translate(5 11)', fill: dark, fillOpacity: 0.75 }),
      h(
        'g',
        { className: 'b-arm b-left' },
        px(1, 10, 3, 3, color),
        px(1, 10, 3, 1, light),
        px(1.5, 13, 2, 4, dark),
        px(1, 17, 3, 2, color),
      ),
      h(
        'g',
        { className: 'b-arm b-right' },
        px(20, 10, 3, 3, color),
        px(20, 10, 3, 1, light),
        px(20.5, 13, 2, 4, dark),
        px(20, 17, 3, 2, color),
      ),
      px(5.5, 10.5, 13, 9, dark),
      px(6, 11, 12, 8, 'var(--bg)'),
      logo
        ? h('image', {
            href: logo,
            x: 6.5,
            y: 11.25,
            width: 11,
            height: 7.5,
            preserveAspectRatio: 'xMidYMid meet',
            style: { imageRendering: 'auto' },
          })
        : letters && name
          ? h(
              'text',
              {
                x: 12,
                y: 15.3,
                textAnchor: 'middle',
                dominantBaseline: 'central',
                className: 'bot-letters',
                fontSize: 7,
              },
              text,
            )
          : h('path', { d: BOT_SHADE, transform: 'translate(6 11) scale(.857 .888)', fill: color }),
    ),
    h(
      'g',
      { className: 'b-head' },
      ...crest,
      ...head,
      h(
        'g',
        { className: 'b-eyes' },
        px(look[0], top + 1, 2, 1.5, eyes),
        px(look[1], top + 1, 2, 1.5, eyes),
      ),
    ),
  );
}
// What the worker does now, on its screen (24 × 16 grid).
export function screenArt(activity) {
  const ink = 'var(--amber)',
    soft = 'var(--muted)',
    bars = (widths) =>
      widths.map((w, i) =>
        px(3, 2 + i * 3, w, 1.5, i % 2 ? soft : ink, {
          key: i,
          className: 's-line',
          style: { animationDelay: i * 0.35 + 's' },
        }),
      );
  if (activity === 'write') return bars([14, 18, 10, 16]);
  if (activity === 'run')
    return h('g', { className: 's-scroll' }, ...bars([8, 14, 6, 17, 11, 15, 7, 13, 9, 16]));
  if (activity === 'read')
    return h(
      'g',
      null,
      px(5, 1, 14, 14, 'white'),
      ...[3, 5.5, 8, 10.5].map((y, i) => px(7, y, i === 3 ? 6 : 10, 1, 'black', { key: y })),
      px(5, 3, 14, 2, ink, { className: 's-read', fillOpacity: 0.45 }),
    );
  if (activity === 'browse')
    return h(
      'g',
      null,
      px(2, 1, 20, 2.5, soft),
      px(3, 1.75, 1, 1, ink),
      h('circle', { cx: 12, cy: 9.5, r: 4.5, fill: 'none', stroke: ink, strokeWidth: 1.2 }),
      h('ellipse', {
        cx: 12,
        cy: 9.5,
        rx: 2,
        ry: 4.5,
        fill: 'none',
        stroke: ink,
        strokeWidth: 0.9,
        className: 's-globe',
      }),
      px(7.5, 9, 9, 1, ink),
    );
  if (activity === 'delegate')
    return h(
      'g',
      null,
      px(10, 6, 4, 4, ink),
      ...[
        [3, 2],
        [17, 2],
        [3, 11],
        [17, 11],
      ].map(([x, y], i) =>
        px(x, y, 4, 3, soft, {
          key: i,
          className: 's-blink',
          style: { animationDelay: i * 0.3 + 's' },
        }),
      ),
    );
  if (activity === 'think')
    return h(
      'g',
      null,
      ...[6, 11, 16].map((x, i) =>
        px(x, 7, 2.5, 2.5, ink, {
          key: x,
          className: 's-blink',
          style: { animationDelay: i * 0.3 + 's' },
        }),
      ),
    );
  return null;
}
// The building, as one drawing under the robots: ground, rooms, walls with their doors, desks and furniture.
function HousePlan({ layout, work, seats, max, closing, wait }) {
  const {
      width: W,
      height: H,
      vertical,
      mid,
      hall,
      rooms,
      desks,
      size,
      cell,
      places,
      entrance,
      exit,
    } = layout,
    id = 'house' + W + (size | 0),
    out = [];
  const o = rooms.office,
    m = rooms.mine,
    b = rooms.blocked,
    k = { fill: 'none', className: 'plan-wall' };
  const box = (x, y, w, ht, cls) =>
      out.push(h('rect', { key: out.length, x, y, width: w, height: ht, className: cls })),
    wall = (d) => out.push(h('path', Object.assign({ key: out.length, d }, k)));
  const fill = (r, pattern) =>
    out.push(
      h('rect', {
        key: out.length,
        x: r.x,
        y: r.y,
        width: r.w,
        height: r.h,
        fill: `url(#${id + pattern})`,
      }),
    );
  box(0, 0, W, H, 'plan-ground');
  fill({ x: 0, y: 0, w: W, h: H }, 'g');
  if (vertical) {
    box(2, entrance, W - 4, exit - entrance, 'plan-floor');
    fill({ x: 2, y: entrance, w: W - 4, h: exit - entrance }, 'f');
    box(mid - hall, 0, hall * 2, H, 'plan-hall');
    fill({ x: mid - hall, y: 0, w: hall * 2, h: H }, 'h');
    if (wait) box(m.x + 2, m.y, m.w - 2, m.h, 'plan-yours');
    const a = entrance,
      c = m.y,
      e = exit,
      L = 2,
      R = W - 2,
      d = e - 30;
    wall(`M${mid - hall} ${a}H${L}V${e}H${mid - hall}M${mid + hall} ${a}H${R}V${e}H${mid + hall}`);
    wall(`M${L} ${c}H${mid - hall}V${d}M${R} ${c}H${mid + hall}V${d}`);
  } else {
    box(entrance, 2, exit - entrance, H - 4, 'plan-floor');
    fill({ x: entrance, y: 2, w: exit - entrance, h: H - 4 }, 'f');
    box(0, mid - hall, W, hall * 2, 'plan-hall');
    fill({ x: 0, y: mid - hall, w: W, h: hall * 2 }, 'h');
    if (wait) box(m.x, 2, m.w, m.h - 2, 'plan-yours');
    const a = entrance,
      c = m.x,
      e = exit,
      T = 2,
      B = H - 2,
      d = e - 34;
    wall(`M${a} ${mid - hall}V${T}H${e}V${mid - hall}M${a} ${mid + hall}V${B}H${e}V${mid + hall}`);
    wall(`M${c} ${T}V${mid - hall}H${d}M${c} ${B}V${mid + hall}H${d}`);
  }
  // Doormats at the entrance and at the exit.
  [entrance, exit].forEach((u, i) => {
    const s = i ? 'plan-mat out' : 'plan-mat';
    vertical
      ? box(mid - hall + 3, u - 3, hall * 2 - 6, 6, s)
      : box(u - 3, mid - hall + 3, 6, hall * 2 - 6, s);
  });
  // One desk per real slot. Closed: dark, no chair. Closing behind its card: dashed.
  const by = new Map(work.map((item, i) => [seats[i], item]));
  desks.forEach((p, i) => {
    const item = by.get(i),
      shut = !item && i >= max,
      s = size,
      wide = Math.min(cell.w * 0.94, s * 1.62),
      x = p.x - wide / 2,
      act = item ? (item.stale ? 'idle' : item.activity || 'think') : null,
      sw = Math.max(9, wide - s * 0.74),
      sh = sw * 0.7,
      sx = p.x + wide / 2 - sw - 1,
      sy = p.y - s * 0.4;
    out.push(
      h(
        'g',
        {
          key: 'd' + i,
          className:
            'plan-desk' +
            (item ? ' on act-' + act : '') +
            (shut ? ' off' : item && closing.has(houseKey(item)) ? ' over' : ''),
          shapeRendering: 'crispEdges',
        },
        h('rect', {
          x,
          y: p.y - s * 0.02,
          width: wide,
          height: s * 0.3,
          rx: 1.5,
          className: 'desk-top',
        }),
        h('rect', {
          x,
          y: p.y + s * 0.28,
          width: wide,
          height: Math.max(2, s * 0.1),
          className: 'desk-side',
        }),
        h('rect', { x: sx, y: sy, width: sw, height: sh, rx: 1, className: 'desk-screen' }),
        h('rect', {
          x: sx + sw * 0.4,
          y: sy + sh,
          width: sw * 0.2,
          height: Math.max(1, p.y - sy - sh + s * 0.04),
          className: 'desk-side',
        }),
        item &&
          h(
            'svg',
            {
              x: sx + 1,
              y: sy + 1,
              width: Math.max(1, sw - 2),
              height: Math.max(1, sh - 2),
              viewBox: '0 0 24 16',
              preserveAspectRatio: 'xMidYMid slice',
            },
            screenArt(act),
          ),
        shut &&
          h('path', {
            d: `M${sx + 1.5} ${sy + 1.5}l${sw - 3} ${sh - 3}M${sx + sw - 1.5} ${sy + 1.5}l${3 - sw} ${sh - 3}`,
            className: 'desk-cross',
          }),
        !item &&
          !shut &&
          s > 30 &&
          h('rect', {
            x: p.x - s * 0.36,
            y: p.y + s * 0.08,
            width: s * 0.3,
            height: s * 0.28,
            rx: 2,
            className: 'desk-chair',
          }),
      ),
    );
  });
  // Seats in the waiting rooms, benches outside.
  ['mine', 'blocked', 'scheduled'].forEach((kind) => {
    const place = places[kind];
    for (
      let i = 0;
      i < Math.max(place.shown, kind === 'scheduled' ? 0 : Math.min(place.cap, 3));
      i++
    ) {
      const p = place.at(i),
        s = place.size;
      out.push(
        h(
          'g',
          { key: kind + i, shapeRendering: 'crispEdges' },
          h('rect', {
            x: p.x - s * 0.5,
            y: p.y + s * 0.1,
            width: s,
            height: s * 0.22,
            rx: 1.5,
            className: 'plan-seat',
          }),
          h('rect', {
            x: p.x - s * 0.42,
            y: p.y + s * 0.32,
            width: 3,
            height: s * 0.16,
            className: 'desk-side',
          }),
          h('rect', {
            x: p.x + s * 0.42 - 3,
            y: p.y + s * 0.32,
            width: 3,
            height: s * 0.16,
            className: 'desk-side',
          }),
        ),
      );
    }
  });
  const plant = (x, y) =>
    out.push(
      h(
        'g',
        { key: 'p' + x + y, transform: `translate(${x} ${y})`, shapeRendering: 'crispEdges' },
        px(-5, -7, 10, 8, 'color-mix(in srgb,var(--ok) 70%,black)'),
        px(-3, -9, 6, 2, 'var(--ok)'),
        px(-7, -5, 2, 4, 'var(--ok)'),
        px(5, -5, 2, 4, 'var(--ok)'),
        px(-3, -6, 3, 2, 'var(--ok)'),
        px(1, -3, 3, 2, 'var(--ok)'),
        px(-4, 1, 8, 2, 'color-mix(in srgb,var(--yellow) 70%,black)'),
        px(-3, 3, 6, 4, 'color-mix(in srgb,var(--yellow) 50%,black)'),
      ),
    );
  if (vertical) {
    plant(W - 12, o.y + 12);
  } else {
    plant(o.x + o.w - 11, 14);
    plant(exit + (W - exit) / 2, H - 14);
    plant(exit + (W - exit) / 2 - 8, H - 24);
  }
  const dots = (cells, step, cls) =>
    h('path', {
      className: cls,
      d: cells.map(([x, y]) => `M${x * step} ${y * step}h${step}v${step}h-${step}z`).join(''),
    });
  return h(
    'svg',
    { className: 'house-plan', width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'aria-hidden': true },
    h(
      'defs',
      null,
      h(
        'pattern',
        { id: id + 'g', width: 16, height: 16, patternUnits: 'userSpaceOnUse' },
        dots(
          [
            [0, 0],
            [5, 1],
            [2, 4],
            [7, 5],
            [4, 7],
          ],
          2,
          'dot-ground',
        ),
      ),
      h(
        'pattern',
        { id: id + 'f', width: 24, height: 24, patternUnits: 'userSpaceOnUse' },
        h('path', { d: 'M0 .5H24M.5 0V24', className: 'floor-line' }),
      ),
      h(
        'pattern',
        { id: id + 'h', width: 8, height: 8, patternUnits: 'userSpaceOnUse' },
        dots(
          [
            [0, 0],
            [2, 2],
          ],
          2,
          'dot-hall',
        ),
      ),
    ),
    ...out,
  );
}
function HouseBot({ item, kind, at, size, big, card, t, delay, closes }) {
  const [tag, props] = card(item, kind, closes),
    act = kind === 'work' ? (item.stale ? 'idle' : item.activity || 'think') : '';
  return h(
    tag,
    {
      ...props,
      className: 'house-bot is-' + kind + (act ? ' act-' + act : '') + (item.stale ? ' stale' : ''),
      'data-key': houseKey(item),
      style: { left: at.x, top: at.y, width: size, height: size, '--delay': -delay + 's' },
    },
    h('span', { className: 'bot-art' }, botArt(item, size >= 24)),
    kind === 'mine'
      ? h('i', { className: 'bot-sign mine' }, '!')
      : kind === 'blocked'
        ? h('i', { className: 'bot-sign' }, '…')
        : kind === 'scheduled'
          ? h('i', { className: 'bot-sign z' }, 'z')
          : item.stale
            ? h('i', { className: 'bot-sign mine' }, '?')
            : act === 'think'
              ? h('i', { className: 'bot-sign dots' }, h('b'), h('b'), h('b'))
              : act === 'delegate'
                ? h('i', { className: 'bot-waves' }, h('b'), h('b'))
                : null,
    h('i', { className: 'bot-parcel', 'aria-hidden': true }),
    big && item.project && h('span', { className: 'bot-name' }, item.project),
    big && closes && h('span', { className: 'bot-closes' }, t('closes')),
  );
}
// The running cards whose desk closes behind them: those past the open number, highest desks first.
export function closingCards(work, seatOf, open) {
  if (open == null) return new Set();
  return new Set(
    work
      .map((item) => [houseKey(item), seatOf(item)])
      .sort((a, b) => (b[1] == null ? 1e9 : b[1]) - (a[1] == null ? 1e9 : a[1]))
      .slice(0, Math.max(0, work.length - open))
      .map(([key]) => key),
  );
}
export function houseSeats(house, desks) {
  const max = desks.max == null ? house.work.length : desks.open;
  // Blocked, nobody changes desk; lowered, a card past the open desks takes a lower one if there is one.
  seatDesks.max = desks.blocked ? 1e9 : max;
  seatDesks(house.work);
  const seats = house.work.map((item) => houseDesks.get(houseKey(item))),
    total = Math.max(1, desks.drawn, max, ...seats.map((n) => n + 1)),
    closing = closingCards(house.work, (item) => houseDesks.get(houseKey(item)), max);
  return { max, seats, total, closing };
}
export function Queue({ house, desks, t, card, big, onMore }) {
  const root = useRef(null),
    { width, tall } = useSize(root, big);
  const { max, seats, total, closing } = houseSeats(house, desks);
  const counts = {
    ready: house.ready.length,
    scheduled: house.scheduled.length,
    mine: house.mine.length,
    blocked: house.blocked.length,
  };
  const layout = houseLayout({ width: width || 800, max: total, counts, big, tall }),
    placed = new Map();
  HOUSE_KINDS.forEach(
    (kind) =>
      void house[kind].forEach((item, i) => {
        if (kind !== 'work' && i >= layout.places[kind].shown) return;
        placed.set(houseKey(item), {
          item,
          kind,
          at: layout.spot(kind, kind === 'work' ? seats[i] : i),
          size: kind === 'work' ? layout.size : layout.places[kind].size,
        });
      }),
  );
  const [leaving, drop] = useMoves({ root, house, placed, layout, width });
  const mineOn = house.mine.length > 0,
    room = (kind, r, label, more) =>
      h(
        'span',
        {
          key: 'l' + kind,
          className: 'house-label label-' + kind,
          style: { left: r.x + 7, top: r.y + (big ? 8 : 5), maxWidth: r.w - 9 },
        },
        label,
        more,
      );
  const chips = ['ready', 'mine', 'blocked', 'scheduled'].map((kind) => {
    const p = layout.places[kind],
      extra = counts[kind] - p.shown;
    if (extra <= 0) return null;
    const at = p.at(p.shown);
    return h(
      onMore ? 'button' : 'span',
      {
        key: 'm' + kind,
        ...moreProps(t, extra, onMore),
        className: 'house-more',
        style: { left: at.x, top: at.y, width: p.size, height: p.size },
      },
      '+' + extra,
    );
  });
  const r = layout.rooms,
    exitAt = layout.vertical
      ? { x: layout.mid, y: layout.exit }
      : { x: layout.exit, y: layout.mid };
  return h(
    'div',
    {
      ref: root,
      className: 'house' + (big ? ' big' : '') + (layout.vertical ? ' tight' : ''),
      style: { height: layout.height },
    },
    width > 0 && [
      h(HousePlan, { key: 'plan', layout, work: house.work, seats, max, closing, wait: mineOn }),
      room('ready', r.ready, t('ready', { count: house.ready.length })),
      room(
        'scheduled',
        r.scheduled,
        t('scheduled', { count: house.scheduled.length }),
        house.more > 0 && h('b', { title: t('later', { count: house.more }) }, ' +' + house.more),
      ),
      room('office', r.office, workLabel(t, house.work.length, desks)),
      room('mine', r.mine, t('mine', { count: house.mine.length })),
      room('blocked', r.blocked, t('blocked', { count: house.blocked.length })),
      h(
        'span',
        {
          key: 'lexit',
          className: 'house-label label-exit',
          style: layout.vertical
            ? { left: layout.mid + layout.hall + 8, top: layout.exit + (big ? 14 : 7) }
            : { left: layout.exit + 7, top: layout.mid - layout.hall - 20 },
        },
        t('exit'),
      ),
      ...Array.from(placed, ([key, p], i) =>
        h(HouseBot, {
          key,
          item: p.item,
          kind: p.kind,
          at: p.at,
          size: p.size,
          big,
          card,
          t,
          closes: closing.has(key),
          delay: (Array.from(key).reduce((n, c) => n + c.charCodeAt(0), 0) % 23) / 10,
        }),
      ),
      ...leaving.map((g) =>
        h(HouseLeaver, {
          key: 'gone' + g.key,
          gone: g,
          layout,
          exitAt,
          art: botArt(g.item, g.size >= 24),
          done: () => drop(g.key),
        }),
      ),
      ...chips,
    ],
  );
}
