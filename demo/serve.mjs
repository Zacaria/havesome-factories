// The demo: `node demo/serve.mjs` serves it, `node demo/serve.mjs <folder>` writes it as a static site.
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { build } from 'esbuild';

const here = fileURLToPath(new URL('.', import.meta.url));

async function bundle(entry) {
  const { outputFiles } = await build({
    entryPoints: [resolve(here, entry)], bundle: true, write: false, minify: true,
    format: 'esm', platform: 'browser', target: 'es2022',
    external: ['./havesome-factories.js', '../../havesome-factories.js'],
    define: { 'process.env.NODE_ENV': '"production"' }
  });
  return outputFiles[0].contents;
}

async function files() {
  const site = {
    'index.html': await readFile(resolve(here, 'index.html')),
    'demo.js': await bundle('demo.js'),
    'havesome-factories.js': await readFile(resolve(here, '../dist/havesome-factories.js'))
  };
  // Three first views to choose from; the folder goes away once the landing page is built.
  for (const n of [1, 2, 3]) {
    site[`directions/${n}/index.html`] = await readFile(resolve(here, `directions/${n}.html`));
    site[`directions/${n}/index.js`] = await bundle(`directions/${n}.jsx`);
  }
  return site;
}

export async function serve(port = 4173) {
  const site = await files();
  const server = createServer((req, res) => {
    const name = new URL(req.url, 'http://localhost').pathname.slice(1).replace(/(^|\/)$/, '$1index.html');
    if (!Object.hasOwn(site, name)) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': `text/${name.endsWith('.js') ? 'javascript' : 'html'}; charset=utf-8`, 'Cache-Control': 'no-store' });
    res.end(site[name]);
  });
  await new Promise((ok, fail) => { server.once('error', fail); server.listen(port, '127.0.0.1', ok); });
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
