import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

let processHandle, directory, base, name;
const exe = process.env.AGY_THEMES_EXE;
assert.ok(exe, 'Set AGY_THEMES_EXE to the built binary');
before(async () => {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), 'agy-custom-themes-api-'));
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
  assert.equal((await fetch(base + 'settings', { method: 'POST', body: JSON.stringify({ ...settings, dim: 255 }) })).status, 400);
  for (const invalid of [{ gradient: 'url(evil)' }, { tint_start: 'red;' }, { tint_opacity: 99 }, { chat_surface: 'url(evil)' }, { chat_tint_start: 'red;' }, { chat_tint_end: '#xyzxyz' }, { chat_opacity: 101 }, { chat_blur: 41 }, { sidebar_blur: 41 }, { wallpaper_fps: 45 }, { wallpaper_fps: 1000 }, { ui_language: "xx" }, { pet_skin: '../private' }]) {
    assert.equal((await fetch(base + 'settings', { method: 'POST', body: JSON.stringify({ ...settings, ...invalid }) })).status, 400);
  }
  assert.equal((await fetch(base + 'settings', { method: 'POST', body: '{' })).status, 400);
  assert.equal((await fetch(base + 'media/%2e%2e%2fsettings.json')).status, 404);
  assert.equal((await fetch(base + 'upload/test.svg', { method: 'POST', body: '<svg/>' })).status, 400);
  assert.equal((await fetch(base + 'settings', { method: 'POST', body: 'x'.repeat(16385) })).status, 400);
});
test('preview is self-contained and does not fetch third-party resources', async () => {
  const html = await (await fetch(base)).text(); const js = await (await fetch(base + 'client.js')).text();
  assert.ok(html.includes('AGY Custom Themes')); assert.ok(js.includes('function AGYCustomThemes'));
  assert.equal(/https?:\/\//.test(html + js), false);
});
test('delete is capability protected, scoped to library files and preserves other settings', async () => {
  const current = (await (await fetch(base + 'state')).json()).settings;
  const uploaded = await (await fetch(base + 'upload/remove.mp4', { method: 'POST', body: 'remove only this generated test file' })).json();
  assert.equal((await fetch(base + 'delete/' + uploaded.name, { method: 'POST', headers: { Origin: 'https://example.com' } })).status, 403);
  assert.equal((await fetch(base + 'delete/%2e%2e%2fsettings.json', { method: 'POST' })).status, 404);
  assert.equal((await fetch(base + 'delete/' + uploaded.name)).status, 404);
  assert.equal((await fetch(base + 'delete/' + uploaded.name, { method: 'POST' })).status, 200);
  assert.deepEqual((await (await fetch(base + 'state')).json()).settings, current);
  assert.equal((await fetch(base + 'media/' + uploaded.name)).status, 404);
  assert.equal((await fetch(base + 'delete/' + name, { method: 'POST' })).status, 200);
  const after = (await (await fetch(base + 'state')).json()).settings;
  assert.deepEqual(after, { ...current, selected: null });
  assert.equal((await fetch(base + 'delete/' + name, { method: 'POST' })).status, 404);
  assert.equal(JSON.parse(await fs.readFile(path.join(directory, 'settings.json'), 'utf8')).selected, null);
});

test('host activity reports only a boolean or null and pet asset paths stay scoped', async()=>{
 const r=await fetch(base+'activity');assert.equal(r.status,200);const body=await r.json();assert.deepEqual(Object.keys(body),['active']);assert.ok(body.active===null||typeof body.active==='boolean');
 assert.equal((await fetch(base+'pets/not-installed.png')).status,404);
});
