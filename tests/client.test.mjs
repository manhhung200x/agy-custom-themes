import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function stop(child) {
  if (child && child.exitCode === null) {
    const exited = new Promise(resolve => child.once('exit', resolve)); child.kill(); await exited;
  }
}
test('real browser preview: upload, controls, visibility pause, restoration and cleanup', { timeout: 45000 }, async () => {
  const executable = process.env.HUNG_WALLPAPER_EXE;
  const browser = process.env.HUNG_BROWSER || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  assert.ok(executable, 'Set HUNG_WALLPAPER_EXE');
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'hung-wallpaper-browser-'));
  let server, edge, socket;
  try {
    const data = path.join(directory, 'app');
    server = spawn(executable, ['serve', '--data', data], { windowsHide: true, stdio: 'ignore' });
    let base;
    for (let i = 0; i < 100; i++) {
      try { base = JSON.parse(await fs.readFile(path.join(data, 'session.json'), 'utf8')).base; break; }
      catch { await sleep(50); }
    }
    assert.ok(base);
    const profile = path.join(directory, 'browser');
    edge = spawn(browser, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
    let port;
    for (let i = 0; i < 150; i++) {
      try { port = (await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split(/\r?\n/)[0]; break; }
      catch { await sleep(50); }
    }
    assert.ok(port, 'Isolated headless browser opened');
    const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const page = pages.find(p => p.type === 'page'); assert.ok(page);
    socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    let id = 0; const pending = new Map();
    socket.onmessage = event => {
      const result = JSON.parse(event.data); const handler = pending.get(result.id);
      if (handler) { pending.delete(result.id); result.error ? handler.reject(Error(result.error.message)) : handler.resolve(result.result); }
    };
    const call = (method, params = {}) => new Promise((resolve, reject) => {
      const next = ++id;
      const timeout = setTimeout(() => { pending.delete(next); reject(Error('CDP timeout: ' + method)); }, 5000);
      pending.set(next, { resolve: value => { clearTimeout(timeout); resolve(value); }, reject: error => { clearTimeout(timeout); reject(error); } });
      socket.send(JSON.stringify({ id: next, method, params }));
    });
    const evaluate = async expression => {
      const result = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw Error(JSON.stringify(result.exceptionDetails));
      return result.result.value;
    };
    await call('Page.navigate', { url: base });
    for (let i = 0; i < 100; i++) {
      if (await evaluate("!!document.querySelector('#hung-wallpaper-panel select option')")) break;
      await sleep(50);
    }
    assert.equal(await evaluate('document.title'), 'redRum-wallpaper');
    assert.equal(await evaluate("document.querySelectorAll('#hung-wallpaper-launch').length"), 1);
    await evaluate("document.querySelector('#hung-wallpaper-launch').click()");
    assert.equal(await evaluate("document.querySelector('#hung-wallpaper-panel').hidden"), false);
    // Generated test imagery, not any user's wallpaper assets.
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZ1sAAAAASUVORK5CYII=', 'base64');
    const file = process.env.HUNG_TEST_VIDEO ? await fs.readFile(process.env.HUNG_TEST_VIDEO) : png;
    const upload = await fetch(base + 'upload/' + (process.env.HUNG_TEST_VIDEO ? 'generated.mp4' : 'generated.png'), { method: 'POST', body: file });
    assert.equal(upload.status, 200); const name = (await upload.json()).name;
    // A visible-state event refreshes the library from the local backend.
    await evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await sleep(200);
    await evaluate(`(()=>{const s=document.querySelector('#hung-wallpaper-panel select');s.value=${JSON.stringify(name)};s.dispatchEvent(new Event('change'));})()`);
    await sleep(500);
    const settings = (await (await fetch(base + 'state')).json()).settings;
    assert.equal(settings.selected, name);
    assert.equal(await evaluate("document.querySelectorAll('[data-hung-wallpaper-layer]').length"), 1);
    if (process.env.HUNG_TEST_VIDEO) {
      for (let i = 0; i < 30; i++) { if (await evaluate("document.querySelector('video')?.readyState >= 2")) break; await sleep(100); }
      assert.equal(await evaluate("document.querySelector('video').readyState >= 2"), true);
      await evaluate("window.testHidden=true;Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.testHidden});document.dispatchEvent(new Event('visibilitychange'))");
      assert.equal(await evaluate("document.querySelector('video').paused"), true);
      await evaluate("window.testHidden=false;document.dispatchEvent(new Event('visibilitychange'))"); await sleep(150);
      assert.equal(await evaluate("document.querySelector('video').paused"), false);
    }
    await evaluate("(()=>{const d=document.querySelector('input[type=range]');d.value=65;d.dispatchEvent(new Event('input'));})()");
    await sleep(250);
    assert.equal((await (await fetch(base + 'state')).json()).settings.dim, 65);
    // Removing the host root's media layer exercises event-driven recovery.
    await evaluate("document.querySelector('[data-hung-wallpaper-layer]').remove()"); await sleep(100);
    assert.equal(await evaluate("document.querySelectorAll('[data-hung-wallpaper-layer]').length"), 1);
    await evaluate(`HungWallpaper(${JSON.stringify(base)},'#preview')`); await sleep(150);
    assert.equal(await evaluate("document.querySelectorAll('#hung-wallpaper-launch').length"), 1);
    await evaluate("window.__hungWallpaper.destroy()");
    assert.equal(await evaluate("document.querySelectorAll('#hung-wallpaper-launch,[data-hung-wallpaper-layer]').length"), 0);
    await call('Browser.close');
  } finally {
    socket?.close(); await stop(edge); await stop(server);
    await fs.rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
});
