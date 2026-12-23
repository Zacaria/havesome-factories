// The demo: `node demo/serve.mjs` serves it, `node demo/serve.mjs <folder>` writes it as a static site.
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';

const here = fileURLToPath(new URL('.', import.meta.url));

async function files() {
  const bundle = await build({
    entryPoints: [resolve(here, 'demo.js')], bundle: true, write: false,
    format: 'esm', platform: 'browser', target: 'es2022',
    external: ['./havesome-factories.js'],
    define: { 'process.env.NODE_ENV': '"production"' }
  });
  return {
    'index.html': await readFile(resolve(here, 'index.html')),
    'demo.js': bundle.outputFiles[0].contents,
    'havesome-factories.js': await readFile(resolve(here, '../dist/havesome-factories.js'))
  };
}

export async function serve(port = 4173) {
  const site = await files();
  const server = createServer((req, res) => {
    const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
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
    await mkdir(folder, { recursive: true });
    for (const [name, body] of Object.entries(await files())) await writeFile(join(folder, name), body);
  } else console.log(`Demo: http://127.0.0.1:${(await serve()).address().port}/`);
}
