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
    assert.equal(await evaluate("document.querySelector('#hung-wallpaper-panel').hidden"), false);
    await evaluate("document.querySelector('#hung-wallpaper-launch').click();document.querySelector('#hung-wallpaper-launch').click()");
    assert.equal(await evaluate("(()=>{const a=document.querySelector('#preview').getBoundingClientRect(),b=document.querySelector('#redrum-controls').getBoundingClientRect();return a.right<=b.left+1})()"), true);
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
    await evaluate("(()=>{const p=document.querySelector('#hung-wallpaper-panel');const g=p.querySelector('[aria-label=\"Kiểu gradient\"]');g.value='radial';g.dispatchEvent(new Event('change'));const c=p.querySelector('[aria-label=\"Màu đầu\"]');c.value='#702c43';c.dispatchEvent(new Event('input'));})()");
    await sleep(250);
    assert.equal((await (await fetch(base + 'state')).json()).settings.gradient, 'radial');
    assert.equal((await (await fetch(base + 'state')).json()).settings.tint_start, '#702c43');
    assert.equal(await evaluate("document.querySelector('[data-hw-shade]').style.backgroundImage.includes('radial-gradient')"), true);
    assert.equal(await evaluate("document.body.textContent.includes('Lưu trên máy · Video tạm dừng khi cửa sổ ẩn')"), false);
    const beforePreview = (await (await fetch(base + 'state')).json()).library.length;
    const previewFile = process.env.HUNG_TEST_VIDEO ? 'candidate.mp4' : 'candidate.png';
    const previewMime = process.env.HUNG_TEST_VIDEO ? 'video/mp4' : 'image/png';
    const stage = "(()=>{const bytes=Uint8Array.from(atob(" + JSON.stringify(file.toString('base64')) + "),c=>c.charCodeAt(0));const transfer=new DataTransfer();transfer.items.add(new File([bytes]," + JSON.stringify(previewFile) + ",{type:" + JSON.stringify(previewMime) + "}));const input=document.querySelector('input[type=file]');input.files=transfer.files;input.dispatchEvent(new Event('change'));})()";
    await evaluate(stage); await sleep(650);
    assert.equal((await (await fetch(base + 'state')).json()).library.length, beforePreview);
    assert.equal((await (await fetch(base + 'state')).json()).settings.selected, name);
    assert.equal(await evaluate("document.querySelector('[data-confirm-upload]')===null"), true);
    // New generated PNG content must save and select automatically with no second button.
    const uniqueBytes = Buffer.concat([png, Buffer.from('redrum-upload-test')]);
    const uniqueStage = stage.replace(file.toString('base64'), uniqueBytes.toString('base64')).replace(previewFile, 'unique.png').replace(previewMime, 'image/png');
    await evaluate(uniqueStage); await sleep(650);
    assert.equal((await (await fetch(base + 'state')).json()).library.length, beforePreview + 1);
    const uniqueSelection = (await (await fetch(base + 'state')).json()).settings.selected;
    assert.ok(uniqueSelection.endsWith('unique.png'));
    const savedAt = (await fs.stat(path.join(data, 'settings.json'))).mtimeMs;
    await evaluate(uniqueStage); await sleep(650);
    assert.equal((await (await fetch(base + 'state')).json()).library.length, beforePreview + 1);
    assert.equal((await (await fetch(base + 'state')).json()).settings.selected, uniqueSelection);
    assert.equal((await fs.stat(path.join(data, 'settings.json'))).mtimeMs, savedAt);
    // Select original video again for playback and host-geometry tests.
    await evaluate(`(()=>{const s=document.querySelector('#hung-wallpaper-panel select');s.value=${JSON.stringify(name)};s.dispatchEvent(new Event('change'));})()`); await sleep(350);
    // Removing the host root's media layer exercises event-driven recovery.
    await evaluate("document.querySelector('[data-hung-wallpaper-layer]').remove()"); await sleep(100);
    assert.equal(await evaluate("document.querySelectorAll('[data-hung-wallpaper-layer]').length"), 1);
    await evaluate(`HungWallpaper(${JSON.stringify(base)},'#preview')`); await sleep(150);
    assert.equal(await evaluate("document.querySelectorAll('#hung-wallpaper-launch').length"), 1);
    await evaluate("window.__hungWallpaper.destroy()");
    assert.equal(await evaluate("document.querySelectorAll('#hung-wallpaper-launch,[data-hung-wallpaper-layer]').length"), 0);
    const fixture = '<style>html,body{margin:0;width:100%;height:100%;font:14px sans-serif}body{display:flex}.side{width:140px;flex:none}.app{display:flex;flex:1;min-width:0;flex-direction:column}.head{height:40px;flex:none;display:flex;justify-content:flex-end}.toolbar{display:flex;align-items:center}.body{position:relative;isolation:auto;display:flex;flex:1;flex-direction:column;min-height:0;overflow:hidden;background:rgb(7,7,8)}.scroll{flex:1;min-height:0;overflow:auto}.composer{height:100px;flex:none}.tools{width:180px;flex:none}</style><aside class=side></aside><section class=app><header class=head data-main-content-header=true><div class=toolbar data-testid=pane-titlebar-toolbar><button id=native-tool>Native tool</button></div></header><div class=body data-main-content-body=true><div class=scroll data-testid=autoscroll-viewport><div style="height:1800px"><article data-testid="agent-response" style="width:360px;color:inherit"><p>Conversation response text on any wallpaper.</p></article><article data-testid="user-message" style="width:220px;color:inherit">User question</article></div></div><div class="pointer-events-none bottom-0" id=native-fade style="position:absolute;left:16px;right:16px;bottom:100px;height:48px;background-image:linear-gradient(to top,black,transparent)"></div><form class=composer><div data-testid=agent-input-box><textarea></textarea></div></form></div></section><aside class=tools data-side-panel-body=true></aside>';
    const hostFixture = '<style>body{color:#eeeeee}body.light{color:#121212;background:white}body.light .body{background:rgb(255,255,255)}.side{background:#111114}body.light .side{background:#fafafa}</style>' + fixture.replace('<aside class=side>', '<div class=agy-shell style="display:flex;width:100%;height:100%"><aside class=side>') + '</div>';
    const frame = (await call('Page.getFrameTree')).frameTree.frame.id;
    await call('Page.setDocumentContent', { frameId: frame, html: hostFixture });
    const originalGeometry = await evaluate("(()=>{const r=document.querySelector('[data-main-content-body]'),c=document.querySelector('.composer');return {root:r.getBoundingClientRect().toJSON(),composer:c.getBoundingClientRect().toJSON(),position:getComputedStyle(r).position}})()");
    await evaluate(`HungWallpaper(${JSON.stringify(base)},'[data-main-content-body=true]')`); await sleep(250);
    const verifyBounds = async () => {
      assert.equal(await evaluate("(()=>{const el=document.querySelector('[data-hung-wallpaper-layer]'),l=el.getBoundingClientRect();return Math.abs(l.left)<1&&Math.abs(l.top)<1&&Math.abs(l.width-innerWidth)<1&&Math.abs(l.height-innerHeight)<1&&getComputedStyle(el).pointerEvents==='none'})()"), true);
      assert.equal(await evaluate("(()=>{const a=document.querySelector('#hung-wallpaper-launch').getBoundingClientRect(),b=document.querySelector('#native-tool').getBoundingClientRect();return a.right<=b.left+1||b.right<=a.left+1})()"), true);
      assert.equal(await evaluate("document.querySelector('#redrum-settings').open===false"), true);
    };
    await verifyBounds();
    assert.equal(await evaluate("getComputedStyle(document.querySelector('#native-fade')).backgroundImage"), 'none');
    const afterGeometry = await evaluate("(()=>{const r=document.querySelector('[data-main-content-body]'),c=document.querySelector('.composer');return {root:r.getBoundingClientRect().toJSON(),composer:c.getBoundingClientRect().toJSON(),position:getComputedStyle(r).position}})()");
    assert.deepEqual(afterGeometry, originalGeometry);
    const beforeScroll = await evaluate("document.querySelector('[data-hung-wallpaper-layer]').getBoundingClientRect().toJSON()");
    await evaluate("document.querySelector('.scroll').scrollTop=500"); await sleep(100);
    assert.deepEqual(await evaluate("document.querySelector('[data-hung-wallpaper-layer]').getBoundingClientRect().toJSON()"), beforeScroll);
    await evaluate("window.open=()=>{window.externalSettingsOpened=true};document.querySelector('#hung-wallpaper-launch').click()");
    assert.equal(await evaluate("!!window.externalSettingsOpened"), false);
    assert.equal(await evaluate("document.querySelector('#redrum-settings').open"), true);
    assert.equal(await evaluate("document.querySelector('[data-hung-wallpaper-layer] video')?.paused ?? true"), true);
    assert.equal(await evaluate("(()=>{const r=document.querySelector('#redrum-settings').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()"), true);
    assert.equal(await evaluate("document.querySelector('#redrum-settings [aria-label=\"Kiểu gradient\"]')!==null"), true);
    await evaluate("(()=>{const c=document.querySelector('#redrum-settings [aria-label=\"Bật nền\"]');c.checked=false;c.dispatchEvent(new Event('change'));})()");
    assert.equal(await evaluate("document.querySelector('[data-hung-wallpaper-layer]').hidden"), true);
    assert.equal(await evaluate("getComputedStyle(document.querySelector('#native-fade')).backgroundImage.includes('linear-gradient')"), true);
    await evaluate("(()=>{const c=document.querySelector('#redrum-settings [aria-label=\"Bật nền\"]');c.checked=true;c.dispatchEvent(new Event('change'));})()");
    await evaluate(stage); await sleep(650);
    assert.equal(await evaluate("document.querySelector('[data-preview-name]').getBoundingClientRect().bottom<=document.querySelector('[data-modal-preview]').getBoundingClientRect().top"), true);
    assert.equal(await evaluate("document.querySelector('[data-preview-name]').textContent.includes('generated')"), true);
    await evaluate("document.querySelector('#redrum-settings .hw-modal-header button').click()");
    await sleep(200);
    assert.equal(await evaluate("document.querySelector('[data-hung-wallpaper-layer] video')?.paused ?? false"), false);
    for (const width of [760, 1100]) { await call('Emulation.setDeviceMetricsOverride', { width, height: 700, deviceScaleFactor: 1, mobile: false }); await sleep(150); await verifyBounds(); }
    // Exact restoration for both host themes, with the settings modal kept accessible.
    for (const theme of ['dark', 'light']) {
      await evaluate(`document.body.classList.toggle('light',${theme == 'light'});true`);
      await evaluate("window.__hungWallpaper.destroy()");
      const snapshot = "(()=>{const nodes=[document.body,document.querySelector('.agy-shell'),document.querySelector('.body'),document.querySelector('.side'),document.querySelector('.composer'),document.querySelector('[data-testid=agent-response]')];return nodes.map(e=>{const c=getComputedStyle(e);return {class:e.className,style:e.getAttribute('style'),color:c.color,bg:c.backgroundColor,position:c.position,isolation:c.isolation,shadow:c.textShadow,rect:e.getBoundingClientRect().toJSON()}})})()";
      const baselineTheme = await evaluate(snapshot);
      await evaluate(`HungWallpaper(${JSON.stringify(base)},'[data-main-content-body=true]')`); await sleep(250);
      await evaluate("document.querySelector('#hung-wallpaper-launch').click()");
      const beforeDisable = (await (await fetch(base+'state')).json()).settings;
      assert.equal(await evaluate("document.querySelector('[data-testid=agent-response]').getAttribute('data-hw-chat-surface')"), theme === 'light' ? 'light' : 'dark');
      const chatBox = await evaluate("document.querySelector('[data-testid=agent-response]').getBoundingClientRect().toJSON()");
      assert.deepEqual(chatBox, baselineTheme[5].rect);
      await evaluate("(()=>{const c=document.querySelector('[aria-label=\"Lớp nền sau đoạn chat\"]');c.checked=false;c.dispatchEvent(new Event('change'))})()");
      assert.equal(await evaluate("document.querySelectorAll('[data-hw-chat-surface]').length"), 0);
      await evaluate("(()=>{const c=document.querySelector('[aria-label=\"Lớp nền sau đoạn chat\"]');c.checked=true;c.dispatchEvent(new Event('change'));const e=document.querySelector('[aria-label=\"Bật nền\"]');e.checked=false;e.dispatchEvent(new Event('change'))})()"); await sleep(300);
      assert.equal(await evaluate("document.querySelector('#redrum-settings').open"), true);
      assert.deepEqual(await evaluate(snapshot), baselineTheme);
      const disabledSettings=(await (await fetch(base+'state')).json()).settings;
      assert.equal(disabledSettings.selected,beforeDisable.selected);
      assert.equal(disabledSettings.gradient,beforeDisable.gradient);
      assert.equal(disabledSettings.tint_start,beforeDisable.tint_start);
      await evaluate("document.querySelector('#redrum-settings').close();document.querySelector('#hung-wallpaper-launch').click()");
      assert.equal(await evaluate("document.querySelector('#redrum-settings').open"), true);
      await evaluate("(()=>{const e=document.querySelector('[aria-label=\"Bật nền\"]');e.checked=true;e.dispatchEvent(new Event('change'));document.querySelector('#redrum-settings').close()})()"); await sleep(300);
    }
    await evaluate("window.__hungWallpaper.destroy()");
    assert.equal(await evaluate("document.querySelector('.agy-shell').hasAttribute('data-hung-wallpaper-root')"), false);
    assert.equal(await evaluate("getComputedStyle(document.querySelector('#native-fade')).backgroundImage.includes('linear-gradient')"), true);
    await call('Browser.close');
  } finally {
    socket?.close(); await stop(edge); await stop(server);
    await fs.rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
});
