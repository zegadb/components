// tools/pack.mjs packs what a host vendors. The share-alike body layers pack as their
// own tarball, the same bytes every time, holding only their files and their licence.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const PACK = join(ROOT, 'tools', 'pack.mjs');
const pack = (dest, ...args) => JSON.parse(execFileSync(process.execPath, [PACK, dest, ...args], { cwd: ROOT, encoding: 'utf8' }));

test('body-za packs as its own tarball: reproducible, only the share-alike files and their licence', async () => {
  await mkdir(join(ROOT, '.tmp'), { recursive: true });
  const dir = await mkdtemp(join(ROOT, '.tmp', 'pack-'));
  try {
    const [a, b] = [pack(join(dir, 'a'), 'body-za'), pack(join(dir, 'b'), 'body-za')];
    assert.equal(a.package, '@zegadb/components-body-za');
    assert.deepEqual(a, b, 'packing twice gives the same manifest');
    const [x, y] = await Promise.all([readFile(join(dir, 'a', a.file)), readFile(join(dir, 'b', b.file))]);
    assert.ok(x.equals(y), 'and the same bytes');
    const files = execFileSync('tar', ['tzf', join(dir, 'a', a.file)], { encoding: 'utf8' }).trim().split('\n').sort();
    const glbs = ['muscles', 'nerves'].flatMap((l) => ['boy', 'girl', 'man', 'woman'].map((b) => `package/assets/${l}/${b}.glb`));
    assert.deepEqual(files, ['package/LICENSE', 'package/NOTICE', ...glbs, 'package/package.json'].sort());
    const manifest = JSON.parse(execFileSync('tar', ['xzOf', join(dir, 'a', a.file), 'package/package.json'], { encoding: 'utf8' }));
    assert.equal(manifest.license, 'CC-BY-SA-4.0 AND CC-BY-SA-2.1-JP AND CC-BY-4.0');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('pack.mjs refuses a package it does not know', () => {
  const r = spawnSync(process.execPath, [PACK, join(ROOT, '.tmp', 'never'), 'body-zz'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /unknown package "body-zz".*body-za/);
});
