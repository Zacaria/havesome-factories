import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const source = await readFile(new URL('../dist/havesome-factories.js', import.meta.url), 'utf8');
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
test('built module exposes only its documented API and is paste-safe', async () => {
  const mod = await import('../dist/havesome-factories.js');
  assert.deepEqual(Object.keys(mod), ['HavesomeFactories']);
  const H = mod.HavesomeFactories;
  assert.equal(H.version, pkg.version);
  assert.deepEqual(
    H.factories.map(({ id, name }) => ({ id, name })),
    [
      { id: 'queue', name: 'Robot House' },
      { id: 'forge', name: 'Neo-Tokyo Rooftop' },
      { id: 'trattoria', name: 'Italian Kitchen' },
      { id: 'bistrot', name: 'French Kitchen' },
      { id: 'workshop', name: 'Robot Workshop' },
    ],
  );
  assert.deepEqual(
    H.factories.map(({ id, capabilities }) => ({ id, capabilities })),
    [
      { id: 'queue', capabilities: ['project', 'activity', 'about'] },
      { id: 'forge', capabilities: ['project', 'activity', 'about', 'model', 'turns', 'thinking'] },
      {
        id: 'trattoria',
        capabilities: ['project', 'activity', 'about', 'model', 'turns', 'thinking'],
      },
      {
        id: 'bistrot',
        capabilities: ['project', 'activity', 'about', 'model', 'turns', 'thinking'],
      },
      {
        id: 'workshop',
        capabilities: ['project', 'activity', 'about', 'model', 'turns', 'thinking', 'delivered'],
      },
    ],
  );
  const dir = await mkdtemp(join(tmpdir(), 'factories-test-'));
  try {
    const file = join(dir, 'pasted.mjs');
    await writeFile(
      file,
      `const h=1, css=2, Queue=3, px=4;\n${source}\nexport const hostValues=[h,css,Queue,px];`,
    );
    const pasted = await import(pathToFileURL(file));
    assert.deepEqual(pasted.hostValues, [1, 2, 3, 4]);
    assert.equal(pasted.HavesomeFactories.version, pkg.version);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
test('built source is readable, independent, and embeds exactly the sprites of the Forge and of both kitchens', async () => {
  const body = source.split('\n').slice(2).join('\n');
  for (const word of [
    /pilotage/i,
    /hermes/i,
    /kanban/i,
    /fetch\s*\(/,
    /XMLHttpRequest/,
    /WebSocket/,
    /localStorage/,
    /dangerouslySetInnerHTML/,
  ])
    assert.doesNotMatch(body, word);
  assert.match(body, /houseLayout/);
  assert.match(body, /forgeStage/);
  const sprites = [...source.matchAll(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g)].map((m) =>
    Buffer.from(m[1], 'base64'),
  );
  const names = (
    await readdir(new URL('../src/art/', import.meta.url), { recursive: true })
  ).filter((x) => x.endsWith('.webp'));
  assert.deepEqual(
    [/^[^/]+$/, /^trattoria\//, /^bistrot\//].map(
      (where) => names.filter((n) => where.test(n)).length,
    ),
    [8, 9, 9],
  );
  assert.equal(sprites.length, 26);
  const art = await Promise.all(
    names.map((n) => readFile(new URL(`../src/art/${n}`, import.meta.url))),
  );
  assert.deepEqual(
    sprites.map((b) => b.toString('base64')).sort(),
    art.map((b) => b.toString('base64')).sort(),
  );
});
