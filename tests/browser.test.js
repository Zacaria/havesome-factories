import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, open, show, fixture } from './page.js';
let browser;
before(async () => {
  browser = await launch();
});
after(async () => {
  await browser?.close();
});
const withPage = async (options, fn) => {
  const p = await open(browser, options);
  try {
    await fn(p);
  } finally {
    await p.finish();
  }
};
const waitScene = (p) => p.locator('.house-plan, .forge-stage canvas').first().waitFor();
const waitForge = (p) =>
  p
    .locator('.forge-stage')
    .waitFor()
    .then(() =>
      p.waitForFunction(
        () => {
          const root = document.querySelector('#root').shadowRoot || document;
          const d = root.querySelector('.forge-stage')?.dataset;
          return d?.walking === '0' && d?.leaving === '0';
        },
        null,
        { timeout: 10000 },
      ),
    );
const fits = (p) =>
  p
    .locator('.hsf')
    .evaluate(
      (e) => e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().right <= innerWidth + 0.5,
    );
const feet = (p) =>
  p
    .locator('.forge-bot')
    .evaluateAll((all) =>
      Object.fromEntries(
        all.map((e) => [e.dataset.key, [parseFloat(e.style.left), parseFloat(e.style.top)]]),
      ),
    );
// The scenes drawn on a canvas by the same engine, and every scene.
const STAGES = ['forge', 'trattoria', 'bistrot'],
  ALL = ['queue', ...STAGES, 'workshop'],
  staged = (factory) => STAGES.includes(factory);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const apart = async (locator) =>
  locator.evaluateAll((els) => {
    const boxes = els.map((e) => e.getBoundingClientRect());
    return boxes.every((a, i) =>
      boxes
        .slice(i + 1)
        .every(
          (b) =>
            a.right <= b.left + 0.5 ||
            b.right <= a.left + 0.5 ||
            a.bottom <= b.top + 0.5 ||
            b.bottom <= a.top + 0.5,
        ),
    );
  });
const finger = async (locator) => {
  const boxes = await locator.evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return [r.width, r.height];
    }),
  );
  assert.ok(boxes.length);
  assert.ok(
    boxes.every(([w, h]) => w >= 44 && h >= 44),
    JSON.stringify(boxes),
  );
};

for (const width of [1280, 390]) {
  test(`queue layout, motion and identity ${width}`, async () =>
    withPage({ width }, async (p) => {
      const state = fixture();
      state.closedSlots = 2;
      await p.evaluate((state) => {
        window.state = state;
        window.show({
          state,
          onCard: (c) => window.calls.push(c === window.state.cards.find((x) => x.id === c.id)),
        });
      }, state);
      await p.locator('.house-plan').waitFor();
      for (const [kind, count] of [
        ['work', 7],
        ['ready', 2],
        ['mine', 2],
        ['blocked', 1],
        ['scheduled', width === 390 ? 4 : 6],
      ])
        assert.equal(await p.locator('.house-bot.is-' + kind).count(), count, kind);
      assert.match(await p.locator('.label-scheduled').innerText(), /6/);
      assert.equal(await p.locator('.plan-desk').count(), 14);
      assert.match(await p.locator('.label-office').innerText(), /7\/12/);
      assert.match(await p.locator('.label-scheduled').innerText(), /\+3/);
      assert.ok(await fits(p));
      const gestures = await p.locator('.house .b-arm,.house .b-head').evaluateAll((els) =>
        els
          .flatMap((e) => e.getAnimations())
          .map((a) => a.effect.getComputedTiming())
          .map((x) => [x.duration, x.iterations]),
      );
      assert.ok(gestures.length > 10);
      assert.ok(gestures.every(([ms, n]) => ms >= 400 && n === Infinity));
      await p.locator('.house-bot.is-work').first().click();
      assert.deepEqual(await p.evaluate(() => window.calls), [true]);
      await p.evaluate(() => window.show({ ...window.props, big: true }));
      await finger(p.locator('button.house-bot'));
    }));
  for (const factory of STAGES)
    test(`${factory} scene, height, canvas and projects ${width}`, async () =>
      withPage({ width }, async (p) => {
        const state = fixture();
        await show(p, { factory: 'queue', state });
        await p.locator('.house-plan').waitFor();
        const height = await p.locator('.house').evaluate((e) => e.offsetHeight);
        await show(p, { factory, state, onCard: () => {} });
        await waitForge(p);
        assert.ok((await p.locator('.forge').evaluate((e) => e.offsetHeight)) <= height);
        for (const [kind, count] of [
          ['work', 7],
          ['ready', 2],
          ['mine', 2],
          ['blocked', 1],
        ])
          assert.equal(await p.locator('.forge-bot.is-' + kind).count(), count);
        assert.match(await p.locator('.label-work').innerText(), /7\/12/);
        assert.match(await p.locator('.label-scheduled').innerText(), /6\s*\+3/);
        assert.match(await p.locator('.label-mine.calls').innerText(), /2/);
        assert.ok(await fits(p));
        assert.equal(
          await p
            .locator('.forge-label>span')
            .evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth + 1).length),
          0,
          'no label is cut',
        );
        const layer = (q) =>
          p
            .locator(q)
            .first()
            .evaluate((e) => Number(getComputedStyle(e).zIndex));
        assert.ok(
          (await layer('.forge-label')) > (await layer('.forge-logo')),
          'a card that walks past never hides a zone title',
        );
        await p.locator('.forge-bot.is-work').first().hover();
        await p.locator('button.forge-logo').first().click({ timeout: 3000 });
        await p.locator('.forge-picked').click();
        await p.mouse.move(0, 0);
        assert.ok(await apart(p.locator('button.forge-logo')));
        assert.ok((await p.locator('button.forge-logo').count()) === 12);
        const canvas = p.locator('canvas');
        await p.waitForFunction(() => {
          const c = document.querySelector('canvas'),
            d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          return d.some((v, i) => i % 4 !== 3 && v > 200);
        });
        const first = await canvas.evaluate((c) => c.toDataURL());
        await p.waitForFunction(
          (first) => document.querySelector('canvas').toDataURL() !== first,
          first,
        );
        await p.locator('.forge').evaluate((e) => (e.style.display = 'none'));
        await p.waitForTimeout(300);
        const still = await canvas.evaluate((c) => c.toDataURL());
        await p.waitForTimeout(500);
        assert.equal(await canvas.evaluate((c) => c.toDataURL()), still);
        await p.locator('.forge').evaluate((e) => (e.style.display = ''));
        await p.waitForFunction(
          (still) => document.querySelector('canvas').toDataURL() !== still,
          still,
        );
      }));
  for (const factory of STAGES)
    test(`${factory} crowded and enlarged ${width}`, async () =>
      withPage({ width }, async (p) => {
        const cards = Array.from({ length: 16 }, (_, i) => ({
          id: 'crowd' + i,
          room: 'work',
          model: ['haiku', 'sonnet', 'opus', 'gpt', 'unknown'][i % 5],
          turns: [0, 20, 50, 100, 100][i % 5],
        }));
        await show(p, { factory, state: { slots: 16, cards }, onCard: () => {} });
        await waitForge(p);
        assert.equal(await p.locator('.forge-bot.is-work').count(), 16);
        assert.ok(await apart(p.locator('button.forge-bot')));
        assert.deepEqual(
          await p
            .locator('.forge-bot')
            .evaluateAll((all) => all.slice(0, 5).map((e) => e.dataset.hero + e.dataset.level)),
          ['haiku0', 'sonnet1', 'opus2', 'gpt3', 'other3'],
        );
        const many = [];
        for (const [room, n] of [
          ['work', 41],
          ['ready', 22],
          ['scheduled', 9],
          ['mine', 9],
          ['blocked', 8],
        ])
          for (let i = 0; i < n; i++)
            many.push({ id: room + i, room, title: room + i, project: 'p' + (i % 4) });
        await show(p, {
          factory,
          state: { slots: 64, cards: many, projects: fixture().projects },
          onCard: () => {},
          onMore: () => {},
        });
        await waitForge(p);
        for (const [kind, n] of [
          ['work', 41],
          ['ready', 22],
          ['scheduled', 9],
          ['mine', 9],
          ['blocked', 8],
        ])
          assert.equal(
            (await p.locator('.forge-bot.is-' + kind).count()) +
              Number(await p.locator('.more-' + kind).allInnerTexts()),
            n,
            kind,
          );
        assert.ok(await apart(p.locator('button.forge-bot,button.forge-more')));
        assert.ok(await fits(p));
        await p.locator('.more-ready').click();
        assert.equal((await p.evaluate(() => window.calls)).at(-1).key, 'onMore');
        await p.evaluate(() => window.show({ ...window.props, big: true }));
        await p.waitForTimeout(100);
        await waitForge(p);
        assert.equal(await p.locator('.forge-bot').count(), 89);
        assert.equal(await p.locator('.forge-more').count(), 0);
        await finger(p.locator('button.forge-bot'));
        assert.ok(await apart(p.locator('button.forge-bot')));
        assert.ok(await fits(p));
      }));
}

