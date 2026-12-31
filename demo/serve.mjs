// The site, landing page and playground: `node demo/serve.mjs` serves them, `node demo/serve.mjs <folder>` writes them as a static site.
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { build } from 'esbuild';
import { example, page } from './landing/page.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));

async function bundle(entry) {
  const { outputFiles } = await build({
    entryPoints: [resolve(here, entry)],
    bundle: true,
    write: false,
    minify: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    external: ['./havesome-factories.js', '../havesome-factories.js'],
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  return outputFiles[0].contents;
}

async function files() {
  return {
    'index.html': await page(),
    'landing.js': await bundle('landing/landing.jsx'),
    'example.html': await example(),
    'playground/index.html': await readFile(resolve(here, 'playground/index.html')),
    'playground/demo.js': await bundle('playground/demo.js'),
    'havesome-factories.js': await readFile(resolve(here, '../dist/havesome-factories.js')),
  };
}

export async function serve(port = 4173) {
  const site = await files();
  const server = createServer((req, res) => {
    const name = new URL(req.url, 'http://localhost').pathname
      .slice(1)
      .replace(/(^|\/)$/, '$1index.html');
    if (!Object.hasOwn(site, name)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': `text/${name.endsWith('.js') ? 'javascript' : 'html'}; charset=utf-8`,
      'Cache-Control': 'no-store',
    });
    res.end(site[name]);
  });
  await new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', ok);
  });
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const folder = process.argv[2];
  if (folder) {
    for (const [name, body] of Object.entries(await files())) {
      await mkdir(dirname(join(folder, name)), { recursive: true });
      await writeFile(join(folder, name), body);
    }
  } else console.log(`Demo: http://127.0.0.1:${(await serve()).address().port}/`);
}
