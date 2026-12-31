import { test } from 'node:test';
import assert from 'node:assert/strict';
import { houseLayout } from '../src/queue-layout.js';
import { workshopLayout } from '../src/workshop-layout.js';
import { groundOf } from '../src/workshop-art.js';

test('the workshop is never higher than the queue, and its stations never touch', () => {
  for (const width of [336, 390, 640, 700, 882, 1200])
    for (const max of [1, 4, 8, 12, 16, 24, 40, 64])
      for (const big of [false, true]) {
        const counts = { ready: 4, scheduled: 6, mine: 2, blocked: 2 },
          at = JSON.stringify({ width, max, big }),
          l = workshopLayout({ width, max, counts, big, tall: 700 });
        assert(l.height <= houseLayout({ width, max, counts, big, tall: 700 }).height, at);
        assert.equal(l.desks.length, max, at);
        // A robot is 28 cells wide and 23 high with its outline.
        l.desks.forEach((d, i) => {
          assert(
            d.x - 15 * l.scale >= 0 &&
              d.x + 15 * l.scale <= width &&
              d.y - 11.5 * l.scale >= 0 &&
              d.y + 11.5 * l.scale <= l.height,
            at,
          );
          l.desks
            .slice(i + 1)
            .forEach(
              (o) =>
                void assert(
                  Math.abs(o.x - d.x) >= 28 * l.scale || Math.abs(o.y - d.y) >= 23 * l.scale,
                  at,
                ),
            );
        });
        if (max <= 16) assert(l.scale >= (width === 640 || width === 700 ? 1.5 : 2), at);
        if (big)
          assert(
            ['ready', 'scheduled', 'mine', 'blocked'].every(
              (kind) => l.places[kind].shown === counts[kind],
            ),
            at,
          );
      }
});
test('the ground of a logo is the one its edge shows on', () => {
  const size = 8,
    disc = ([r, g, b]) => {
      const data = new Uint8ClampedArray(size * size * 4);
      for (let y = 2; y < 6; y++)
        for (let x = 2; x < 6; x++) data.set([r, g, b, 255], (y * size + x) * 4);
      return data;
    };
  assert.equal(groundOf(disc([255, 255, 255]), size), 'dark');
  assert.equal(groundOf(disc([10, 10, 10]), size), 'light');
  assert.equal(groundOf(new Uint8ClampedArray(size * size * 4), size), 'dark');
  const both = disc([255, 255, 255]);
  for (let y = 2; y < 6; y++)
    for (let x = 2; x < 4; x++) both.set([0, 0, 0, 255], (y * size + x) * 4);
  assert.equal(groundOf(both, size), 'grey');
});