for (const factory of ALL)
  test(factory + ' numeric card ids stay visible and move between rooms', async () =>
    withPage({}, async (p) => {
      await p.evaluate((factory) => {
        const card = { id: 1, room: 'work' };
        window.show({
          factory,
          state: { slots: 1, cards: [card] },
          onCard: (c) => window.calls.push(c === card && c.id === 1),
        });
      }, factory);
      await waitScene(p);
      if (staged(factory)) await waitForge(p);
      const button = p.locator('button.is-work');
      assert.ok(await button.isVisible());
      await button.click();
      assert.deepEqual(await p.evaluate(() => window.calls), [true]);
      await show(p, {
        factory,
        state: { slots: 1, cards: [{ id: 1, room: 'blocked' }] },
        onCard: () => {},
      });
      if (staged(factory)) await p.locator('.forge-stage[data-walking="1"]').waitFor();
      else await p.locator('button.is-blocked.moving').waitFor();
      assert.ok(await p.locator('button.is-blocked').isVisible());
    }),
  );

test('queue delivery travels and an answer returns to work', async () =>
  withPage({}, async (p) => {
    await p.evaluate((state) => {
      window.state = state;
      window.show({ state, onCard: () => {} });
    }, fixture());
    await p.locator('.house-plan').waitFor();
    await p.waitForFunction(() => document.querySelector('.house').clientWidth > 0);
    await p.waitForTimeout(100);
    await p.evaluate(() => {
      const s = window.state;
      s.cards = s.cards
        .filter((c) => c.id !== 'w0')
        .map((c) => (c.id === 'm0' ? { ...c, room: 'work' } : c));
      s.done = ['w0'];
      window.show({ ...window.props, state: { ...s } });
    });
    const leaver = p.locator('.house-leaver.delivered');
    await leaver.waitFor();
    assert.equal(await p.locator('.house-bot.is-work.moving').count(), 1);
    const x = await leaver.evaluate((e) => e.getBoundingClientRect().x);
    await p.waitForTimeout(1500);
    assert.ok((await leaver.evaluate((e) => e.getBoundingClientRect().x)) - x > 100);
    await leaver.waitFor({ state: 'detached', timeout: 7000 });
  }));

// How much of a colour the hero of a card wears: canvas pixels close to it, around its button.
const wears = (p, id, colour) =>
  p.locator('canvas').evaluate(
    (c, [id, colour]) => {
      const e = [...document.querySelectorAll('.forge-bot')].find((e) => e.dataset.key === id),
        d = c
          .getContext('2d')
          .getImageData(
            e.offsetLeft * 2 - e.offsetWidth,
            (e.offsetTop - e.offsetHeight) * 2,
            e.offsetWidth * 2,
            e.offsetHeight * 2,
          ).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4)
        if (Math.hypot(d[i] - colour[0], d[i + 1] - colour[1], d[i + 2] - colour[2]) < 45) n++;
      return n;
    },
    [id, colour],
  );
test('forge heroes wear their project, and one project can be singled out', async () =>
  withPage({}, async (p) => {
    await show(p, { factory: 'forge', state: fixture(), onCard: () => {} });
    await waitForge(p);
    await p.waitForTimeout(300);
    const one = p.locator('.forge-logo[aria-label^="Project 1,"]').first(),
      other = p.locator('.forge-logo[aria-label^="Project 0,"]').first(),
      red = [232, 86, 92],
      blue = [56, 170, 221];
    assert.equal(await other.evaluate((e) => getComputedStyle(e).borderColor), 'rgb(232, 86, 92)');
    assert.ok((await wears(p, 'w0', red)) > 150);
    assert.ok((await wears(p, 'w1', blue)) > 150);
    assert.ok((await wears(p, 'w0', blue)) < (await wears(p, 'w1', blue)) / 3);
    await one.click();
    await p.waitForTimeout(200);
    assert.equal(await one.getAttribute('aria-pressed'), 'true');
    assert.ok((await wears(p, 'w0', red)) < 30);
    assert.ok((await wears(p, 'w1', blue)) > 150);
    await p.locator('.forge-picked').click();
    assert.equal(await one.getAttribute('aria-pressed'), 'false');
    assert.ok(await one.evaluate((e) => e === document.activeElement));
  }));

