import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const workflow = readFileSync(
  new URL('../.github/workflows/pr-title.yml', import.meta.url),
  'utf8',
);
const script = workflow
  .split('        run: |\n')[1]
  .split('\n')
  .map((line) => line.slice(10))
  .join('\n');

function check(title) {
  return spawnSync('bash', ['-e', '-c', script], { env: { ...process.env, PR_TITLE: title } });
}

test('PR title accepts conventional titles and rejects malformed ones', () => {
  for (const title of [
    'feat(queue): show waiting cards',
    'fix!: remove the old API',
    'docs: explain setup',
  ]) {
    assert.equal(check(title).status, 0, title);
  }
  for (const title of [
    'Feat: uppercase',
    'feat(): empty scope',
    'feat(two words): bad scope',
    'feat: ',
    'feat:  ',
    'feat:no space',
    'plain title',
  ]) {
    assert.equal(check(title).status, 1, title);
  }
});

test('PR title is treated as data, not shell code', () => {
  const marker = join(tmpdir(), `pr-title-injection-${process.pid}`);
  const title = `fix: $(touch ${marker})`;
  assert.equal(check(title).status, 0);
  assert.equal(existsSync(marker), false);
});
