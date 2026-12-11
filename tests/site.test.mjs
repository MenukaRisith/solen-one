import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';

test('the published page resolves its links, assets, and interactive choices under the repository path', async () => {
  const html = await readFile('dist/index.html', 'utf8');
  const ids = new Set(Array.from(html.matchAll(/\bid="([^"]+)"/g), match => match[1]));
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(id), 'Missing section ' + id);
  const paths = Array.from(html.matchAll(/(?:src|href|srcset)="(\/[^"]+)"/g), match => match[1]);
  assert.ok(paths.length > 5);
  for (const path of paths) {
    assert.ok(path.startsWith('/solen-one/'), 'Incorrect base for ' + path);
    assert.ok((await stat(join('dist', path.slice('/solen-one/'.length)))).isFile(), 'Missing ' + path);
  }
  for (const name of ['lens', 'finish']) {
    const controls = [...html.matchAll(new RegExp('<input[^>]+name="' + name + '"[^>]*>', 'g'))];
    assert.equal(controls.length, 3);
    assert.equal(controls.filter(([input]) => /\bchecked\b/.test(input)).length, 1);
  }
  for (const mm of ['24', '48', '72']) assert.ok(html.includes('data-mm="' + mm + '"'));
});