for (const factory of STAGES)
  for (const width of [1280, 390])
    test(`${factory} movement preserves stations, enters, delivers and never teleports ${width}`, async () =>
      withPage({ width }, async (p) => {
        await p.evaluate(
          ([factory, state]) => {
            window.state = state;
            window.show({ factory, state, onCard: () => {} });
          },
          [factory, fixture()],
        );
        await waitForge(p);
        const before = await feet(p);
        await p.evaluate(() => {
          window.track = [];
          const step = () => {
            window.track.push(
              Object.fromEntries(
                [...document.querySelectorAll('.forge-bot')]
                  .filter((e) => e.style.left)
                  .map((e) => [e.dataset.key, [parseFloat(e.style.left), parseFloat(e.style.top)]]),
              ),
            );
            window.raf = requestAnimationFrame(step);
          };
          step();
          const s = window.state;
          s.cards = s.cards
            .filter((c) => c.id !== 'w0')
            .map((c) =>
              c.id === 'r0'
                ? { ...c, room: 'work' }
                : c.id === 'm0'
                  ? { ...c, room: 'blocked' }
                  : c,
            );
          s.cards.push({ id: 'new', room: 'ready', title: 'New' });
          s.done = ['w0'];
          window.show({ ...window.props, state: { ...s } });
        });
        await p.waitForFunction(
          () => document.querySelector('.forge-stage')?.dataset.leaving === '1',
        );
        assert.ok((await feet(p)).new[0] < 30);
        await waitForge(p);
        const after = await feet(p),
          track = await p.evaluate(() => {
            cancelAnimationFrame(window.raf);
            return window.track;
          });
        for (const id of Object.keys(after))
          for (let i = 1; i < track.length; i++)
            if (track[i][id] && track[i - 1][id])
              assert.ok(dist(track[i][id], track[i - 1][id]) < 45, 'teleport ' + id);
        assert.equal(after.w0, undefined);
        assert.deepEqual(after.w1, before.w1);
        assert.ok((await p.locator('.forge-bot.is-work').count()) === 7);
        assert.ok(dist(after.m0, before.m0) > 50);
      }));

for (const factory of STAGES)
  test(
    factory + ' zone titles keep their count with twelve cards, on a narrow desktop too',
    async () =>
      withPage({ width: 700 }, async (p) => {
        const cards = ['mine', 'blocked', 'ready', 'scheduled'].flatMap((room) =>
          Array.from({ length: 12 }, (_, i) => ({ id: room + i, room })),
        );
        await show(p, { factory, state: { slots: 12, cards }, onCard: () => {} });
        await waitForge(p);
        assert.ok(
          await p
            .locator('.label-exit')
            .innerText()
            .then((x) => x.includes('→')),
          'side by side',
        );
        assert.deepEqual(
          await p
            .locator('.forge-label>span')
            .evaluateAll((all) =>
              all.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent),
            ),
          [],
        );
      }),
  );
for (const factory of STAGES)
  for (const width of [1280, 390])
    test(`${factory} walls ${width}: a name leaves with its hero and comes back when its hero stops`, async () =>
      withPage({ width }, async (p) => {
        const state = fixture();
        await show(p, { factory, state, onCard: () => {} });
        await waitForge(p);
        await p.waitForTimeout(300);
        await p.evaluate(
          (state) =>
            window.show({
              ...window.props,
              state: {
                ...state,
                cards: state.cards.map((c) => (c.id === 'm0' ? { ...c, room: 'blocked' } : c)),
              },
            }),
          state,
        );
        await p.locator('.forge-logo[data-key="m0"][data-walks]').waitFor({ state: 'attached' });
        await waitForge(p);
        assert.equal(await p.locator('.forge-logo[data-walks]').count(), 0);
        assert.ok(await apart(p.locator('button.forge-logo')));
      }));
for (const factory of STAGES)
  test(factory + ' zone titles keep their count on a phone, in French too', async () =>
    withPage({ width: 390 }, async (p) => {
      await p.locator('#root').evaluate((e) => {
        e.style.width = '336px';
      });
      await show(p, {
        factory,
        state: fixture(),
        labels: {
          ready: 'Prêtes · {count}',
          scheduled: 'Planifiées · {count}',
          mine: 'À toi · {count}',
          blocked: 'Autres bloquées · {count}',
        },
        onCard: () => {},
      });
      await waitForge(p);
      assert.deepEqual(
        await p
          .locator('.forge-label>span')
          .evaluateAll((all) =>
            all.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent),
          ),
        [],
      );
    }),
  );
for (const factory of STAGES)
  test(factory + ' closed stations and closing workers', async () =>
    withPage({}, async (p) => {
      const s = fixture();
      s.slots = 5;
      s.closedSlots = 11;
      await show(p, { factory, state: s, onCard: () => {} });
      await p.locator('.forge-stage').waitFor();
      assert.equal(await p.locator('.forge-off').count(), 9);
      assert.equal(
        await p.locator('.forge-bot.closes[aria-label*="closes after this card"]').count(),
        2,
      );
    }),
  );

for (const [factory, images] of [
  ['forge', 8],
  ['trattoria', 9],
  ['bistrot', 9],
])
  test('sprite failure reports once and retry restores ' + factory, async () =>
    withPage({ failImages: true }, async (p) => {
      await p.evaluate(
        ([factory, state]) =>
          window.show({ factory, state, onError: (e) => window.errors.push(e instanceof Error) }),
        [factory, fixture()],
      );
      await p.locator('[role=alert]').waitFor();
      assert.match(
        await p.locator('[role=alert]').innerText(),
        /could not load: Robot House is shown instead/i,
      );
      assert.deepEqual(await p.evaluate(() => window.errors), [true]);
      assert.ok(await p.locator('.house-plan').count());
      await p.evaluate(() => {
        window.loaded = 0;
        window.Image = class extends window.RealImage {
          constructor() {
            super();
            this.addEventListener('load', () => window.loaded++);
          }
        };
      });
      await p.locator('.house-retry').click();
      await p.locator('.forge-stage canvas').waitFor();
      await p.waitForFunction((n) => window.loaded === n, images);
      assert.equal(await p.locator('[role=alert]').count(), 0);
      assert.deepEqual(await p.evaluate(() => window.errors), [true]);
    }),
  );

for (const width of [1280, 390])
  for (const factory of ALL)
    test(`minimal contract ${factory} ${width}`, async () =>
      withPage({ width }, async (p) => {
        await show(p, {});
        await waitScene(p);
        assert.ok(await p.locator('.house-plan').count());
        const cards = ['ready', 'scheduled', 'work', 'mine', 'blocked', 'unknown'].map(
          (room, i) => ({ id: String(i), room }),
        );
        await show(p, { factory, state: { cards } });
        await waitScene(p);
        assert.equal(await p.locator('.house-bot, .forge-bot').count(), 5);
        assert.equal(await p.locator('button').count(), 0);
        assert.doesNotMatch(await p.locator('.hsf').innerText(), /\?|undefined|null|NaN/);
        const rich = {
          cards: [{ id: 'one', room: 'work', project: 'p', title: 'Secret', stale: true }],
          projects: { p: { name: 'Project' } },
        };
        if (staged(factory)) {
          await show(p, { factory: 'queue' });
          await p.locator('.house-plan').waitFor();
        }
        await show(p, { factory, state: rich, capabilities: { project: false } });
        if (staged(factory)) await waitForge(p);
        else await p.waitForTimeout(100);
        const html = await p.locator('.hsf > :not(style)').first().innerHTML();
        await show(p, {
          factory,
          state: { cards: [{ id: 'one', room: 'work', title: 'Secret', stale: true }] },
        });
        await p.waitForTimeout(100);
        assert.equal(await p.locator('.hsf > :not(style)').first().innerHTML(), html);
        await show(p, {
          factory: 'unknown',
          state: { cards: [] },
          labels: { workOf: 'Working {count} of {slots}' },
        });
        await p.locator('.house-plan').waitFor();
        await show(p, {
          factory: 'unknown',
          state: { slots: 3, cards: [{ id: '1', room: 'work' }] },
          labels: { workOf: 'Working {count} of {slots}' },
        });
        assert.match(await p.locator('.label-office').innerText(), /Working 1 of 3/);
      }));

