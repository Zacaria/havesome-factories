// The Workshop scene: the Queue's rooms as a workshop. One robot per model, its project on the chest, and a pile of
// screens that grows with the turns of its card.
import { h, px, useRef, moreProps, workLabel } from './kit.js';
import { logoPattern } from './logo.js';
import { HOUSE_KINDS, houseKey } from './queue-layout.js';
import { houseSeats, screenArt } from './queue.js';
import { HouseLeaver, useMoves, useSize } from './moves.js';
import { heroOf, levelOf } from './forge-art.js';
import { workshopLayout } from './workshop-layout.js';
import { Robot } from './workshop-art.js';

const SHOWN = ['ready', 'mine', 'blocked', 'scheduled'];

function Plan({ layout, work, seats, max, closing, wait, stuck }) {
  const { width: W, height: H, rooms, belt, desks, scale: s, wide, screen } = layout,
    id = 'shop' + W,
    out = [];
  const box = (r, cls) =>
      out.push(
        h('rect', { key: out.length, x: r.x, y: r.y, width: r.w, height: r.h, className: cls }),
      ),
    o = rooms.office,
    wall = (d) => out.push(h('path', { key: out.length, d, className: 'shop-wall' }));
  box({ x: 0, y: 0, w: W, h: H }, 'plan-floor');
  [rooms.ready, rooms.exit].forEach((r) => {
    box(r, 'plan-ground');
    out.push(
      h('rect', { key: out.length, x: r.x, y: r.y, width: r.w, height: r.h, fill: `url(#${id}g)` }),
    );
  });
  out.push(
    h('rect', { key: 'grid', x: o.x, y: o.y, width: o.w, height: o.h, fill: `url(#${id}f)` }),
  );
  box(rooms.scheduled, 'shop-later');
  if (wait) box(rooms.mine, 'shop-yours');
  if (stuck) box(rooms.blocked, 'shop-stuck');
  if (belt) {
    const y = belt.y;
    box({ x: 0, y, w: W, h: belt.h }, 'plan-hall');
    out.push(h('path', { key: 'belt', d: `M-14 ${y + belt.h / 2}H${W}`, className: 'shop-belt' }));
    [o.x, rooms.mine.x, rooms.exit.x].forEach(
      (x) => void wall(`M${x} 0V${y}M${x} ${y + belt.h}V${H}`),
    );
  } else
    wall(
      `M0 ${o.y}H${W}M0 ${rooms.mine.y}H${W}M${rooms.scheduled.x} 0V${o.y}M${rooms.blocked.x} ${rooms.mine.y}V${H}M${rooms.exit.x} ${rooms.mine.y}V${H}`,
    );
  // The parcels already delivered.
  const e = rooms.exit,
    floor = H - 5;
  [
    [-1, 0],
    [0, 0],
    [-1, 1],
  ].forEach(([i, j]) => {
    if (j && !belt) return;
    const x = Math.round(e.x + e.w / 2 + i * 18 + 1),
      y = floor - 13 - j * 14;
    out.push(
      h(
        'g',
        { key: 'box' + i + j, shapeRendering: 'crispEdges' },
        px(x - 1, y - 1, 18, 15, 'black'),
        px(x, y, 16, 13, '#c08a45'),
        px(x, y, 16, 2, '#e5b774'),
        px(x + 6, y, 4, 13, '#93652c'),
      ),
    );
  });
  // One desk per station. The robot stands in front of its left side, the screens pile up on its right side.
  const by = new Map(work.map((item, i) => [seats[i], item]));
  desks.forEach((d, i) => {
    const item = by.get(i),
      shut = !item && i >= max,
      level = item ? levelOf(item) : 0,
      act = item ? (item.stale ? 'idle' : item.activity || 'think') : null;
    const x = d.left,
      y = d.foot,
      w = wide * s,
      sw = screen.w * s,
      sh = screen.h * s,
      sx = x + w - sw;
    const pile = Array.from(
      { length: item ? Math.min(3, level + 1) : 1 },
      (_, n) => y - (screen.base + screen.h * (n + 1)) * s,
    );
    out.push(
      h(
        'g',
        {
          key: 'd' + i,
          className:
            'plan-desk' +
            (item ? ' on act-' + act : '') +
            (level === 3 ? ' hot' : '') +
            (shut ? ' off' : item && closing.has(houseKey(item)) ? ' over' : ''),
          'data-screens': item ? pile.length : 0,
          shapeRendering: 'crispEdges',
        },
        h('rect', { x, y: y - 8 * s, width: w, height: 5 * s, className: 'desk-top' }),
        h('rect', { x, y: y - 3 * s, width: w, height: 2 * s, className: 'desk-side' }),
        ...pile.map((top, n) =>
          h(
            'g',
            { key: n, className: item && 'shop-screen' },
            h('rect', { x: sx, y: top, width: sw, height: sh, className: 'desk-screen' }),
            item &&
              h(
                'svg',
                {
                  x: sx + 2,
                  y: top + 2,
                  width: Math.max(1, sw - 4),
                  height: Math.max(1, sh - 4),
                  viewBox: '0 0 24 16',
                  preserveAspectRatio: 'xMinYMid slice',
                },
                screenArt(act),
              ),
          ),
        ),
        shut &&
          h('path', {
            d: `M${sx + 2} ${pile[0] + 2}l${sw - 4} ${sh - 4}M${sx + sw - 2} ${pile[0] + 2}l${4 - sw} ${sh - 4}`,
            className: 'desk-cross',
          }),
      ),
    );
  });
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
            [1, 1],
            [5, 5],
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
    ),
    ...out,
  );
}
const colourOf = (item) => item.colour || logoPattern(item.project_slug || item.id).color;
const drawing = (item, halo) =>
  h(Robot, { item, model: heroOf(item), colour: colourOf(item), halo });
