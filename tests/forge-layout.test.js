import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forgeLayout, forgeWay } from '../src/forge-layout.js';
import { houseLayout } from '../src/queue-layout.js';
const empty = () => ({ work: [], ready: [], scheduled: [], mine: [], blocked: [] });
test('forge matches queue height across widths and slot counts', () => {
  for (const width of [360, 390, 640, 860, 1280])
    for (const slots of [4, 12, 16, 40]) {
      const house = empty(),
        desks = { drawn: slots, open: slots };
      const l = forgeLayout(house, desks, { width });
      assert.equal(l.height, houseLayout({ width, max: slots }).height);
    }
});
test('work seats persist and sixteen cards fit at desktop and phone widths', () => {
  for (const width of [390, 1280]) {
    const house = empty();
    house.work = Array.from({ length: 16 }, (_, i) => ({ id: `worker${i}` }));
    const desks = { drawn: 16, open: 16 };
    const first = forgeLayout(house, desks, { width });
    assert.equal(first.placed.size, 16);
    house.work.reverse();
    const second = forgeLayout(house, desks, { width });
    for (const [id, p] of first.placed) assert.equal(second.placed.get(id).seat, p.seat);
  }
});
test('a card moves out of the extra closed stations when the work count falls', () => {
  const house = { ...empty(), work: [{ id: 'a' }, { id: 'b' }] };
  forgeLayout(house, { max: null, open: 2, drawn: 4 }, { width: 800 });
  house.work.shift();
  const layout = forgeLayout(house, { max: null, open: 1, drawn: 3 }, { width: 800 });
  assert.equal(layout.placed.get('b').seat, 0);
  assert.equal(layout.seats.length, 3);
});
const crew = (work, side) => ({
  ...empty(),
  work: Array.from({ length: work }, (_, i) => ({ id: `w${work}${i}` })),
  ...Object.fromEntries(
    ['ready', 'scheduled', 'mine', 'blocked'].map((kind) => [
      kind,
      Array.from({ length: side }, (_, i) => ({ id: kind + i })),
    ]),
  ),
});
// Where the foot of a wall stands, a hero cannot walk.
const crosses = (a, b, w) => {
  for (let i = 0; i <= 200; i++) {
    const x = a.x + ((b.x - a.x) * i) / 200,
      y = a.y + ((b.y - a.y) * i) / 200;
    if (
      w.flat
        ? x > w.from && x < w.to && Math.abs(y - w.y - w.tall) < 1
        : y > w.from + 9 && y < w.to && Math.abs(x - w.x) < 3
    )
      return true;
  }
  return false;
};
for (const width of [336, 390, 700, 882, 1264])
  for (const big of [false, true])
    test(`one goes from zone to zone by the doors, never through a wall: ${width}${big ? ' enlarged' : ''}`, () => {
      const { doors, walls, out, rooms, placed } = forgeLayout(
          crew(6, 2),
          { drawn: 8, open: 8 },
          { width, big },
        ),
        stands = { outside: [doors[0].pa], exit: [out] };
      for (const p of placed.values()) {
        const r = rooms[p.kind];
        assert.ok(p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h);
        stands[p.kind] ||= [];
        stands[p.kind].push(p);
      }
      for (const from of Object.keys(stands))
        for (const to of Object.keys(stands))
          if (from !== to)
            for (const a of stands[from])
              for (const b of stands[to]) {
                const path = [a, ...forgeWay(doors, from, to), b];
                assert.equal(path.at(-2).room, to);
                path
                  .slice(1)
                  .forEach(
                    (p, i) =>
                      void walls.forEach(
                        (w) =>
                          void assert.ok(
                            !crosses(path[i], p, w),
                            `${from} to ${to}: ${JSON.stringify([path[i], p, w])}`,
                          ),
                      ),
                  );
              }
      assert.ok(
        !forgeWay(doors, 'work', 'exit').some((p) => p.room === 'mine' || p.room === 'blocked'),
        'a delivery crosses no other zone',
      );
    });