for (const factory of ALL)
  test(factory + ' exposes a status without a title or action', async () =>
    withPage({}, async (p) => {
      const status = 'blocked since 14:05';
      await show(p, {
        factory,
        state: {
          cards: [
            { id: 's', room: 'blocked', status },
            { id: 'empty', room: 'ready' },
          ],
        },
      });
      await waitScene(p);
      if (staged(factory)) await waitForge(p);
      const card = p.getByRole('img', { name: status, exact: true });
      assert.equal(await card.count(), 1);
      assert.equal(await card.getAttribute('title'), status);
      assert.equal(await p.locator('[data-key="empty"]').getAttribute('aria-hidden'), 'true');
    }),
  );

for (const factory of ALL) {
  const cards = [
    {
      id: 'a',
      room: 'work',
      title: 'First',
      about: {
        name: 'Example',
        links: [
          { kind: 'site', url: 'https://example.com/', label: 'See the site' },
          { kind: 'github', url: 'https://github.com/example', label: 'Source code' },
        ],
      },
    },
    { id: 'b', room: 'work', title: 'Second' },
  ];
  const selector = !staged(factory) ? '.house-bot' : '.forge-bot';
  test(`${factory} bubble mouse and keyboard`, async () =>
    withPage({ width: 390 }, async (p) => {
      await show(p, { factory, state: { cards }, onCard: () => {} });
      const card = p.locator(selector).first(),
        next = p.locator(selector).nth(1),
        bubble = p.locator('.about');
      await card.waitFor();
      if (staged(factory)) await waitForge(p);
      assert.equal(await card.getAttribute('title'), null);
      await card.hover();
      await bubble.waitFor();
      assert.match(await bubble.innerText(), /Example/);
      assert.deepEqual(
        await bubble
          .locator('a')
          .evaluateAll((all) =>
            all.map((a) => [
              a.getAttribute('href'),
              a.textContent,
              a.querySelectorAll('svg').length,
            ]),
          ),
        [
          ['https://example.com/', 'See the site', 1],
          ['https://github.com/example', 'Source code', 1],
        ],
      );
      assert.equal(await bubble.locator('b').first().innerText(), 'Example');
      assert.equal(await bubble.evaluate((e) => e.firstElementChild.tagName), 'B');
      const geometry = await bubble.evaluate((e) => {
        const a = e.getBoundingClientRect(),
          b = e.closest('.hsf').getBoundingClientRect(),
          l = [...e.querySelectorAll('a')].map((x) => x.getBoundingClientRect().height);
        return [a.left >= b.left, a.right <= b.right, l.every((h) => h >= 44)];
      });
      assert.ok(geometry[0] && geometry[1] && geometry[2], JSON.stringify(geometry));
      await bubble.hover();
      await p.waitForTimeout(250);
      assert.equal(await bubble.count(), 1);
      await p.mouse.move(1, 1);
      await bubble.waitFor({ state: 'detached' });
      await p.keyboard.press('Tab');
      if (!(await card.evaluate((e) => e === document.activeElement))) await card.focus();
      await bubble.waitFor();
      await p.keyboard.press('Tab');
      assert.ok(
        await bubble
          .locator('a')
          .nth(0)
          .evaluate((e) => e === document.activeElement),
      );
      await p.keyboard.press('Tab');
      assert.ok(
        await bubble
          .locator('a')
          .nth(1)
          .evaluate((e) => e === document.activeElement),
      );
      await p.keyboard.press('Shift+Tab');
      assert.ok(
        await bubble
          .locator('a')
          .nth(0)
          .evaluate((e) => e === document.activeElement),
      );
      await p.keyboard.press('Shift+Tab');
      assert.ok(await card.evaluate((e) => e === document.activeElement));
      await p.keyboard.press('Tab');
      await p.keyboard.press('Tab');
      await p.keyboard.press('Tab');
      assert.ok(await card.evaluate((e) => e === document.activeElement));
      await p.keyboard.press('Tab');
      assert.ok(await next.evaluate((e) => e === document.activeElement));
      await p.keyboard.press('Shift+Tab');
      assert.ok(await card.evaluate((e) => e === document.activeElement));
      await p.keyboard.press('Tab');
      await p.keyboard.press('Tab');
      assert.ok(
        await bubble
          .locator('a')
          .nth(1)
          .evaluate((e) => e === document.activeElement),
      );
      await p.evaluate(() => {
        window.escapes = 0;
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') window.escapes++;
        });
      });
      await p.keyboard.press('Escape');
      await bubble.waitFor({ state: 'detached' });
      assert.ok(await card.evaluate((e) => e === document.activeElement));
      assert.equal(await p.evaluate(() => window.escapes), 0);
      await p.keyboard.press('Escape');
      assert.equal(await p.evaluate(() => window.escapes), 1);
      await card.hover();
      await bubble.waitFor();
      await show(p, {
        factory,
        state: { cards: cards.map((c) => (c.id === 'a' ? { ...c, room: 'mine' } : c)) },
        onCard: () => {},
      });
      await bubble.waitFor({ state: 'detached' });
    }));
  test(`${factory} bubble privacy and invalid links`, async () =>
    withPage({}, async (p) => {
      for (const [about, link, private_] of [
        [{ private: true }, false, true],
        [
          {
            name: 'Unsafe',
            links: [
              { url: 'javascript:alert(1)' },
              { url: 'data:text/plain,x' },
              { url: 'garbage' },
              {},
            ],
          },
          false,
          false,
        ],
        [undefined, false, false],
      ]) {
        await show(p, {
          factory,
          state: { cards: [{ id: 'a', room: 'work', title: 'A', about }] },
          onCard: () => {},
        });
        const card = p.locator(selector).first();
        await card.waitFor();
        if (staged(factory)) await waitForge(p);
        await card.hover();
        if (about) {
          await p.locator('.about').waitFor();
          assert.equal(await p.locator('.about a').count(), link ? 1 : 0);
          if (private_) {
            assert.match(await p.locator('.about').innerText(), /Private/);
            assert.equal(await p.locator('.about svg').count(), 1);
          }
        } else {
          await p.waitForTimeout(250);
          assert.equal(await p.locator('.about').count(), 0);
        }
        await p.mouse.move(1, 1);
        await p.waitForTimeout(250);
      }
    }));
  test(`${factory} bubble touch opens first and activates second`, async () =>
    withPage({ width: 390, touch: true }, async (p) => {
      await show(p, { factory, state: { cards }, onCard: () => {} });
      const card = p.locator(selector).first();
      await card.waitFor();
      if (staged(factory)) await waitForge(p);
      await card.tap();
      await p.locator('.about').waitFor();
      assert.equal((await p.evaluate(() => window.calls)).length, 0);
      await card.tap();
      assert.equal((await p.evaluate(() => window.calls)).length, 1);
      await show(p, { factory, state: { cards } });
      await card.tap();
      await p.locator('.about').waitFor();
      await card.tap();
      await p.locator('.about').waitFor({ state: 'detached' });
      await card.tap();
      await p.locator('.about').waitFor();
      await p.locator('body').tap({ position: { x: 1, y: 1 } });
      await p.locator('.about').waitFor({ state: 'detached' });
    }));
}
for (const factory of ALL)
  test(`${factory} bubble filters links and fits a long label`, async () =>
    withPage({ width: 390 }, async (p) => {
      const links = [
        { url: 'javascript:alert(1)' },
        { url: 'data:text/plain,x' },
        { url: 'garbage' },
        {},
        { kind: 'site', url: 'https://example.com/', label: 'Long '.repeat(100) },
      ];
      await show(p, { factory, state: { cards: [{ id: 'a', room: 'work', about: { links } }] } });
      const card = p.locator(staged(factory) ? '.forge-bot' : '.house-bot').first();
      await card.waitFor();
      if (staged(factory)) await waitForge(p);
      await card.hover();
      const bubble = p.locator('.about');
      await bubble.waitFor();
      assert.equal(await bubble.locator('a').count(), 1);
      assert.equal(await bubble.locator('a').getAttribute('href'), 'https://example.com/');
      assert.equal(await bubble.locator('a').getAttribute('target'), '_blank');
      assert.equal(await bubble.locator('a').getAttribute('rel'), 'noopener noreferrer');
      assert.match(await card.getAttribute('aria-label'), /Long Long/);
      assert.ok(
        await bubble.evaluate((e) => {
          const b = e.getBoundingClientRect(),
            r = e.closest('.hsf').getBoundingClientRect(),
            a = e.querySelector('a'),
            s = a.querySelector('span');
          return (
            b.left >= r.left &&
            b.right <= r.right &&
            a.scrollWidth <= a.clientWidth &&
            s.scrollWidth > s.clientWidth
          );
        }),
      );
    }));