function Bot({ item, kind, at, size, tall, big, card, delay, closes }) {
  const [tag, props] = card(item, kind, closes),
    act = kind === 'work' ? (item.stale ? 'idle' : item.activity || 'think') : '';
  return h(
    tag,
    {
      ...props,
      className:
        'house-bot shop-bot is-' + kind + (act ? ' act-' + act : '') + (item.stale ? ' stale' : ''),
      'data-key': houseKey(item),
      'data-robot': heroOf(item),
      style: { left: at.x, top: at.y, width: size, height: tall, '--delay': -delay + 's' },
    },
    drawing(item, item.thinking),
    kind === 'mine'
      ? h('i', { className: 'bot-sign mine' }, '!')
      : kind === 'scheduled'
        ? h('i', { className: 'bot-sign z' }, 'z')
        : item.stale
          ? h('i', { className: 'bot-sign mine' }, '?')
          : null,
    big && kind !== 'work' && item.project && h('span', { className: 'bot-name' }, item.project),
  );
}
export function Workshop({ house, desks, delivered, t, card, big, onMore }) {
  const root = useRef(null),
    { width, tall } = useSize(root, big),
    { max, seats, total, closing } = houseSeats(house, desks);
  const counts = Object.fromEntries(HOUSE_KINDS.map((kind) => [kind, house[kind].length]));
  const layout = workshopLayout({ width: width || 800, max: total, counts, big, tall }),
    placed = new Map();
  HOUSE_KINDS.forEach(
    (kind) =>
      void house[kind].forEach((item, i) => {
        if (kind !== 'work' && i >= layout.places[kind].shown) return;
        const scale = kind === 'work' ? layout.scale : layout.side;
        placed.set(houseKey(item), {
          item,
          kind,
          at: layout.spot(kind, kind === 'work' ? seats[i] : i),
          size: 30 * scale,
          tall: 23 * scale,
        });
      }),
  );
  const [leaving, drop] = useMoves({ root, house, placed, layout, width }),
    r = layout.rooms,
    exit = { x: r.exit.x + r.exit.w / 2, y: layout.belt ? layout.belt.y : r.exit.y + 30 };
  const room = (kind, r, ...text) =>
    h(
      'span',
      {
        key: 'l' + kind,
        className: 'house-label label-' + kind,
        style: { left: r.x + 6, top: r.y + (big ? 6 : 1), maxWidth: r.w - 8 },
      },
      ...text,
    );
  const label = (d, i) => {
    const at = seats.indexOf(i),
      item = house.work[at],
      text = item
        ? big && (closing.has(houseKey(item)) ? t('closes') : item.project)
        : i < max && t('free');
    if (!layout.named || !text) return null;
    return h(
      'span',
      {
        key: 'n' + i,
        'aria-hidden': true,
        className: 'shop-name' + (item ? '' : ' free'),
        style: { left: d.mid, top: d.name, maxWidth: layout.cell },
      },
      item ? h('span', null, text) : text,
    );
  };
  const chips = SHOWN.map((kind) => {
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
        style: { left: at.x, top: at.y, width: 44, height: 44 },
      },
      '+' + extra,
    );
  });
  return h(
    'div',
    {
      ref: root,
      className: 'house shop' + (big ? ' big' : '') + (layout.vertical ? ' tight' : ''),
      style: { height: layout.height },
    },
    width > 0 && [
      h(Plan, {
        key: 'plan',
        layout,
        work: house.work,
        seats,
        max,
        closing,
        wait: counts.mine > 0,
        stuck: counts.blocked > 0,
      }),
      room('ready', r.ready, t('ready', { count: counts.ready })),
      room(
        'scheduled',
        r.scheduled,
        t('scheduled', { count: counts.scheduled }),
        house.more > 0 && h('b', { title: t('later', { count: house.more }) }, ' +' + house.more),
      ),
      room('office', r.office, workLabel(t, counts.work, desks)),
      room('mine', r.mine, t('mine', { count: counts.mine })),
      room('blocked', r.blocked, t('blocked', { count: counts.blocked })),
      room(
        'exit',
        r.exit,
        t(delivered == null ? 'exit' : 'delivered'),
        delivered != null && h('b', null, delivered),
      ),
      ...layout.desks.map(label),
      ...Array.from(placed, ([key, p]) =>
        h(Bot, {
          key,
          ...p,
          big,
          card,
          closes: closing.has(key),
          delay: (Array.from(key).reduce((n, c) => n + c.charCodeAt(0), 0) % 23) / 10,
        }),
      ),
      ...leaving.map((g) =>
        h(HouseLeaver, {
          key: 'gone' + g.key,
          gone: g,
          layout,
          exitAt: exit,
          art: drawing(g.item),
          done: () => drop(g.key),
        }),
      ),
      ...chips,
    ],
  );
}
