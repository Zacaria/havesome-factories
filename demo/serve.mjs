import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { build } from 'esbuild';

const here = fileURLToPath(new URL('.', import.meta.url));

export async function serve(port = 4173) {
  const bundle = await build({
    entryPoints: [resolve(here, 'demo.js')], bundle: true, write: false,
    format: 'esm', platform: 'browser', target: 'es2022',
    external: ['/havesome-factories.js'],
    define: { 'process.env.NODE_ENV': '"production"' }
  });
  const html = await readFile(resolve(here, 'index.html'));
  const factory = await readFile(resolve(here, '../dist/havesome-factories.js'));
  const routes = new Map([
    ['/', ['text/html; charset=utf-8', html]],
    ['/demo.js', ['text/javascript; charset=utf-8', bundle.outputFiles[0].contents]],
    ['/havesome-factories.js', ['text/javascript; charset=utf-8', factory]]
  ]);
  const server = createServer((req, res) => {
    const route = routes.get(new URL(req.url, 'http://localhost').pathname);
    if (!route) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': route[0], 'Cache-Control': 'no-store' });
    res.end(route[1]);
  });
  await new Promise((ok, fail) => { server.once('error', fail); server.listen(port, '127.0.0.1', ok); });
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = await serve();
  console.log(`Demo: http://127.0.0.1:${server.address().port}/`);
}