for (const factory of ALL)
  for (const compat of [false, true])
    test(`${factory} ${compat ? 'preact' : 'react'} in shadow root updates with bubble`, async () =>
      withPage({ compat, shadow: true }, async (p) => {
        const cards = [
          {
            id: 'a',
            room: 'work',
            title: 'A',
            about: {
              name: 'Example',
              links: [
                { kind: 'site', url: 'https://example.com/' },
                { kind: 'github', url: 'https://github.com/example' },
              ],
            },
          },
        ];
        await show(p, { factory, state: { cards }, onCard: () => {} });
        const card = p.locator(!staged(factory) ? '.house-bot' : '.forge-bot').first();
        await card.waitFor();
        if (staged(factory)) await waitForge(p);
        await card.hover();
        await p.locator('.about').waitFor();
        assert.ok(await p.locator('#root').evaluate((e) => !!e.shadowRoot.querySelector('style')));
        await card.focus();
        await p.keyboard.press('Tab');
        assert.ok(
          await p
            .locator('.about a')
            .nth(0)
            .evaluate((e) => e.getRootNode().activeElement === e),
        );
        await p.keyboard.press('Tab');
        assert.ok(
          await p
            .locator('.about a')
            .nth(1)
            .evaluate((e) => e.getRootNode().activeElement === e),
        );
        await p.keyboard.press('Tab');
        assert.ok(await card.evaluate((e) => e.getRootNode().activeElement === e));
        await p.keyboard.press('Tab');
        assert.ok(await card.evaluate((e) => e.getRootNode().activeElement !== e));
        await show(p, {
          factory,
          state: { cards: [...cards, { id: 'b', room: 'work', title: 'B' }] },
          onCard: () => {},
        });
        await p.waitForFunction(
          () =>
            document
              .querySelector('#root')
              .shadowRoot.querySelectorAll('.house-bot.is-work,.forge-bot.is-work').length === 2,
        );
      }));

for (const factory of ALL)
  test(`${factory} takes no new card with zero slots: every desk closes behind its card`, async () =>
    withPage({}, async (p) => {
      const s = fixture();
      s.slots = 0;
      s.closedSlots = 16;
      await show(p, { factory, state: s, onCard: () => {} });
      await waitScene(p);
      if (staged(factory)) await waitForge(p);
      const work = p.locator(!staged(factory) ? '.house-bot.is-work' : '.forge-bot.is-work');
      assert.equal(await work.count(), 7);
      assert.ok(
        (await work.evaluateAll((all) => all.map((e) => e.getAttribute('aria-label')))).every((x) =>
          x.endsWith('closes after this card'),
        ),
      );
      assert.equal(
        (await p.locator(!staged(factory) ? '.label-office' : '.label-work').innerText()).trim(),
        'At work · 7',
      );
      assert.equal(await p.locator(!staged(factory) ? '.plan-desk.off' : '.forge-off').count(), 9);
    }));
test('forge gives each project its own colour', async () =>
  withPage({}, async (p) => {
    const s = fixture();
    for (const x of Object.values(s.projects)) delete x.colour;
    await show(p, { factory: 'forge', state: s, onCard: () => {} });
    await waitForge(p);
    assert.equal(
      new Set(
        await p
          .locator('.forge-logo')
          .evaluateAll((all) => all.map((e) => getComputedStyle(e).borderColor)),
      ).size,
      4,
    );
  }));
test('a bubble stays when its hero walks away from a still mouse', async () =>
  withPage({}, async (p) => {
    const cards = ['a', 'b', 'c'].map((id) => ({
      id,
      room: 'mine',
      title: id,
      about: { name: 'Example ' + id },
    }));
    await show(p, { factory: 'forge', state: { cards }, onCard: () => {} });
    await waitForge(p);
    const from = await feet(p);
    await p.locator('.forge-bot[data-key="c"]').hover();
    await p.locator('.about').waitFor();
    await show(p, { factory: 'forge', state: { cards: cards.slice(1) }, onCard: () => {} });
    await waitForge(p);
    assert.ok(dist((await feet(p)).c, from.c) > 10);
    await p.waitForTimeout(400);
    assert.match(await p.locator('.about').innerText(), /Example c/);
    await p.mouse.move(2, 2);
    await p.locator('.about').waitFor({ state: 'detached' });
  }));
for (const factory of ALL)
  test(`${factory}: straight from one bubble's card to another, the new bubble stays`, async () =>
    withPage({}, async (p) => {
      await show(p, {
        factory,
        state: {
          cards: [
            { id: 'a', room: 'work', title: 'A', about: { name: 'Example' } },
            { id: 'b', room: 'mine', title: 'B', about: { private: true } },
          ],
        },
        onCard: () => {},
      });
      await waitScene(p);
      if (staged(factory)) await waitForge(p);
      await p.locator('[aria-label^="A "]').hover();
      await p.locator('.about', { hasText: 'Example' }).waitFor();
      await p.locator('[aria-label^="B "]').hover();
      await p.waitForTimeout(500);
      assert.equal(await p.locator('.about').innerText(), 'Private');
    }));

