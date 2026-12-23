import { test } from 'node:test';
import assert from 'node:assert/strict';
import { launch } from './page.js';
import { serve } from '../demo/serve.mjs';

// SHOTS=<folder> also saves a picture of each case.
test('the demo shows every factory, with and without the optional fields, at 1280 and 390 px', async () => {
  const server = await serve(0), url = 'http://127.0.0.1:' + server.address().port, browser = await launch(), errors = [];
  try {
    for (const width of [1280,390]) {
      const p = await browser.newPage({viewport:{width,height:900}}); p.on('pageerror',e => errors.push(String(e)));
      await p.goto(url); await p.locator('.house-plan').waitFor(); await p.evaluate(() => window.demo.pause());
      for (const factory of ['queue','forge','workshop']) for (const fields of ['All fields','Only id and room']) {
        await p.locator('#factory').selectOption(factory); await p.getByRole('button',{name:fields}).click();
        const min = fields !== 'All fields', bots = p.locator('.house-bot.is-work, .forge-bot.is-work');
        await p.locator(factory === 'forge' ? '.forge' : '.house').waitFor(); await p.waitForTimeout(600);
        const before = await p.locator('.live').innerText();
        for (let i = 0; i < 8; i++) { await p.getByRole('button',{name:'Next step'}).click(); assert.ok(await bots.count() >= 5); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),`overflow ${factory} ${width}`); }
        assert.equal(await p.locator('.live').innerText(),before,'the story loops');
        assert.equal(await p.locator('button.house-bot, button.forge-bot').count() > 0,!min);
        assert.equal(new URL(p.url()).searchParams.get('factory'),factory);
        if (process.env.SHOTS) { await p.waitForTimeout(6000); await p.screenshot({path:`${process.env.SHOTS}/${factory}-${min ? 'min' : 'all'}-${width}.png`,fullPage:true}); }
      }
      for (let i = 0; i < 6; i++) await p.goBack();
      await p.locator('.house').waitFor(); await p.close();
    }
    const crowd = await browser.newPage({viewport:{width:390,height:900},deviceScaleFactor:2}); await crowd.goto(url+'/?factory=forge&team=big'); await crowd.locator('.forge-bot.is-work').first().waitFor(); assert.equal(await crowd.locator('.forge-bot.is-work').count(),16); await crowd.close();
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); server.close(); }
});
