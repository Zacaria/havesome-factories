import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { launch, runtime } from './page.js';
import { serve } from '../demo/serve.mjs';
import { uncomment } from '../demo/landing/page.mjs';

test('the landing page: every demonstration answers, what is copied works, old demo links still open', async () => {
  const server = await serve(0),
    url = 'http://127.0.0.1:' + server.address().port + '/',
    browser = await launch(),
    errors = [],
    bundle = await runtime(false),
    text = await readFile(new URL('../content/landing.md', import.meta.url), 'utf8');
  try {
    for (const width of [1280, 390]) {
      const context = await browser.newContext({
          viewport: { width, height: 900 },
          reducedMotion: 'reduce',
          permissions: ['clipboard-read', 'clipboard-write'],
        }),
        p = await context.newPage();
      p.on('pageerror', (e) => errors.push(String(e)));
      // The step 2 page takes React from esm.sh; the fonts are left out.
      await context.route(
        (u) => !u.href.startsWith(url),
        (route) =>
          /esm\.sh/.test(route.request().url())
            ? route.fulfill({
                contentType: 'text/javascript',
                headers: { 'access-control-allow-origin': '*' },
                body: /client/.test(route.request().url())
                  ? `export {createRoot} from '${url}runtime.js'`
                  : `export {React as default} from '${url}runtime.js'`,
              })
            : route.abort(),
      );
      await context.route(url + 'runtime.js', (route) =>
        route.fulfill({ contentType: 'text/javascript', body: bundle }),
      );
      await p.goto(url);
      await p.locator('#tower .forge-bot').first().waitFor();
      const go = (id) =>
        p.locator('#' + id).evaluate((el) => {
          document.documentElement.style.scrollBehavior = 'auto';
          el.scrollIntoView();
        });

      await go('scenes');
      await p.locator('#lift .forge-stage').waitFor();
      assert.deepEqual(
        await p
          .locator('#lift [role=tab]')
          .evaluateAll((all) => all.map((el) => el.lastChild.textContent)),
        ['Neo-Tokyo Rooftop', 'French Kitchen', 'Italian Kitchen', 'Robot Workshop', 'Robot House'],
      );
      await p
        .getByRole('tab', { name: /Robot House/ })
        .first()
        .click();
      await p.locator('#lift .house-plan').waitFor();
      assert.deepEqual(
        await p
          .locator('[data-scene]:visible')
          .evaluateAll((all) => all.map((el) => el.dataset.scene)),
        ['queue'],
      );
      await p.keyboard.press('Home');
      await p.locator('#lift .forge-stage').waitFor();

      await go('inputs');
      await p.locator('#bench .forge-bot.is-mine[data-key=b2]').waitFor();
      await p.getByLabel('room of b2').selectOption('blocked');
      await p.locator('#bench .forge-bot.is-blocked[data-key=b2]').waitFor();
      const field = p.locator('.fields').getByRole('button', { name: 'thinking' }),
        before = await field.getAttribute('aria-pressed');
      await field.click();
      assert.notEqual(await field.getAttribute('aria-pressed'), before);
      assert.equal(await p.getByLabel('thinking of a1').count(), before === 'true' ? 0 : 1);

      await go('capabilities');
      const board = p.locator('#board'),
        line = p.locator('#off code');
      await board.getByRole('tab', { name: 'Robot House' }).click();
      await board.locator('.house-plan').waitFor();
      assert.deepEqual(
        await board
          .getByRole('switch', { disabled: true })
          .evaluateAll((all) => all.map((el) => el.querySelector('b').textContent)),
        ['model', 'turns', 'thinking', 'delivered'],
      );
      await board.getByRole('tab', { name: 'Robot Workshop' }).click();
      await board.locator('.label-exit').waitFor();
      for (const one of await board.getByRole('switch', { checked: false }).all())
        await one.click();
      assert.match(await board.locator('.label-exit').innerText(), /Done\s*12/);
      await board.getByRole('switch', { name: /delivered/ }).click();
      assert.match(await board.locator('.label-exit').innerText(), /Exit/);
      assert.equal(
        await line.innerText(),
        '<Factory factory="workshop" state={state} capabilities={{ delivered: false }} />',
      );

      // Each copy button gives its block of the text, to the letter.
      const blocks = [
        ...uncomment(text).matchAll(/\((?:run|save)\)\n\n```\w+\n([\s\S]*?)```/g),
      ].map((m) => m[1]);
      assert.equal(await p.locator('.copy').count(), blocks.length);
      assert.ok(blocks.length >= 4);
      await go('install');
      await p.locator('#install summary').click();
      for (const [i, block] of blocks.entries()) {
        await p.locator('.copy').nth(i).click();
        await p.locator('.copy').nth(i).filter({ hasText: 'Copied' }).waitFor();
        assert.equal(await p.evaluate(() => navigator.clipboard.readText()), block);
      }
      const shown = p.frameLocator('.window iframe');
      await shown.locator('.forge-bot.is-work[aria-label*="Write the welcome email"]').waitFor();
      assert.equal(await shown.locator('.forge-bot').count(), 3);

      await go('contribute');
      await p.locator('#split .forge-stage').nth(1).waitFor();
      await p.getByLabel('Compare Neo-Tokyo Rooftop and Italian Kitchen').fill('20');
      assert.equal(
        await p.locator('#split > div').evaluate((el) => el.style.getPropertyValue('--cut')),
        '20%',
      );
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'overflow ' + width,
      );
      for (const href of await p
        .locator('a[href^="#"]')
        .evaluateAll((all) => all.map((a) => a.getAttribute('href'))))
        assert.equal(await p.locator(href).count(), 1, href);

      await p.goto(url + '?factory=forge&team=big');
      await p.waitForURL('**/playground/?factory=forge&team=big');
      await p.locator('.forge-bot.is-work').first().waitFor();
      assert.equal(await p.locator('.forge-bot.is-work').count(), 16);
      await context.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.close();
  }
});