// The Workshop. `painted`: what each robot really covers, in CSS pixels, without its empty cells.
const painted = (p) =>
  p.locator('.house-bot').evaluateAll((all) =>
    all.map((e) => {
      const b = [...e.querySelectorAll('.w-robot path,.w-tile')]
        .filter((x) => getComputedStyle(x).visibility === 'visible')
        .map((x) => x.getBoundingClientRect());
      return {
        id: e.dataset.key,
        work: e.classList.contains('is-work'),
        left: Math.min(...b.map((r) => r.left)),
        right: Math.max(...b.map((r) => r.right)),
        top: Math.min(...b.map((r) => r.top)),
        bottom: Math.max(...b.map((r) => r.bottom)),
      };
    }),
  );
const texts = (p) =>
  p.locator('.shop-name,.house-label').evaluateAll((all) =>
    all.map((e) => {
      const r = e.getBoundingClientRect();
      return {
        id: e.textContent,
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
        z: Number(getComputedStyle(e).zIndex),
        cut: e.scrollWidth > e.clientWidth + 1,
      };
    }),
  );
const touch = (a, b) =>
  a.left < b.right - 0.6 &&
  b.left < a.right - 0.6 &&
  a.top < b.bottom - 0.6 &&
  b.top < a.bottom - 0.6;
const MODELS = ['haiku', 'sonnet', 'opus', 'gpt', 'unknown'],
  TURNS = [8, 112, 34, 63, 3, 24, 71, 15, 46, 128, 5, 29, 88, 12, 55, 19],
  svg = (w, h, body) =>
    'data:image/svg+xml,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`,
    );
const LOGOS = {
  round: svg(96, 96, '<circle cx="48" cy="48" r="48" fill="#17306b"/>'),
  wide: svg(400, 80, '<rect width="400" height="80" fill="#111"/>'),
  tall: svg(40, 160, '<rect width="40" height="160" fill="#d8342a"/>'),
  white: svg(96, 96, '<path d="M4 48 92 8 68 88z" fill="#fff"/>'),
};
const crew = (n) => ({
  slots: n === 6 ? 8 : 16,
  delivered: 14,
  projects: {
    ...Object.fromEntries(
      Object.entries(LOGOS).map(([k, logo]) => [
        k,
        { name: 'Project ' + k, logo, colour: '#4c8dff' },
      ]),
    ),
    none: { name: 'Corner Shop', colour: '#e8565c' },
  },
  cards: [
    ...TURNS.slice(0, n).map((turns, i) => ({
      id: 'w' + i,
      room: 'work',
      model: MODELS[i % 5],
      project: ['round', 'wide', 'tall', 'white', 'none'][(i + ((i / 5) | 0)) % 5],
      turns,
      activity: 'run',
      title: 'Work ' + i,
    })),
    ...['ready', 'scheduled', 'mine', 'blocked'].flatMap((room, k) =>
      Array.from({ length: 2 }, (_, i) => ({
        id: room + i,
        room,
        model: MODELS[(i + k) % 5],
        project: 'none',
      })),
    ),
  ],
});
for (const width of [1280, 390])
  for (const n of [6, 16])
    test(`workshop ${n} at work ${width}: nobody touches, no text is covered, never higher than the queue`, async () =>
      withPage({ width }, async (p) => {
        await p.locator('#root').evaluate(
          (e, w) => {
            e.style.width = w + 'px';
          },
          width === 390 ? 336 : 882,
        );
        const state = crew(n);
        await show(p, { factory: 'queue', state });
        await p.locator('.house-plan').waitFor();
        const height = await p.locator('.house').evaluate((e) => e.offsetHeight);
        await show(p, { factory: 'workshop', state, onCard: () => {} });
        await p.locator('.shop').waitFor();
        await p.waitForTimeout(100);
        assert.ok((await p.locator('.shop').evaluate((e) => e.offsetHeight)) <= height);
        assert.ok(await fits(p));
        for (let shot = 0; shot < 6; shot++) {
          const bots = await painted(p),
            work = bots.filter((b) => b.work),
            words = await texts(p);
          assert.equal(work.length, n);
          work.forEach(
            (a, i) =>
              void work
                .slice(i + 1)
                .forEach((b) => void assert.ok(!touch(a, b), `${a.id} touches ${b.id}`)),
          );
          words.forEach(
            (w) => void bots.forEach((b) => void assert.ok(!touch(w, b), `${b.id} on « ${w.id} »`)),
          );
          words.forEach(
            (w, i) =>
              void words
                .slice(i + 1)
                .forEach((o) => void assert.ok(!touch(w, o), `« ${w.id} » on « ${o.id} »`)),
          );
          assert.ok(words.every((w) => w.z > 4));
          await p.waitForTimeout(170);
        }
        assert.deepEqual(
          await p
            .locator('.house-label')
            .evaluateAll((all) =>
              all.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent),
            ),
          [],
        );
        await p.evaluate(() => window.show({ ...window.props, big: true }));
        await p.waitForTimeout(100);
        await finger(p.locator('button.house-bot'));
        assert.ok(await fits(p));
      }));
test('workshop: one silhouette per model, and screens that pile up with the turns', async () =>
  withPage({}, async (p) => {
    const at = async (cards) => {
      await show(p, {
        factory: 'workshop',
        state: { cards: cards.map((c, i) => ({ id: 'c' + i, room: 'work', ...c })) },
        onCard: () => {},
      });
      await p.locator('.shop').waitFor();
      return p
        .locator('.plan-desk')
        .evaluateAll((all) =>
          all.map((e) => e.dataset.screens + (e.classList.contains('hot') ? ' red' : '')),
        );
    };
    assert.deepEqual(await at([0, 19, 20, 49, 50, 99, 100].map((turns) => ({ turns }))), [
      '1',
      '1',
      '2',
      '2',
      '3',
      '3',
      '3 red',
    ]);
    assert.equal(await p.locator('.w-tile').count(), 0, 'no black square without a project');
    assert.deepEqual(
      await at([{ turns: 0 }, { turns: 20 }, { turns: 50 }, { turns: 100 }, {}, { turns: 5 }]),
      ['1', '2', '3', '3 red', '1', '1'],
    );
    await at(MODELS.map((model) => ({ model, turns: 7, title: 'Card', activity: 'write' })));
    const bots = p.locator('.shop-bot');
    assert.deepEqual(await bots.evaluateAll((all) => all.map((e) => e.dataset.robot)), [
      'haiku',
      'sonnet',
      'opus',
      'gpt',
      'other',
    ]);
    assert.equal(
      new Set(
        await bots.evaluateAll((all) =>
          all.map((e) => [...e.querySelectorAll('path')].map((x) => x.getAttribute('d')).join()),
        ),
      ).size,
      5,
    );
    const noDetails = async () => {
      const values = await p
        .locator('.shop')
        .evaluate((root) =>
          [...root.querySelectorAll('.shop-name,.house-label,[title],[aria-label]')].flatMap(
            (e) => [
              e.matches('.shop-name,.house-label') ? e.textContent : '',
              e.getAttribute('title') || '',
              e.getAttribute('aria-label') || '',
            ],
          ),
        );
      assert.ok(
        values.every(
          (x) => !/\b(?:Haiku|Sonnet|Opus|GPT|Other(?! blocked)|\d+\s+turns?)\b/i.test(x),
        ),
        JSON.stringify(values),
      );
    };
    assert.equal(await bots.nth(2).getAttribute('title'), 'Card · at work');
    await noDetails();
    assert.equal(await p.locator('.shop-name').count(), 0);
    await p.evaluate(() => window.show({ ...window.props, big: true }));
    await noDetails();
    assert.equal(await p.locator('.shop-name').count(), 0);
    const state = {
      slots: 3,
      projects: { p: { name: 'Project Alpha' } },
      cards: [
        { id: 'project', room: 'work', project: 'p', model: 'opus', turns: 100, title: 'Card' },
        { id: 'empty', room: 'work', model: 'gpt', turns: 7, title: 'Card' },
      ],
    };
    await show(p, { factory: 'workshop', state, big: true, onCard: () => {} });
    await p.locator('.shop.big').waitFor();
    await noDetails();
    assert.deepEqual((await p.locator('.shop-name').allInnerTexts()).sort(), [
      'Project Alpha',
      'free',
    ]);
    const projectLabel = p.locator('.shop-name span', { hasText: 'Project Alpha' });
    assert.deepEqual(
      await projectLabel.evaluate((e) => [
        getComputedStyle(e).fontSize,
        getComputedStyle(e).fontWeight,
      ]),
      ['12px', '400'],
    );
    assert.equal(await p.locator('.shop-name.hot').count(), 0);
    await show(p, {
      factory: 'workshop',
      state: { ...state, slots: 0 },
      big: true,
      onCard: () => {},
    });
    await p.locator('.shop.big').waitFor();
    await noDetails();
    assert.deepEqual(await p.locator('.shop-name').allInnerTexts(), [
      'closes after this card',
      'closes after this card',
    ]);
    const act = async (activity) => {
      await at([{ activity }]);
      return p.locator('.shop-screen svg').first().innerHTML();
    };
    assert.equal(
      new Set([
        await act('write'),
        await act('run'),
        await act('read'),
        await act('browse'),
        await act('delegate'),
        await act('think'),
        await act('idle'),
      ]).size,
      7,
    );
  }));
