import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { launch, runtime } from './page.js';

test('the README HTML runs as written without other requests', async () => {
  const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8'),
    html = readme.match(/```html\n([\s\S]*?)```/)[1],
    bundle = await runtime(false),
    factory = await readFile(new URL('../dist/havesome-factories.js', import.meta.url), 'utf8');
  const browser = await launch(),
    page = await browser.newPage(),
    errors = [],
    unexpected = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  const files = {
    'http://readme.test/': [html, 'text/html'],
    'http://readme.test/runtime.js': [bundle, 'text/javascript'],
    'http://readme.test/havesome-factories.js': [factory, 'text/javascript'],
    'https://esm.sh/react@19': [
      "export {React as default} from 'http://readme.test/runtime.js';",
      'text/javascript',
    ],
    'https://esm.sh/react-dom@19/client': [
      "export {createRoot} from 'http://readme.test/runtime.js';",
      'text/javascript',
    ],
  };
  try {
    await page.route('**/*', (route) => {
      const url = route.request().url(),
        file = files[url];
      if (!file) {
        unexpected.push(url);
        return route.abort();
      }
      return route.fulfill({
        status: 200,
        contentType: file[1],
        headers: { 'access-control-allow-origin': '*' },
        body: file[0],
      });
    });
    await page.goto('http://readme.test/');
    await page.locator('.forge-stage canvas').waitFor();
    assert.equal(await page.locator('.forge-bot').count(), 3);
    assert.equal(
      await page.locator('.forge-bot.is-work[aria-label*="Write the welcome email"]').count(),
      1,
    );
    assert.deepEqual(errors, []);
    assert.deepEqual(unexpected, []);
  } finally {
    await browser.close();
  }
});
