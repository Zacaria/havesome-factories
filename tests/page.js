import { chromium } from 'playwright';
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const bundles = new Map();
export async function runtime(compat) {
  const key = compat ? 'preact' : 'react';
  if (!bundles.has(key))
    bundles.set(
      key,
      build({
        stdin: {
          contents: compat
            ? "import * as React from 'preact/compat'; import {createRoot} from 'preact/compat/client'; import {flushSync} from 'preact/compat'; export {React,createRoot,flushSync};"
            : "import * as React from 'react'; import {createRoot} from 'react-dom/client'; import {flushSync} from 'react-dom'; export {React,createRoot,flushSync};",
          resolveDir: process.cwd(),
        },
        bundle: true,
        write: false,
        format: 'esm',
        platform: 'browser',
      }).then((r) => r.outputFiles[0].text),
    );
  return bundles.get(key);
}
export const launch = () =>
  chromium.launch({
    ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}),
    args: ['--no-sandbox'],
  });
export async function open(
  browser,
  { width = 1280, touch = false, compat = false, shadow = false, failImages = false } = {},
) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    reducedMotion: 'reduce',
    hasTouch: touch,
  });
  const page = await context.newPage(),
    errors = [],
    unexpected = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', (e) => errors.push(e.stack || String(e)));
  if (failImages)
    await page.addInitScript(() => {
      window.RealImage = window.Image;
      window.Image = class {
        set src(_) {
          queueMicrotask(() => this.onerror?.(new Event('error')));
        }
      };
    });
  const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important}}</style><div id="root"></div><script type="module" src="/entry.js"></script>`;
  const entry = `import {React,createRoot,flushSync} from '/runtime.js'; import {HavesomeFactories as H} from '/factory.js';
const host=document.querySelector('#root'); const target=${shadow} ? host.attachShadow({mode:'open'}) : host; const mount=document.createElement('div'); target.append(mount); const root=createRoot(mount), Factory=H.withReact(React); window.calls=[]; window.errors=[]; window.show=(props={})=>{window.props=props; flushSync(()=>root.render(React.createElement(Factory,props)));}; window.ready=true;`;
  const files = {
    '/': html,
    '/entry.js': entry,
    '/runtime.js': await runtime(compat),
    '/factory.js': await readFile(
      new URL('../dist/havesome-factories.js', import.meta.url),
      'utf8',
    ),
  };
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    const body = url.origin === 'http://factory.test' && files[url.pathname];
    if (body === undefined || body === false) {
      unexpected.push(route.request().url());
      return route.abort();
    }
    return route.fulfill({
      status: 200,
      contentType: url.pathname === '/' ? 'text/html' : 'text/javascript',
      body,
    });
  });
  await page.goto('http://factory.test/');
  await page.waitForFunction(() => window.ready);
  page.finish = async () => {
    await context.close();
    assert.deepEqual(errors, [], 'page errors');
    assert.deepEqual(unexpected, [], 'unexpected network requests');
  };
  return page;
}
export const show = (p, props) => {
  const callbacks = Object.keys(props).filter((k) => typeof props[k] === 'function');
  const values = Object.fromEntries(
    Object.entries(props).filter(([, v]) => typeof v !== 'function'),
  );
  return p.evaluate(
    ({ values, callbacks }) => {
      for (const key of callbacks) values[key] = (...args) => window.calls.push({ key, args });
      window.show(values);
    },
    { values, callbacks },
  );
};
export const fixture = () => ({
  slots: 12,
  later: 3,
  projects: Object.fromEntries(
    Array.from({ length: 4 }, (_, i) => [
      'p' + i,
      { name: 'Project ' + i, colour: ['#e8565c', '#38aadd', '#44bb66', '#eeaa44'][i] },
    ]),
  ),
  cards: [
    ...Array.from({ length: 7 }, (_, i) => ({
      id: 'w' + i,
      room: 'work',
      title: 'Work ' + i,
      project: 'p' + (i % 4),
      activity: 'write',
    })),
    ...Array.from({ length: 2 }, (_, i) => ({
      id: 'r' + i,
      room: 'ready',
      title: 'Ready ' + i,
      project: 'p' + (i % 4),
    })),
    ...Array.from({ length: 2 }, (_, i) => ({
      id: 'm' + i,
      room: 'mine',
      title: 'Mine ' + i,
      project: 'p' + (i % 4),
    })),
    { id: 'b0', room: 'blocked', title: 'Blocked', project: 'p0' },
    ...Array.from({ length: 6 }, (_, i) => ({
      id: 's' + i,
      room: 'scheduled',
      title: 'Scheduled ' + i,
    })),
  ],
});