test('workshop: any logo stays whole on the same square, on a ground where it shows', async () =>
  withPage({}, async (p) => {
    const keys = [...Object.keys(LOGOS), 'none', 'lost'],
      state = crew(6);
    state.projects.lost = { name: 'Lost', logo: 'data:image/png;base64,AAAA' };
    state.cards = keys.map((project) => ({ id: project, room: 'work', project }));
    await show(p, { factory: 'workshop', state });
    await p.waitForFunction(
      () =>
        [...document.querySelectorAll('.w-tile')].map((e) => e.dataset.ground).join() ===
        'light,light,dark,dark,none,grey',
    );
    assert.deepEqual(
      await p.locator('.w-tile').evaluateAll((all) =>
        all.map((e) => {
          const r = e.querySelector('rect').getBoundingClientRect(),
            i = e.querySelector('image');
          return [r.width, r.height, i && i.getAttribute('preserveAspectRatio')].join();
        }),
      ),
      [...keys.map((k) => (k === 'none' ? '30,30,' : '30,30,xMidYMid meet'))],
    );
    assert.equal(await p.locator('.w-letters').textContent(), 'CS');
  }));
test('workshop: robots, screens and belt keep moving under reduced motion; a delivery leaves by the belt', async () =>
  withPage({}, async (p) => {
    await p.evaluate((state) => {
      window.state = state;
      window.show({ factory: 'workshop', state, onCard: () => {} });
    }, crew(6));
    await p.locator('.shop').waitFor();
    await p.waitForTimeout(700);
    const loops = await p
      .locator('.shop :is(.w-hand,.w-head,.w-float,.shop-belt,.s-line,.s-scroll)')
      .evaluateAll((all) =>
        all
          .flatMap((e) => e.getAnimations())
          .map((a) => a.effect.getComputedTiming())
          .map((x) => [x.duration, x.iterations]),
      );
    assert.ok(loops.length > 15);
    assert.ok(
      loops.every(([ms, n]) => ms >= 400 && n === Infinity),
      JSON.stringify(loops),
    );
    await p.evaluate(() => {
      const s = window.state;
      s.cards = s.cards
        .filter((c) => c.id !== 'w0')
        .map((c) => (c.id === 'mine0' ? { ...c, room: 'work' } : c));
      s.done = ['w0'];
      window.show({ ...window.props, state: { ...s } });
    });
    const gone = p.locator('.house-leaver.delivered');
    await gone.waitFor();
    assert.equal(await p.locator('.house-bot.is-work.moving').count(), 1);
    const x = await gone.evaluate((e) => e.getBoundingClientRect().x);
    await p.waitForTimeout(1500);
    assert.ok((await gone.evaluate((e) => e.getBoundingClientRect().x)) - x > 100);
    await gone.waitFor({ state: 'detached', timeout: 7000 });
  }));

// The halo of a card that thinks: nothing without a measure, then more at each level, independent of the turns.
const haloCards = [
  {},
  { thinking: 1 },
  { thinking: 2 },
  { thinking: 3 },
  { thinking: 3, turns: 100 },
  { turns: 100 },
].map((c, i) => ({ id: 't' + i, room: 'work', title: 'Card ' + i, model: 'sonnet', ...c }));
const haloNames = (p) =>
  p
    .locator('.is-work')
    .evaluateAll((all) =>
      all
        .sort((a, b) => (a.dataset.key < b.dataset.key ? -1 : 1))
        .map((e) => e.getAttribute('aria-label')),
    );
const spoken = (light, normal, intense) =>
  ['', light, normal, intense, intense, ''].map((x, i) => `Card ${i} · at work` + (x && ' · ' + x));
for (const factory of ['forge', 'workshop'])
  for (const width of [1280, 390])
    test(`${factory} halo ${width}: stronger at each level, said aloud, only at work`, async () =>
      withPage({ width }, async (p) => {
        const state = {
          slots: 6,
          cards: [
            ...haloCards,
            ...['ready', 'scheduled', 'mine', 'blocked'].map((room) => ({
              id: room,
              room,
              title: room,
              thinking: 3,
            })),
          ],
        };
        await show(p, { factory, state, onCard: () => {} });
        await waitScene(p);
        if (staged(factory)) await waitForge(p);
        await p.waitForTimeout(500);
        assert.deepEqual(
          await haloNames(p),
          spoken('light thinking', 'normal thinking', 'intense thinking'),
        );
        assert.equal(
          await p
            .locator(':is(.is-ready,.is-scheduled,.is-mine,.is-blocked)[aria-label*="thinking"]')
            .count(),
          0,
        );
        const seen = [];
        for (let i = 0; i < 6; i++) {
          const e = p.locator(`[data-key="t${i}"]`);
          seen.push(
            factory === 'forge'
              ? await p.locator('canvas').evaluate((c, key) => {
                  const e = document.querySelector(`.forge-bot[data-key="${key}"]`),
                    x = e.offsetLeft * 2 - e.offsetWidth - 20,
                    y = (e.offsetTop - e.offsetHeight) * 2 - 30,
                    d = c
                      .getContext('2d')
                      .getImageData(x, y, e.offsetWidth * 2 + 40, e.offsetHeight * 2).data;
                  let n = 0;
                  for (let i = 0; i < d.length; i += 4)
                    if (Math.hypot(d[i] - 201, d[i + 1] - 178, d[i + 2] - 255) < 40) n++;
                  return n;
                }, 't' + i)
              : await e
                  .locator('.w-halo g path')
                  .evaluateAll((all) =>
                    all.reduce((n, x) => n + x.getAttribute('d').split('M').length - 1, 0),
                  ),
          );
        }
        assert.ok(
          seen[1] > seen[0] + 10 && seen[2] > seen[1] * 1.2 && seen[3] > seen[2] * 1.2,
          'levels ' + seen,
        );
        assert.ok(seen[4] > seen[2] * 0.8 && seen[5] < seen[1] / 2, 'with the turns ' + seen);
        await show(p, {
          factory,
          state,
          labels: {
            thinkingLight: 'réflexion légère',
            thinkingNormal: 'réflexion normale',
            thinkingIntense: 'réflexion intense',
          },
          onCard: () => {},
        });
        assert.deepEqual(
          await haloNames(p),
          spoken('réflexion légère', 'réflexion normale', 'réflexion intense'),
        );
        await show(p, { factory, state, capabilities: { thinking: false }, onCard: () => {} });
        assert.deepEqual(await haloNames(p), spoken('', '', ''));
        await show(p, { factory, state: { cards: [{ id: 'bare', room: 'work', thinking: 2 }] } });
        assert.equal(
          await p.locator('.is-work').getAttribute('aria-label'),
          'at work · normal thinking',
        );
      }));
