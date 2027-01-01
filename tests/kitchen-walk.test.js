import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forgeLayout, forgeWalk } from '../src/forge-layout.js';
const cards = (room, n) => Array.from({ length: n }, (_, i) => ({ id: `${room + n}-${i}` }));
// The foot of the table beside a cook: nobody may step there.
const onTable = (p, { x, y, dir, scale }) =>
  Math.abs(p.x - (x + dir * 13 * scale)) < 14 * scale && p.y > y - 8 && p.y < y + 3;
const crosses = (p, w) =>
  w.flat
    ? p.x > w.from && p.x < w.to && Math.abs(p.y - w.y - w.tall) < 1
    : p.y > w.from + 9 && p.y < w.to && Math.abs(p.x - w.x) < 3;
for (const width of [336, 390, 700, 882, 960, 1264])
  for (const big of [false, true])
    for (const [work, side] of [
      [6, 2],
      [16, 2],
      [16, 9],
    ])
      test(`kitchens: nobody walks through a table or a wall: ${width}, ${work} at work, ${side} aside${big ? ', enlarged' : ''}`, () => {
        const l = forgeLayout(
            {
              work: cards('work', work),
              ...Object.fromEntries(
                ['ready', 'scheduled', 'mine', 'blocked'].map((k) => [k, cards(k, side)]),
              ),
            },
            { drawn: work, open: work },
            { width, big, tables: true },
          ),
          all = [...l.placed.values()],
          tables = all.filter((p) => l.lanes[p.kind]);
        assert.ok(tables.length >= work);
        let steps = 0;
        const wrong = [],
          where = new Map();
        const go = (from, room, to, kind, skip, label) => {
          const path = [from, ...forgeWalk(l, from, room, to, kind)];
          let at = room;
          assert.deepEqual([path.at(-1).x, path.at(-1).y], [to.x, to.y]);
          for (let i = 1; i < path.length; i++) {
            for (let k = 0; k <= 20; k++) {
              const u = k / 20,
                p = {
                  x: path[i - 1].x + (path[i].x - path[i - 1].x) * u,
                  y: path[i - 1].y + (path[i].y - path[i - 1].y) * u,
                };
              steps++;
              if (
                tables.some((s) => !skip.includes(s) && onTable(p, s)) ||
                l.walls.some((w) => crosses(p, w))
              )
                wrong.push(`${label} ${JSON.stringify(p)}`);
              if (k === 10 && l.lanes[at] && !tables.some((s) => onTable(p, s)))
                where.set(`${at + Math.round(p.x)} ${Math.round(p.y)}`, { ...p, room: at });
            }
            if (path[i].room) at = path[i].room;
          }
        };
        const seat = (p) => ({ x: p.x, y: p.y, seated: !!l.lanes[p.kind] }),
          outside = l.doors[0].pa,
          chips = l.chips.map((c) => ({ x: c.x, y: c.y + 18, kind: c.kind }));
        for (const a of all) {
          for (const b of all)
            if (a !== b) go(seat(a), a.kind, seat(b), b.kind, [a, b], `${a.key} to ${b.key}`);
          go(seat(a), a.kind, l.out, 'exit', [a], `${a.key} out`);
          go(outside, 'outside', seat(a), a.kind, [a], `in to ${a.key}`);
          for (const c of chips) go(seat(a), a.kind, c, c.kind, [a], `${a.key} to +N ${c.kind}`);
        }
        // A new state may send somebody elsewhere in the middle of a walk.
        for (const from of [...where.values()].filter(
          (_, i) => i % Math.ceil(where.size / 90) === 0,
        )) {
          go(from, from.room, l.out, 'exit', [], 'turned back to the exit');
          for (const b of all) go(from, from.room, seat(b), b.kind, [b], `turned back to ${b.key}`);
        }
        assert.ok(steps > 1000);
        assert.deepEqual(wrong.slice(0, 5), [], `${wrong.length} wrong steps of ${steps}`);
      });
