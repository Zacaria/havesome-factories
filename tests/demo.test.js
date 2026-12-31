import { test } from 'node:test';
import assert from 'node:assert/strict';
import { launch } from './page.js';
import { serve } from '../demo/serve.mjs';

// SHOTS=<folder> also saves a picture of each case.
test('the demo shows every factory, with and without the optional fields, at 1280 and 390 px', async () => {
  const server = await serve(0),
    url = 'http://127.0.0.1:' + server.address().port + '/playground',
    browser = await launch(),
    errors = [];
  try {
    for (const width of [1280, 390]) {
      const p = await browser.newPage({ viewport: { width, height: 900 } });
      p.on('pageerror', (e) => errors.push(String(e)));
      await p.goto(url + '/');
      await p.locator('.house-plan').waitFor();
      await p.evaluate(() => window.demo.pause());
      assert.deepEqual(
        await p
          .locator('#factory option')
          .evaluateAll((all) => all.map((o) => [o.value, o.textContent])),
        [
          ['queue', 'Robot House'],
          ['forge', 'Neo-Tokyo Rooftop'],
          ['trattoria', 'Italian Kitchen'],
          ['bistrot', 'French Kitchen'],
          ['workshop', 'Robot Workshop'],
        ],
      );
      assert.equal(await p.getByLabel('Model', { exact: true }).isDisabled(), true);
      await p.locator('#factory').selectOption('workshop');
      assert.match(await p.locator('.label-exit').innerText(), /Done\s*12/);
      await p.getByLabel('Delivered count').uncheck();
      assert.match(await p.locator('.label-exit').innerText(), /Exit/);
      assert.equal(new URL(p.url()).searchParams.get('hide'), 'delivered');
      await p.goBack();
      assert.equal(await p.getByLabel('Delivered count').isChecked(), true);
      assert.match(await p.locator('.label-exit').innerText(), /Done\s*12/);
      await p.locator('#factory').selectOption('queue');
      for (const [name, labels] of [
        ['Corner Shop', ['Visit the shop', 'Source code']],
        ['Night Bus', ['example.com/night-bus']],
        ['Paper Garden', ['Source code']],
        ['Private', []],
      ]) {
        const target = p.locator('button.house-bot[aria-label*="' + name + '"]').first();
        await target.hover();
        const bubble = p.locator('.about');
        await bubble.waitFor();
        assert.deepEqual(await bubble.locator('a').allTextContents(), labels);
        if (name === 'Private') assert.match(await bubble.innerText(), /Private/);
        await p.mouse.move(0, 0);
        await bubble.waitFor({ state: 'detached' });
      }
      for (const factory of ['queue', 'forge', 'trattoria', 'bistrot', 'workshop'])
        for (const fields of ['All fields', 'Only id and room']) {
          await p.locator('#factory').selectOption(factory);
          await p.getByRole('button', { name: fields }).click();
          const min = fields !== 'All fields',
            bots = p.locator('.house-bot.is-work, .forge-bot.is-work');
          await p
            .locator(['forge', 'trattoria', 'bistrot'].includes(factory) ? '.forge' : '.house')
            .waitFor();
          await p.waitForTimeout(600);
          const before = await p.locator('.live').innerText();
          for (let i = 0; i < 8; i++) {
            await p.getByRole('button', { name: 'Next step' }).click();
            assert.ok((await bots.count()) >= 5);
            assert.ok(
              await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
              `overflow ${factory} ${width}`,
            );
          }
          assert.equal(await p.locator('.live').innerText(), before, 'the story loops');
          assert.equal((await p.locator('button.house-bot, button.forge-bot').count()) > 0, !min);
          assert.equal(new URL(p.url()).searchParams.get('factory'), factory);
          if (process.env.SHOTS) {
            await p.waitForTimeout(6000);
            await p.screenshot({
              path: `${process.env.SHOTS}/${factory}-${min ? 'min' : 'all'}-${width}.png`,
              fullPage: true,
            });
          }
        }
      for (let i = 0; i < 12; i++) await p.goBack();
      await p.locator('.house').waitFor();
      await p.close();
    }
    const crowd = await browser.newPage({
      viewport: { width: 390, height: 900 },
      deviceScaleFactor: 2,
    });
    await crowd.goto(url + '/?factory=forge&team=big');
    await crowd.locator('.forge-bot.is-work').first().waitFor();
    assert.equal(await crowd.locator('.forge-bot.is-work').count(), 16);
    for (const name of ['Corner Shop', 'Night Bus', 'Paper Garden', 'Private'])
      assert.ok(await crowd.locator('.forge-bot[aria-label*="' + name + '"]').count(), name);
    await crowd.close();
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.close();
  }
});