// In the kitchens the hat says the thinking and the dish the turns: how many lit pixels stand over a head, or over its table.
const lit = (p, dx, w, top, bottom, min) =>
  p.locator('canvas').evaluate(
    (c, [dx, w, top, bottom, min]) =>
      [...document.querySelectorAll('.forge-bot.is-work')]
        .sort((a, b) => (a.dataset.key < b.dataset.key ? -1 : 1))
        .map((e) => {
          const x = parseFloat(e.style.left) * 2,
            y = (parseFloat(e.style.top) - 3) * 2,
            d = c
              .getContext('2d')
              .getImageData(x + dx * 2, y - top * 2, w * 2, (top - bottom) * 2).data;
          let n = 0;
          for (let i = 0; i < d.length; i += 4)
            if (Math.min(d[i], d[i + 1]) > min[0] && d[i] > min[1]) n++;
          return n;
        }),
    [dx, w, top, bottom, min],
  );
for (const factory of ['trattoria', 'bistrot'])
  test(`${factory}: the hat grows with the thinking, the dish with the turns, and neither is written`, async () =>
    withPage({}, async (p) => {
      // One row of cooks who face the same way and keep still, without a bubble.
      const at = async (cards) => {
        await show(p, { factory: 'queue' });
        await p.locator('.house-plan').waitFor();
        await show(p, {
          factory,
          state: {
            slots: 4,
            cards: cards.map((c, i) => ({
              id: 'k' + i,
              room: 'work',
              title: 'Card ' + i,
              model: 'sonnet',
              activity: 'idle',
              ...c,
            })),
          },
          onCard: () => {},
        });
        await waitForge(p);
        await p.waitForTimeout(500);
      };
      const grows = (n) =>
        assert.ok(
          n.every((v, i) => !i || v > n[i - 1] + 40),
          String(n),
        );
      await at([{}, { thinking: 1 }, { thinking: 2 }, { thinking: 3 }]);
      grows(await lit(p, -26, 34, 80, 45, [170, 190]));
      assert.deepEqual(
        await p
          .locator('.forge-bot')
          .evaluateAll((all) => all.map((e) => e.getAttribute('aria-label'))),
        [
          'Card 0 · at work',
          'Card 1 · at work · light thinking',
          'Card 2 · at work · normal thinking',
          'Card 3 · at work · intense thinking',
        ],
      );
      await at([5, 20, 99, 100].map((turns) => ({ turns })));
      grows(await lit(p, 8, 30, 55, 19, [30, 120]));
      assert.deepEqual(
        await p.locator('.forge-bot').evaluateAll((all) => all.map((e) => e.dataset.level)),
        ['0', '1', '2', '3'],
      );
      assert.doesNotMatch(
        await p.locator('.hsf > :not(style)').first().innerHTML(),
        />[^<]*(sonnet|turns|\b99\b)/i,
      );
      await at([0, 20, 50, 100].map((turns) => ({ turns })));
      assert.deepEqual(
        await p.locator('.forge-bot').evaluateAll((all) => all.map((e) => e.dataset.level)),
        ['0', '1', '2', '3'],
      );
    }));
test("the Forge's flames follow the turns", async () =>
  withPage({}, async (p) => {
    const state = {
      cards: [0, 20, 50, 100].map((turns, i) => ({ id: String(i), room: 'work', turns })),
    };
    await show(p, { factory: 'forge', state });
    await waitForge(p);
    assert.deepEqual(
      await p.locator('.forge-bot').evaluateAll((all) => all.map((e) => e.dataset.level)),
      ['0', '1', '2', '3'],
    );
    await show(p, { factory: 'forge', state, capabilities: { turns: false } });
    assert.deepEqual(
      await p.locator('.forge-bot').evaluateAll((all) => all.map((e) => e.dataset.level)),
      ['0', '0', '0', '0'],
    );
  }));
test('workshop: delivered capability hides the exit count', async () =>
  withPage({}, async (p) => {
    const state = { delivered: 12 };
    await show(p, { factory: 'workshop', state });
    assert.match(await p.locator('.label-exit').innerText(), /Done\s*12/);
    await show(p, { factory: 'workshop', state, capabilities: { delivered: false } });
    assert.match(await p.locator('.label-exit').innerText(), /Exit/);
    assert.doesNotMatch(await p.locator('.label-exit').innerText(), /12/);
  }));
test('queue: a thinking level changes nothing', async () =>
  withPage({}, async (p) => {
    const html = async (cards) => {
      await show(p, { factory: 'queue', state: { cards }, onCard: () => {} });
      await waitScene(p);
      await p.waitForTimeout(100);
      return p.locator('.hsf > :not(style)').first().innerHTML();
    };
    assert.equal(
      await html(haloCards),
      await html(haloCards.map(({ thinking, model, turns, ...c }) => c)),
    );
  }));
test('workshop: the halo moves slowly, without a flash, under reduced motion too', async () =>
  withPage({}, async (p) => {
    await show(p, { factory: 'workshop', state: { cards: haloCards } });
    await p.locator('.w-halo').first().waitFor();
    const loops = await p.locator('.w-halo g').evaluateAll((all) =>
      all
        .flatMap((e) => e.getAnimations())
        .map((a) => a.effect)
        .map((e) => [
          e.getComputedTiming().duration,
          e.getComputedTiming().iterations,
          ...e.getKeyframes().map((k) => Number(k.opacity)),
        ]),
    );
    assert.ok(loops.length >= 12);
    assert.ok(
      loops.every(
        ([ms, n, ...opacity]) => ms >= 4000 && n === Infinity && opacity.every((o) => o >= 0.4),
      ),
      JSON.stringify(loops[0]),
    );
  }));
