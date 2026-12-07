import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(check) {
  for (let i = 0; i < 100; i++) { if (await check()) return; await sleep(100); }
  throw Error('Automatic CDP discovery did not reach the expected state');
}
test('auto-connect starts before AGY and follows changed or temporarily invalid port files', { timeout: 40000 }, async () => {
  assert.ok(process.env.AGY_THEMES_EXE);
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'agy-themes-reconnect-'));
  let child;
  const probes = [0, 0];
  const servers = [0, 1].map(index => http.createServer((request, response) => {
    if (request.url === '/json/list') probes[index]++;
    response.writeHead(200, { 'Content-Type': 'application/json' }); response.end('[]');
  }));
  try {
    for (const server of servers) await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const appdata = path.join(root, 'roaming'), data = path.join(root, 'data');
    child = spawn(process.env.AGY_THEMES_EXE, ['serve', '--data', data, '--connect-antigravity'], {
      env: { ...process.env, APPDATA: appdata }, windowsHide: true, stdio: 'ignore',
    });
    await until(async () => { try { return JSON.parse(await fs.readFile(path.join(data, 'session.json'), 'utf8')).autoConnect === true; } catch { return false; } });
    assert.equal(child.exitCode, null, 'Daemon waits even when AGY has not started');
    const portFile = path.join(appdata, 'Antigravity', 'DevToolsActivePort');
    await fs.mkdir(path.dirname(portFile), { recursive: true });
    await fs.writeFile(portFile, `${servers[0].address().port}\n/browser/test-a`);
    await until(() => probes[0] > 0);
    await fs.writeFile(portFile, '0\n'); await sleep(3200);
    assert.equal(child.exitCode, null, 'Incomplete/restarting host does not terminate the daemon');
    await fs.writeFile(portFile, `${servers[1].address().port}\n/browser/test-b`);
    await until(() => probes[1] > 0);
  } finally {
    if (child && child.exitCode === null) { const exited = new Promise(resolve => child.once('exit', resolve)); child.kill(); await exited; }
    for (const server of servers) await new Promise(resolve => server.close(resolve));
    await fs.rm(root, { recursive: true, force: true });
  }
});
