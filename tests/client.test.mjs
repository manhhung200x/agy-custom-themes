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
    for (let i=0;i<30;i++) { if ((await (await fetch(base+'state')).json()).settings.gradient==='radial') break; await sleep(100); }
    assert.equal((await (await fetch(base + 'state')).json()).settings.gradient, 'radial');
    assert.equal((await (await fetch(base + 'state')).json()).settings.tint_start, '#702c43');
    assert.equal(await evaluate("document.querySelector('[data-hw-shade]').style.backgroundImage.includes('radial-gradient')"), true);
    assert.equal(await evaluate("document.body.textContent.includes('Lưu trên máy · Video tạm dừng khi cửa sổ ẩn')"), false);
    const beforePreview = (await (await fetch(base + 'state')).json()).library.length;
    const previewFile = process.env.HUNG_TEST_VIDEO ? 'candidate.mp4' : 'candidate.png';
    const previewMime = process.env.HUNG_TEST_VIDEO ? 'video/mp4' : 'image/png';
    const stage = "(()=>{const bytes=Uint8Array.from(atob(" + JSON.stringify(file.toString('base64')) + "),c=>c.charCodeAt(0));const transfer=new DataTransfer();transfer.items.add(new File([bytes]," + JSON.stringify(previewFile) + ",{type:" + JSON.stringify(previewMime) + "}));const input=document.querySelector('input[type=file]');input.files=transfer.files;input.dispatchEvent(new Event('change'));})()";
    await evaluate(stage); await sleep(100);
    assert.equal(await evaluate("document.querySelector('[data-candidate]').hidden"), false);
    assert.equal(await evaluate("document.querySelector('[data-candidate] img,[data-candidate] video').src.startsWith('blob:')"), true);
    assert.equal((await (await fetch(base + 'state')).json()).library.length, beforePreview);
    if (process.env.HUNG_UI_SCREENSHOT) {
      const picture = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      await fs.writeFile(process.env.HUNG_UI_SCREENSHOT, Buffer.from(picture.data, 'base64'));
    }
    await evaluate("document.querySelector('[data-candidate]').querySelectorAll('button')[1].click()");
    assert.equal(await evaluate("document.querySelector('[data-candidate]').hidden"), true);
    assert.equal((await (await fetch(base + 'state')).json()).library.length, beforePreview);
    await evaluate(stage);
    await evaluate("document.querySelector('[data-confirm-upload]').click()"); await sleep(600);
    assert.equal((await (await fetch(base + 'state')).json()).library.length, beforePreview + 1);
    const toDelete = (await (await fetch(base + 'state')).json()).settings.selected;
    await evaluate("document.querySelector('[data-delete-media]').click()");
    assert.equal(await evaluate("document.querySelector('[data-delete-confirm]').hidden"), false);
    await evaluate("document.querySelector('[data-delete-confirm] button:last-child').click()");
    assert.equal((await (await fetch(base + 'state')).json()).library.length, beforePreview + 1);
    await evaluate("document.querySelector('[data-delete-media]').click();document.querySelector('[data-delete-confirm] button').click()"); await sleep(350);
    const afterDelete = await (await fetch(base + 'state')).json();
    assert.equal(afterDelete.library.length, beforePreview);
    assert.equal(afterDelete.settings.selected, null);
    assert.equal((await fetch(base + 'media/' + toDelete)).status, 404);
    await evaluate(`(()=>{const s=document.querySelector('#hung-wallpaper-panel select');s.value=${JSON.stringify(name)};s.dispatchEvent(new Event('change'));})()`); await sleep(300);
    // Removing the host root's media layer exercises event-driven recovery.
    await evaluate("document.querySelector('[data-hung-wallpaper-layer]').remove()"); await sleep(100);
    assert.equal(await evaluate("document.querySelectorAll('[data-hung-wallpaper-layer]').length"), 1);
    await evaluate(`HungWallpaper(${JSON.stringify(base)},'#preview')`); await sleep(150);
    assert.equal(await evaluate("document.querySelectorAll('#hung-wallpaper-launch').length"), 1);
    await evaluate("window.__hungWallpaper.destroy()");
    assert.equal(await evaluate("document.querySelectorAll('#hung-wallpaper-launch,[data-hung-wallpaper-layer]').length"), 0);
    const fixture = '<style>html,body{margin:0;width:100%;height:100%;font:14px sans-serif}body{display:flex}.side{width:140px;flex:none}.app{display:flex;flex:1;min-width:0;flex-direction:column}.head{height:40px;flex:none;display:flex;justify-content:flex-end}.toolbar{display:flex;align-items:center}.body{position:relative;isolation:auto;display:flex;flex:1;flex-direction:column;min-height:0;overflow:hidden;background:rgb(7,7,8)}.scroll{flex:1;min-height:0;overflow:auto}.composer{height:100px;flex:none}.tools{width:180px;flex:none}</style><aside class="side bg-sidebar"><div class="opacity-50"><span class="truncate text-muted-foreground" id="project-name">Projects</span></div><a class="text-muted-foreground">code</a></aside><section class=app><header class=head data-main-content-header=true><div class=toolbar data-testid=pane-titlebar-toolbar><div id=toolbar-paint class="bg-[var(--shell-canvas)]" style="background:var(--shell-canvas,#111114)"><button id=native-tool>Native tool</button></div></div></header><div class=body data-main-content-body=true><div class=scroll data-testid=autoscroll-viewport><div style="height:1800px">Conversation</div></div><div class="pointer-events-none bottom-0" id=native-fade style="position:absolute;left:16px;right:16px;bottom:100px;height:48px;background-image:linear-gradient(to top,black,transparent)"></div><form class=composer><div data-testid=agent-input-box><textarea></textarea></div></form></div></section><aside class=tools data-side-panel-body=true></aside>';
    const hostFixture = fixture.replace('<aside class="side bg-sidebar">', '<div class=agy-shell style="display:flex;width:100%;height:100%"><aside class="side bg-sidebar">') + '</div>';
    const frame = (await call('Page.getFrameTree')).frameTree.frame.id;
    await call('Page.setDocumentContent', { frameId: frame, html: hostFixture });
    await evaluate("document.querySelector('[data-testid=agent-input-box]').__reactFiber$quotaTest={memoizedProps:{value:{userStatus:{cascadeModelConfigData:{clientModelConfigs:[{label:'Gemini (High)',quotaInfo:{remainingFraction:.125,resetTime:{seconds:1900000000}}},{label:'Gemini (Low)',quotaInfo:{remainingFraction:.125,resetTime:{seconds:1900000000}}},{label:'Claude',quotaInfo:{remainingFraction:0}},{label:'Invalid',quotaInfo:{remainingFraction:4}}]}}}}}");
    const originalGeometry = await evaluate("(()=>{const r=document.querySelector('[data-main-content-body]'),c=document.querySelector('.composer');return {root:r.getBoundingClientRect().toJSON(),composer:c.getBoundingClientRect().toJSON(),position:getComputedStyle(r).position}})()");
    await evaluate(`HungWallpaper(${JSON.stringify(base)},'[data-main-content-body=true]')`); await sleep(250);
    const verifyBounds = async () => {
      assert.equal(await evaluate("(()=>{const el=document.querySelector('[data-hung-wallpaper-layer]'),l=el.getBoundingClientRect();return Math.abs(l.left)<1&&Math.abs(l.top)<1&&Math.abs(l.width-innerWidth)<1&&Math.abs(l.height-innerHeight)<1&&getComputedStyle(el).pointerEvents==='none'})()"), true);
      assert.equal(await evaluate("(()=>{const a=document.querySelector('#hung-wallpaper-launch').getBoundingClientRect(),b=document.querySelector('#native-tool').getBoundingClientRect();return a.right<=b.left+1||b.right<=a.left+1})()"), true);
      assert.equal(await evaluate("document.querySelector('#redrum-settings').open===false"), true);
    };
    await verifyBounds();
    assert.equal(await evaluate("document.querySelector('#redrum-quota').textContent"),'Gemini 12.5%Claude 0%');
    assert.equal(await evaluate("document.querySelectorAll('#redrum-quota button').length"),2);
    assert.equal(await evaluate("document.querySelector('#redrum-quota button').title.includes('Khôi phục')"),true);
    await evaluate("document.querySelector('#redrum-quota button').click()");
    assert.equal(await evaluate("document.querySelector('#redrum-quota-details').hidden"),false);
    assert.equal(await evaluate("document.querySelector('#redrum-quota-details').textContent.includes('Khôi phục')"),true);
    await evaluate("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))");
    assert.equal(await evaluate("document.querySelector('#redrum-quota-details').hidden"),true);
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
    assert.equal(await evaluate("document.querySelector('[data-preview-name]').getBoundingClientRect().bottom<=document.querySelector('[data-modal-preview]').getBoundingClientRect().top"), true);
    const beforeModalPreview = (await (await fetch(base + 'state')).json()).library.length;
    await evaluate(stage); await sleep(150);
    assert.equal(await evaluate("document.querySelector('[data-modal-preview] img,[data-modal-preview] video').getAttribute('data-source').startsWith('blob:')"), true);
    assert.equal((await (await fetch(base + 'state')).json()).library.length, beforeModalPreview);
    await evaluate("document.querySelector('[data-candidate]').querySelectorAll('button')[1].click()");
    await evaluate("document.querySelector('#redrum-settings .hw-modal-header button').click()");
    for (let i=0;i<30;i++) { if (await evaluate("document.querySelector('[data-hung-wallpaper-layer] video')?.paused === false")) break; await sleep(100); }
    assert.equal(await evaluate("document.querySelector('[data-hung-wallpaper-layer] video')?.paused ?? false"), false);
    for (const width of [760, 1100]) { await call('Emulation.setDeviceMetricsOverride', { width, height: 700, deviceScaleFactor: 1, mobile: false }); await sleep(150); await verifyBounds(); }
    // Readability must remove ancestor opacity, and glass must never blur text itself.
    for (const mode of ['dark','light']) {
      await evaluate("window.__hungWallpaper.destroy()");
      await evaluate(`(()=>{let s=document.getElementById('native-theme-test');if(!s){s=document.createElement('style');s.id='native-theme-test';document.head.append(s)}s.textContent='body{color:#f5f7ff}.opacity-50{opacity:.5}.text-muted-foreground{color:rgb(135,136,143)}body.light{color:#111827;background:#fff}body.light .body{background:#fff}body.light .side{background:#fafafa}';document.body.classList.toggle('light',${mode === 'light'});return true})()`);
      const snapshot = "(()=>{const nodes=[document.querySelector('.agy-shell'),document.querySelector('.body'),document.querySelector('.side'),document.querySelector('.composer'),document.querySelector('#project-name'),document.querySelector('#project-name').parentElement,document.querySelector('#toolbar-paint'),document.querySelector('[data-main-content-header]')];return nodes.map(e=>{const c=getComputedStyle(e);return {rect:e.getBoundingClientRect().toJSON(),color:c.color,bg:c.backgroundColor,background:c.backgroundImage,opacity:c.opacity,shadow:c.textShadow,filter:c.filter,backdrop:c.backdropFilter,isolation:c.isolation,position:c.position,radius:c.borderRadius}})})()";
      const native = await evaluate(snapshot);
      await evaluate(`HungWallpaper(${JSON.stringify(base)},'[data-main-content-body=true]')`); await sleep(250);
      await evaluate("document.querySelector('#hung-wallpaper-launch').click()");
      await evaluate("(()=>{for(const label of ['Liquid glass','Ưu tiên chữ dễ đọc','Bật nền']){const e=document.querySelector('[aria-label=\"'+label+'\"]');e.checked=true;e.dispatchEvent(new Event('change'));}return true})()");
      const geometry = await evaluate("document.querySelector('.composer').getBoundingClientRect().toJSON()");
      assert.deepEqual(geometry,native[3].rect);
      const readable = await evaluate("(()=>{const e=document.querySelector('#project-name'),c=getComputedStyle(e);let o=1;for(let p=e;p;p=p.parentElement)o*=Number(getComputedStyle(p).opacity);return {opacity:o,color:c.color,shadow:c.textShadow,filter:c.filter}})()");
      assert.equal(readable.opacity,1);assert.notEqual(readable.shadow,'none');assert.equal(readable.filter,'none');
      const colors=readable.color.match(/[0-9.]+/g).map(Number);
      assert.ok(mode==='dark'?colors[0]>=240:colors[0]<40);
      assert.notEqual(await evaluate("getComputedStyle(document.querySelector('.bg-sidebar')).backdropFilter"),'none');
      assert.notEqual(await evaluate("getComputedStyle(document.querySelector('#redrum-settings')).backdropFilter"),'none');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.bg-sidebar')).borderTopLeftRadius"),'24px');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#toolbar-paint')).backgroundColor"),'rgba(0, 0, 0, 0)');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-main-content-header]')).borderTopRightRadius"),'20px');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.agy-shell')).overflow"),'visible');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#redrum-settings')).borderTopLeftRadius"),'30px');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#redrum-settings select')).borderTopLeftRadius"),'14px');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#redrum-settings [data-modal-preview]')).borderTopLeftRadius"),'20px');
      await evaluate("(()=>{const e=document.querySelector('[aria-label=\"Liquid glass\"]');e.checked=false;e.dispatchEvent(new Event('change'))})()");
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.bg-sidebar')).backdropFilter"),'none');
      await evaluate("(()=>{const e=document.querySelector('[aria-label=\"Ưu tiên chữ dễ đọc\"]');e.checked=false;e.dispatchEvent(new Event('change'))})()");
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#project-name').parentElement).opacity"),'0.5');
      await evaluate("(()=>{for(const label of ['Liquid glass','Ưu tiên chữ dễ đọc']){const e=document.querySelector('[aria-label=\"'+label+'\"]');e.checked=true;e.dispatchEvent(new Event('change'));}const e=document.querySelector('[aria-label=\"Bật nền\"]');e.checked=false;e.dispatchEvent(new Event('change'));return true})()"); await sleep(250);
      assert.deepEqual(await evaluate(snapshot),native);
      assert.equal(await evaluate("document.documentElement.hasAttribute('data-redrum-glass-active')"),false);
      assert.equal(await evaluate("document.querySelector('#redrum-settings').open"),true);
      await evaluate("document.querySelector('#redrum-settings').close();document.querySelector('#hung-wallpaper-launch').click()");
      assert.equal(await evaluate("document.querySelector('#redrum-settings').open"),true);
      await evaluate("(()=>{const e=document.querySelector('[aria-label=\"Bật nền\"]');e.checked=true;e.dispatchEvent(new Event('change'));document.querySelector('#redrum-settings').close()})()"); await sleep(250);
    }
    await evaluate("window.__hungWallpaper.destroy()");
    assert.equal(await evaluate("document.querySelector('.agy-shell').hasAttribute('data-hung-wallpaper-root')"), false);
    assert.equal(await evaluate("document.querySelector('#redrum-quota')"),null);
    assert.equal(await evaluate("getComputedStyle(document.querySelector('#native-fade')).backgroundImage.includes('linear-gradient')"), true);
    await call('Browser.close');
  } finally {
    socket?.close(); await stop(edge); await stop(server);
    await fs.rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
});
