import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

let processHandle, directory, base, name;
const exe = process.env.HUNG_WALLPAPER_EXE;
assert.ok(exe, 'Set HUNG_WALLPAPER_EXE to the built binary');
before(async () => {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), 'hung-wallpaper-api-'));
  processHandle = spawn(exe, ['serve', '--data', directory], { windowsHide: true, stdio: 'ignore' });
  for (let i = 0; i < 100; i++) {
    try { base = JSON.parse(await fs.readFile(path.join(directory, 'session.json'), 'utf8')).base; break; }
    catch { await new Promise(r => setTimeout(r, 50)); }
  }
  assert.ok(base, 'Server started and wrote private session metadata');
});
after(async () => {
  if (processHandle && processHandle.exitCode === null) {
    const exited = new Promise(resolve => processHandle.once('exit', resolve));
    processHandle.kill(); await exited;
  }
  if (directory) await fs.rm(directory, { recursive: true, force: true });
});
test('unguessable session route and loopback origin enforcement', async () => {
  assert.equal((await fetch(new URL('/', base))).status, 404);
  assert.equal((await fetch(base + 'state', { headers: { Origin: 'https://example.com' } })).status, 403);
  const response = await fetch(base + 'state', { headers: { Origin: 'https://127.0.0.1:12345' } });
  assert.equal(response.status, 200); assert.equal(response.headers.get('access-control-allow-origin'), 'https://127.0.0.1:12345');
});
test('upload streams to the private library and range reads preserve bytes', async () => {
  const bytes = Buffer.from('0123456789');
  const uploaded = await fetch(base + 'upload/test.mp4', { method: 'POST', body: bytes });
  assert.equal(uploaded.status, 200); name = (await uploaded.json()).name;
  const response = await fetch(base + 'media/' + name, { headers: { Range: 'bytes=3-6' } });
  assert.equal(response.status, 206); assert.equal(response.headers.get('content-range'), 'bytes 3-6/10');
  assert.equal(await response.text(), '3456');
  const suffix = await fetch(base + 'media/' + name, { headers: { Range: 'bytes=-2' } });
  assert.equal(await suffix.text(), '89');
  const invalid = await fetch(base + 'media/' + name, { headers: { Range: 'bytes=99-' } });
  assert.equal(invalid.status, 416);
});
test('settings persist and malformed settings, traversal and unsupported media are rejected', async () => {
  const defaults = (await (await fetch(base + 'state')).json()).settings;
  const settings = { ...defaults, enabled: false, dim: 70, fit: 'contain', selected: name };
  const saved = await fetch(base + 'settings', { method: 'POST', body: JSON.stringify(settings) });
  assert.equal(saved.status, 200);
  assert.deepEqual((await (await fetch(base + 'state')).json()).settings, settings);
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(directory, 'settings.json'), 'utf8')), settings);
  const beforeRepeat = (await fs.stat(path.join(directory, 'settings.json'))).mtimeMs;
  await fetch(base + 'settings', { method: 'POST', body: JSON.stringify(settings) });
  assert.equal((await fs.stat(path.join(directory, 'settings.json'))).mtimeMs, beforeRepeat);
  assert.equal((await fetch(base + 'settings', { method: 'POST', body: JSON.stringify({ ...settings, dim: 255 }) })).status, 400);
  for (const invalid of [{ gradient: 'url(evil)' }, { tint_start: 'red;' }, { tint_opacity: 99 }]) {
    assert.equal((await fetch(base + 'settings', { method: 'POST', body: JSON.stringify({ ...settings, ...invalid }) })).status, 400);
  }
  assert.equal((await fetch(base + 'settings', { method: 'POST', body: '{' })).status, 400);
  assert.equal((await fetch(base + 'media/%2e%2e%2fsettings.json')).status, 404);
  assert.equal((await fetch(base + 'upload/test.svg', { method: 'POST', body: '<svg/>' })).status, 400);
  assert.equal((await fetch(base + 'settings', { method: 'POST', body: 'x'.repeat(16385) })).status, 400);
});
test('duplicate uploads reuse exact bytes even with renamed files or concurrent requests', async () => {
  const before = (await (await fetch(base + 'state')).json()).library.length;
  const duplicate = await (await fetch(base + 'upload/renamed.mp4', { method: 'POST', body: '0123456789' })).json();
  assert.equal(duplicate.name, name); assert.equal(duplicate.duplicate, true);
  const renamedExtension = await (await fetch(base + 'upload/renamed.webm', { method: 'POST', body: '0123456789' })).json();
  assert.equal(renamedExtension.name, name);
  const bodies = await Promise.all([1,2,3].map(i => fetch(base + 'upload/race' + i + '.mp4', { method: 'POST', body: 'new unique bytes for concurrency' }).then(r => r.json())));
  assert.equal(new Set(bodies.map(b => b.name)).size, 1);
  assert.equal(bodies.filter(b => !b.duplicate).length, 1);
  assert.equal((await (await fetch(base + 'state')).json()).library.length, before + 1);
  const different = await (await fetch(base + 'upload/test.mp4', { method: 'POST', body: '9876543210' })).json();
  assert.notEqual(different.name, name); assert.equal(different.duplicate, false);
  const large = Buffer.alloc(150000, 0x61);
  const first = await (await fetch(base + 'upload/large.mp4', { method: 'POST', body: large })).json();
  const repeated = await (await fetch(base + 'upload/other.mp4', { method: 'POST', body: large })).json();
  assert.equal(first.name, repeated.name);
  large[131073] = 0x62;
  const changed = await (await fetch(base + 'upload/large.mp4', { method: 'POST', body: large })).json();
  assert.notEqual(first.name, changed.name);
});
test('preview is self-contained and does not fetch third-party resources', async () => {
  const html = await (await fetch(base)).text(); const js = await (await fetch(base + 'client.js')).text();
  assert.ok(html.includes('redRum-wallpaper')); assert.ok(js.includes('function HungWallpaper'));
  assert.equal(/https?:\/\//.test(html + js), false);
});
