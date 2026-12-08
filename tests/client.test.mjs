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
test('real browser preview: upload, controls, visibility pause, restoration and cleanup', { timeout: 60000 }, async () => {
  const executable = process.env.AGY_THEMES_EXE;
  const browser = process.env.AGY_THEMES_BROWSER || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  assert.ok(executable, 'Set AGY_THEMES_EXE');
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'agy-custom-themes-browser-'));
  let server, edge, socket;
  try {
    const data = path.join(directory, 'app');
    await fs.mkdir(path.join(data,'pets'),{recursive:true});
    for(const skin of ['natural','jersey']){if(process.env.AGY_PET_FIXTURE)await fs.copyFile(process.env.AGY_PET_FIXTURE,path.join(data,'pets',skin+'.png'));else await fs.writeFile(path.join(data,'pets',skin+'.png'),Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZ1sAAAAASUVORK5CYII=','base64'));}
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
    const waitForClient=async()=>{for(let i=0;i<80;i++){if(await evaluate("!!document.querySelector('[data-agy-custom-themes-root]')&&!!document.querySelector('#agy-custom-themes-launch')?.isConnected"))return;await sleep(50)}throw Error('Client did not finish mounting')};
    await call('Emulation.setFocusEmulationEnabled', { enabled:true });
    await call('Page.navigate', { url: base });
    for (let i = 0; i < 100; i++) {
      if (await evaluate("!!document.querySelector('#agy-custom-themes-panel [data-setting-label=\"Chọn nền\"] option')")) break;
      await sleep(50);
    }
    assert.equal(await evaluate('document.title'), 'AGY Custom Themes');
    assert.equal(await evaluate("document.querySelectorAll('#agy-custom-themes-launch').length"), 1);
    assert.equal(await evaluate("document.querySelector('#agy-custom-themes-panel').hidden"), false);
    await evaluate("document.querySelector('#agy-custom-themes-launch').click();document.querySelector('#agy-custom-themes-launch').click()");
    assert.equal(await evaluate("(()=>{const a=document.querySelector('#preview').getBoundingClientRect(),b=document.querySelector('#agy-themes-controls').getBoundingClientRect();return a.right<=b.left+1})()"), true);
    // Generated test imagery, not any user's wallpaper assets.
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZ1sAAAAASUVORK5CYII=', 'base64');
    const file = process.env.AGY_THEMES_TEST_VIDEO ? await fs.readFile(process.env.AGY_THEMES_TEST_VIDEO) : png;
    const upload = await fetch(base + 'upload/' + (process.env.AGY_THEMES_TEST_VIDEO ? 'generated.mp4' : 'generated.png'), { method: 'POST', body: file });
    assert.equal(upload.status, 200); const name = (await upload.json()).name;
    // A visible-state event refreshes the library from the local backend.
    await evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await sleep(200);
    await evaluate(`(()=>{const s=document.querySelector('#agy-custom-themes-panel [data-setting-label=\"Chọn nền\"]');s.value=${JSON.stringify(name)};s.dispatchEvent(new Event('change'));})()`);
    await sleep(500);
    const settings = (await (await fetch(base + 'state')).json()).settings;
    assert.equal(settings.selected, name);
    assert.equal(await evaluate("document.querySelectorAll('[data-agy-custom-themes-layer]').length"), 1);
    if (process.env.AGY_THEMES_TEST_VIDEO) {
      for (let i = 0; i < 30; i++) { if (await evaluate("document.querySelector('video')?.readyState >= 2")) break; await sleep(100); }
      assert.equal(await evaluate("document.querySelector('video').readyState >= 2"), true);
      await evaluate("window.testHidden=true;Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.testHidden});document.dispatchEvent(new Event('visibilitychange'))");
      assert.equal(await evaluate("document.querySelector('video').paused"), true);
      await evaluate("window.testHidden=false;document.dispatchEvent(new Event('visibilitychange'))"); await sleep(150);
      assert.equal(await evaluate("document.querySelector('video').paused"), false);
      await evaluate("window.dispatchEvent(new Event('blur'))");
      const pausedAt=await evaluate("document.querySelector('video').currentTime");
      await sleep(250);
      assert.equal(await evaluate("document.querySelector('video').paused"),true);
      assert.equal(await evaluate("document.querySelector('video').currentTime"),pausedAt);
      await evaluate("window.dispatchEvent(new Event('focus'))"); await sleep(150);
      assert.equal(await evaluate("document.querySelector('video').paused"),false);
      assert.equal(await evaluate("[...document.querySelector('[data-setting-label=\"FPS hình nền\"]').options].map(o=>o.value).join(',')"),'30,60,120,0');
      const frameBudgets=await evaluate(`(()=>{
        const video=document.querySelector('[data-agy-custom-themes-layer] video'),control=document.querySelector('[data-setting-label="FPS hình nền"]');
        const request=video.requestVideoFrameCallback,cancel=video.cancelVideoFrameCallback,draw=CanvasRenderingContext2D.prototype.drawImage;
        let callbacks=new Map(),id=0,count=0;
        video.requestVideoFrameCallback=callback=>{callbacks.set(++id,callback);return id};
        video.cancelVideoFrameCallback=handle=>callbacks.delete(handle);
        CanvasRenderingContext2D.prototype.drawImage=function(...args){count++;return draw.apply(this,args)};
        const result=[];
        try{
          for(const rate of [30,60,120]){
            control.value='0';control.dispatchEvent(new Event('change'));
            callbacks.clear();count=0;control.value=String(rate);control.dispatchEvent(new Event('change'));
            for(let tick=0;tick<120;tick++){const entries=[...callbacks.values()];callbacks.clear();entries.forEach(callback=>callback(tick*1000/120))}
            result.push({rate,count});
          }
        }finally{
          control.value='0';control.dispatchEvent(new Event('change'));
          video.requestVideoFrameCallback=request;video.cancelVideoFrameCallback=cancel;CanvasRenderingContext2D.prototype.drawImage=draw;
        }
        return result;
      })()`);
      for(const {rate,count} of frameBudgets)assert.equal(count,rate,`render budget ${rate} FPS`);
      for(const rate of [30,60,120,0]) {
        await evaluate(`(()=>{const e=document.querySelector('[data-setting-label="FPS hình nền"]');e.value='${rate}';e.dispatchEvent(new Event('change'));})()`);
        await sleep(250);
        for(let i=0;i<30;i++){if((await (await fetch(base+'state')).json()).settings.wallpaper_fps===rate)break;await sleep(50)}
        assert.equal((await (await fetch(base+'state')).json()).settings.wallpaper_fps,rate);
        assert.equal(await evaluate("!!document.querySelector('[data-agy-custom-themes-layer] canvas')"),rate!==0);
      }
      await evaluate("(()=>{const e=document.querySelector('[data-setting-label=\"FPS hình nền\"]');e.value='60';e.dispatchEvent(new Event('change'))})()");
    }
    await evaluate("(()=>{const d=document.querySelector('input[type=range]');d.value=65;d.dispatchEvent(new Event('input'));})()");
    await sleep(250);
    assert.equal((await (await fetch(base + 'state')).json()).settings.dim, 65);
    await evaluate("(()=>{const p=document.querySelector('#agy-custom-themes-panel');const g=p.querySelector('[data-setting-label=\"Kiểu gradient\"]');g.value='radial';g.dispatchEvent(new Event('change'));const c=p.querySelector('[data-setting-label=\"Màu đầu\"]');c.value='#702c43';c.dispatchEvent(new Event('input'));})()");
    for (let i=0;i<30;i++) { if ((await (await fetch(base+'state')).json()).settings.gradient==='radial') break; await sleep(100); }
    assert.equal((await (await fetch(base + 'state')).json()).settings.gradient, 'radial');
    assert.equal((await (await fetch(base + 'state')).json()).settings.tint_start, '#702c43');
    assert.equal(await evaluate("document.querySelector('[data-hw-shade]').style.backgroundImage.includes('radial-gradient')"), true);
    assert.equal(await evaluate("document.body.textContent.includes('Lưu trên máy · Video tạm dừng khi cửa sổ ẩn')"), false);
    const beforePreview = (await (await fetch(base + 'state')).json()).library.length;
    const previewFile = process.env.AGY_THEMES_TEST_VIDEO ? 'candidate.mp4' : 'candidate.png';
    const previewMime = process.env.AGY_THEMES_TEST_VIDEO ? 'video/mp4' : 'image/png';
    const stage = "(()=>{const bytes=Uint8Array.from(atob(" + JSON.stringify(file.toString('base64')) + "),c=>c.charCodeAt(0));const transfer=new DataTransfer();transfer.items.add(new File([bytes]," + JSON.stringify(previewFile) + ",{type:" + JSON.stringify(previewMime) + "}));const input=document.querySelector('input[type=file]');input.files=transfer.files;input.dispatchEvent(new Event('change'));})()";
    await evaluate(stage); await sleep(100);
    assert.equal(await evaluate("document.querySelector('[data-candidate]').hidden"), false);
    assert.equal(await evaluate("document.querySelector('[data-candidate] img,[data-candidate] video').src.startsWith('blob:')"), true);
    assert.equal((await (await fetch(base + 'state')).json()).library.length, beforePreview);
    if (process.env.AGY_THEMES_UI_SCREENSHOT) {
      const picture = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      await fs.writeFile(process.env.AGY_THEMES_UI_SCREENSHOT, Buffer.from(picture.data, 'base64'));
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
    await evaluate(`(()=>{const s=document.querySelector('#agy-custom-themes-panel [data-setting-label=\"Chọn nền\"]');s.value=${JSON.stringify(name)};s.dispatchEvent(new Event('change'));})()`); await sleep(300);
    // Removing the host root's media layer exercises event-driven recovery.
    await evaluate("document.querySelector('[data-agy-custom-themes-layer]').remove()"); await sleep(100);
    assert.equal(await evaluate("document.querySelectorAll('[data-agy-custom-themes-layer]').length"), 1);
    await evaluate(`AGYCustomThemes(${JSON.stringify(base)},'#preview')`); await sleep(150);
    assert.equal(await evaluate("document.querySelectorAll('#agy-custom-themes-launch').length"), 1);
    await evaluate("window.__agyCustomThemes.destroy()");
    assert.equal(await evaluate("document.querySelectorAll('#agy-custom-themes-launch,[data-agy-custom-themes-layer]').length"), 0);
    await evaluate("(()=>{const nativeFetch=window.fetch;window.fetch=(url,...args)=>String(url).endsWith('/activity')?Promise.resolve(new Response(JSON.stringify({active:window.testNativeActivity??null}),{headers:{'Content-Type':'application/json'}})):nativeFetch(url,...args)})()");
    const fixture = '<style>html,body{margin:0;width:100%;height:100%;font:14px sans-serif}body{display:flex}.side{width:140px;flex:none}.app{display:flex;flex:1;min-width:0;flex-direction:column}.head{height:40px;flex:none;display:flex;justify-content:flex-end}.toolbar{display:flex;align-items:center}.body{position:relative;isolation:auto;display:flex;flex:1;flex-direction:column;min-height:0;overflow:hidden;background:rgb(7,7,8)}.scroll{flex:1;min-height:0;overflow:auto}.composer{height:100px;flex:none}.tools{width:180px;flex:none}</style><aside class="side bg-sidebar"><div class="opacity-50"><span class="truncate text-muted-foreground" id="project-name">Projects</span></div><a class="text-muted-foreground">code</a></aside><section class=app><header class=head data-main-content-header=true><div class=toolbar data-testid=pane-titlebar-toolbar><div id=toolbar-paint class="bg-[var(--shell-canvas)]" style="background:var(--shell-canvas,#111114)"><button id=native-tool>Native tool</button></div></div></header><div class=body data-main-content-body=true><div class=scroll data-testid=autoscroll-viewport><div style="height:1800px">Conversation</div></div><div class="pointer-events-none bottom-0" id=native-fade style="position:absolute;left:16px;right:16px;bottom:100px;height:48px;background-image:linear-gradient(to top,black,transparent)"></div><form class=composer><div data-testid=agent-input-box><div class="surface-composer" style="background:rgb(13,13,17);box-shadow:0 0 0 4px #0d0d11"><div class="surface-composer-card" style="background:rgb(21,21,26);box-shadow:0 0 0 1px #111"><textarea></textarea><div class="agy-composer-footer" style="display:flex;align-items:center;height:32px"><div style="display:flex;align-items:center;flex:1;min-width:0"><button aria-label="Add context">+</button><div><button data-testid="model-selector-trigger" aria-label="Select model, current: Gemini (High)">Gemini</button></div></div><button id="test-send">Send</button></div></div></div></div></form></div></section><aside class=tools data-side-panel-body=true></aside>';
    const wrappedFixture = fixture.replace('<aside class="side bg-sidebar">','<div style="width:140px;flex:none;display:flex"><aside class="side bg-sidebar">').replace('</aside><section class=app>','</aside></div><section class=app>');
    const hostFixture = '<div class=agy-shell style="display:flex;flex-direction:column;width:100%;height:100%"><div id=test-titlebar style="height:30px;flex:none"><div class="bg-[var(--shell-canvas)]" style="background:#111114;height:100%">App menu</div></div><div class=agy-inset-shell style="position:relative;display:flex;flex:1;min-height:0">'+wrappedFixture+'<div id=test-sidebar-toolbar class="absolute left-0" style="position:absolute;left:0;top:0;height:40px;display:flex;align-items:center"><div style="display:flex;padding-left:8px"><button data-testid=app-icon-new-conversation-button style="width:24px;height:24px">A</button><button style="width:24px;height:24px">←</button><button style="width:24px;height:24px">→</button></div></div><div id=test-side-portal class="absolute right-0" style="position:absolute;right:0;top:0;height:40px;display:flex;align-items:center"><div class="bg-[var(--shell-canvas)]" style="background:#111114"><button data-testid=toggle-aux-sidebar style="width:28px;height:28px" aria-label="Toggle Side Panel">◧</button></div></div></div></div>';
    const frame = (await call('Page.getFrameTree')).frameTree.frame.id;
    await call('Page.setDocumentContent', { frameId: frame, html: hostFixture });
    await evaluate("document.querySelector('[data-testid=agent-input-box]').__reactFiber$quotaTest={memoizedProps:{value:{userStatus:{cascadeModelConfigData:{clientModelConfigs:[{label:'Gemini (High)',quotaInfo:{remainingFraction:.125,resetTime:{seconds:1900000000}}},{label:'Gemini (Low)',quotaInfo:{remainingFraction:.125,resetTime:{seconds:1900000000}}},{label:'Claude',quotaInfo:{remainingFraction:0}},{label:'Invalid',quotaInfo:{remainingFraction:4}}]}}}}}");
    const originalGeometry = await evaluate("(()=>{const r=document.querySelector('[data-main-content-body]'),c=document.querySelector('.composer');return {root:r.getBoundingClientRect().toJSON(),composer:c.getBoundingClientRect().toJSON(),position:getComputedStyle(r).position}})()");
    await evaluate("window['__hung'+'Wallpaper']={destroy(){window.previousThemeDestroyed=true}}");
    await evaluate(`AGYCustomThemes(${JSON.stringify(base)},'[data-main-content-body=true]')`); await waitForClient();await sleep(100);
    assert.equal(await evaluate("window.previousThemeDestroyed&&!window['__hung'+'Wallpaper']"),true);
    const verifyBounds = async () => {
      for(let i=0;i<20;i++){if(await evaluate("(()=>{const r=document.querySelector('[data-agy-custom-themes-layer]').getBoundingClientRect();return Math.abs(r.width-innerWidth)<1&&Math.abs(r.height-innerHeight)<1})()"))break;await sleep(50)}
      assert.equal(await evaluate("(()=>{const el=document.querySelector('[data-agy-custom-themes-layer]'),l=el.getBoundingClientRect();return Math.abs(l.left)<1&&Math.abs(l.top)<1&&Math.abs(l.width-innerWidth)<1&&Math.abs(l.height-innerHeight)<1&&getComputedStyle(el).pointerEvents==='none'})()"), true);
      assert.equal(await evaluate("(()=>{const a=document.querySelector('#agy-custom-themes-launch').getBoundingClientRect(),b=document.querySelector('#native-tool').getBoundingClientRect();return a.right<=b.left+1||b.right<=a.left+1})()"), true);
      assert.equal(await evaluate("document.querySelector('#agy-themes-settings').open===false"), true);
    };
    await verifyBounds();
    assert.equal(await evaluate("document.querySelector('#agy-themes-quota').textContent"),'Quota 12.5%');
    assert.equal(await evaluate("document.querySelectorAll('#agy-themes-quota button').length"),1);
    assert.equal(await evaluate("document.querySelector('#agy-themes-quota button').title.includes('Khôi phục')"),true);
    // Reproduce orphaned chips left by host DOM cloning, including a stale
    // node before the current instance (querySelector would select it first).
    for(let cycle=0;cycle<3;cycle++){
      await evaluate("(()=>{const q=document.querySelector('#agy-themes-quota');q.before(q.cloneNode(true));q.after(q.cloneNode(true));document.body.append(document.querySelector('#agy-themes-quota-details').cloneNode(true))})()");
      for(let i=0;i<60;i++){
        if(await evaluate("document.querySelectorAll('[id=agy-themes-quota]').length===1&&document.querySelectorAll('[id=agy-themes-quota-details]').length===1"))break;
        await sleep(50);
      }
      assert.equal(await evaluate("document.querySelectorAll('[id=agy-themes-quota]').length"),1);
      assert.equal(await evaluate("document.querySelectorAll('[id=agy-themes-quota-details]').length"),1);
      await evaluate(`AGYCustomThemes(${JSON.stringify(base)},'[data-main-content-body=true]')`);await waitForClient();
      assert.equal(await evaluate("document.querySelectorAll('[id=agy-themes-quota]').length"),1);
    }
    const quotaAligned = "(()=>{const q=document.querySelector('#agy-themes-quota').getBoundingClientRect(),m=document.querySelector('[data-testid=model-selector-trigger]').getBoundingClientRect(),send=document.querySelector('#test-send').getBoundingClientRect();return q.width>0&&q.left>=m.right&&q.right<=send.left&&Math.abs((q.top+q.bottom-m.top-m.bottom)/2)<1})()";
    assert.equal(await evaluate(quotaAligned),true);
    await evaluate("document.querySelector('[data-testid=model-selector-trigger]').setAttribute('aria-label','Select model, current: Claude')");
    for(let attempt=0;attempt<50 && await evaluate("document.querySelector('#agy-themes-quota').textContent")!=='Quota 0%';attempt++) await sleep(100);
    assert.equal(await evaluate("document.querySelector('#agy-themes-quota').textContent"),'Quota 0%');
    assert.equal(await evaluate(quotaAligned),true);
    await evaluate("document.querySelector('[data-testid=model-selector-trigger]').setAttribute('aria-label','Select model, current: Gemini (High)')");
    await sleep(2200);

    await evaluate("document.querySelector('#agy-themes-quota button').click()");
    assert.equal(await evaluate("document.querySelector('#agy-themes-quota-details').hidden"),false);
    assert.equal(await evaluate("document.querySelector('#agy-themes-quota-details').textContent.includes('Khôi phục')"),true);
    await evaluate("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))");
    assert.equal(await evaluate("document.querySelector('#agy-themes-quota-details').hidden"),true);
    assert.equal(await evaluate("getComputedStyle(document.querySelector('#native-fade')).backgroundImage"), 'none');
    const afterGeometry = await evaluate("(()=>{const r=document.querySelector('[data-main-content-body]'),c=document.querySelector('.composer');return {root:r.getBoundingClientRect().toJSON(),composer:c.getBoundingClientRect().toJSON(),position:getComputedStyle(r).position}})()");
    assert.ok(afterGeometry.root.width < originalGeometry.root.width);
    assert.equal(await evaluate("(()=>{const h=document.querySelector('[data-main-content-header]').getBoundingClientRect(),b=document.querySelector('[data-main-content-body]').getBoundingClientRect(),s=document.querySelector('[data-hw-sidebar-surface]').getBoundingClientRect();return Math.abs(b.top-h.bottom-8)<1&&Math.abs(s.bottom-b.bottom)<1&&h.left>s.right})()"),true);
    assert.equal(await evaluate("document.querySelectorAll('#agy-themes-pets canvas').length"),1);
    assert.equal(await evaluate("document.querySelector('#agy-themes-pets').hidden"),false);
    assert.equal(await evaluate("getComputedStyle(document.querySelector('#agy-themes-pets')).pointerEvents"),'none');
    await evaluate("document.querySelector('#agy-themes-pets button').click()");await sleep(80);
    assert.ok(['0','3','4','5','6','8'].includes(await evaluate("document.querySelector('#agy-themes-pets canvas').dataset.action")));
    await sleep(1150);
    await evaluate("(()=>{const e=document.querySelector('[data-testid=agent-input-box] textarea');e.addEventListener('input',ev=>ev.stopPropagation(),{once:true});e.dispatchEvent(new Event('input',{bubbles:true}))})()");await sleep(100);
    assert.equal(await evaluate("document.querySelector('#agy-themes-pets button').dataset.state"),'typing');
    const typingX=await evaluate("document.querySelector('#agy-themes-pets button').getBoundingClientRect().x");await sleep(200);
    assert.equal(await evaluate("document.querySelector('#agy-themes-pets canvas').dataset.action"),'7');
    assert.equal(await evaluate("document.querySelector('#agy-themes-pets button').getBoundingClientRect().x"),typingX);
    await sleep(2200);
    await evaluate("(()=>{const b=document.createElement('button');b.id='test-busy-agent';b.setAttribute('aria-label','Cancel (Ctrl+D)');b.setAttribute('data-testid','input-cancel-button');document.querySelector('[data-main-content-body]').append(b)})()");await sleep(650);
    assert.equal(await evaluate("document.querySelector('#agy-themes-pets button').dataset.state"),'thinking');
    assert.equal(await evaluate("document.querySelector('#agy-themes-pets canvas').dataset.action"),'9');
    await evaluate("document.querySelector('#test-busy-agent').remove()");await sleep(150);
    assert.equal(await evaluate("document.querySelector('#agy-themes-pets canvas').dataset.action"),'8');
    let previousHover;
    for(let i=0;i<5;i++){await evaluate("document.querySelector('#agy-themes-pets button').dispatchEvent(new Event('pointerenter'))");await sleep(80);let action;for(let j=0;j<20;j++){action=await evaluate("document.querySelector('#agy-themes-pets canvas').dataset.action");if(previousHover===undefined||action!==previousHover)break;await sleep(25)}if(previousHover!==undefined)assert.notEqual(action,previousHover);previousHover=action;}
    await sleep(1500);
    const petX=await evaluate("document.querySelector('#agy-themes-pets .hw-personal-pet').getBoundingClientRect().x");await sleep(150);
    assert.ok(Number.isFinite(petX));
    await evaluate("window.dispatchEvent(new Event('blur'))");
    assert.equal(await evaluate("document.querySelector('#agy-themes-pets').hasAttribute('data-paused')"),true);
    await evaluate("window.dispatchEvent(new Event('focus'))");
    await evaluate("(()=>{const e=document.querySelector('[data-setting-label=\"Thú pixel\"]');e.checked=false;e.dispatchEvent(new Event('change'))})()");
    assert.equal(await evaluate("document.querySelector('#agy-themes-pets').hidden"),true);
    await sleep(300);assert.equal((await (await fetch(base+'state')).json()).settings.pixel_pets,false);
    await evaluate("(()=>{const e=document.querySelector('[data-setting-label=\"Thú pixel\"]');e.checked=true;e.dispatchEvent(new Event('change'))})()");
    const beforeScroll = await evaluate("document.querySelector('[data-agy-custom-themes-layer]').getBoundingClientRect().toJSON()");
    await evaluate("document.querySelector('.scroll').scrollTop=500"); await sleep(100);
    assert.deepEqual(await evaluate("document.querySelector('[data-agy-custom-themes-layer]').getBoundingClientRect().toJSON()"), beforeScroll);
    await evaluate("window.open=()=>{window.externalSettingsOpened=true};document.querySelector('#agy-custom-themes-launch').click()");
    assert.equal(await evaluate("!!window.externalSettingsOpened"), false);
    assert.equal(await evaluate("document.querySelector('#agy-themes-settings').open"), true);
    if(process.env.AGY_THEMES_TEST_VIDEO){
      await sleep(150);
      assert.equal(await evaluate("document.querySelector('[data-agy-custom-themes-layer] video').paused"),false);
      const t=await evaluate("document.querySelector('[data-agy-custom-themes-layer] video').currentTime");
      await sleep(200);
      assert.notEqual(await evaluate("document.querySelector('[data-agy-custom-themes-layer] video').currentTime"),t);
    }
    if(process.env.AGY_THEMES_TEST_VIDEO){
      await evaluate("window.testNativeActivity=true;window.dispatchEvent(new Event('blur'))");await sleep(650);
      assert.equal(await evaluate("document.querySelector('[data-agy-custom-themes-layer] video').paused"),false,'Internal focus loss while host stays foreground must keep playing');
      await evaluate("(()=>{const v=document.querySelector('[data-agy-custom-themes-layer] video');window.recoveryVideo=v;window.oldCurrentTime=Object.getOwnPropertyDescriptor(v,'currentTime');window.oldDuration=Object.getOwnPropertyDescriptor(v,'duration');window.oldQuality=v.getVideoPlaybackQuality;let time=7.457;Object.defineProperty(v,'duration',{configurable:true,get:()=>7.7});Object.defineProperty(v,'currentTime',{configurable:true,get:()=>time,set:value=>{time=value;window.recoverySeek=value;window.recoverySeeks.push(value)}});v.getVideoPlaybackQuality=()=>({totalVideoFrames:123});window.recoverySeek=null;window.recoverySeeks=[]})()");
      await sleep(3300);
      assert.equal(await evaluate("window.recoverySeeks.includes(0)"),true,'Stuck decoded loop boundary is rewound by progress watchdog');
      await evaluate("(()=>{const v=window.recoveryVideo;delete v.currentTime;delete v.duration;v.getVideoPlaybackQuality=window.oldQuality;v.currentTime=0;v.play()})()");
      await evaluate("window.testNativeActivity=false");await sleep(650);
      assert.equal(await evaluate("document.querySelector('[data-agy-custom-themes-layer] video').paused"),true,'Host in background pauses');
      await evaluate("window.testNativeActivity=true");await sleep(650);
      assert.equal(await evaluate("document.querySelector('[data-agy-custom-themes-layer] video').paused"),false,'Host returns without a renderer focus event');
      await evaluate("window.testNativeActivity=null;window.dispatchEvent(new Event('focus'))");await sleep(650);
    }
    await evaluate("document.body.classList.add('light')");await sleep(100);
    assert.equal(await evaluate("document.querySelector('#agy-themes-settings').getAttribute('data-hw-tone')"),'light');
    assert.equal(await evaluate("getComputedStyle(document.querySelector('#agy-custom-themes-panel')).color"),'rgb(23, 35, 59)');
    await evaluate("document.body.classList.remove('light')");await sleep(100);
    assert.equal(await evaluate("(()=>{const r=document.querySelector('#agy-themes-settings').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()"), true);
    assert.equal(await evaluate("document.querySelector('#agy-themes-settings [data-setting-label=\"Kiểu gradient\"]')!==null"), true);
    await evaluate("(()=>{const c=document.querySelector('#agy-themes-settings [data-setting-label=\"Bật nền\"]');c.checked=false;c.dispatchEvent(new Event('change'));})()");
    assert.equal(await evaluate("document.querySelector('[data-agy-custom-themes-layer]').hidden"), true);
    assert.equal(await evaluate("getComputedStyle(document.querySelector('#native-fade')).backgroundImage.includes('linear-gradient')"), true);
    await evaluate("(()=>{const c=document.querySelector('#agy-themes-settings [data-setting-label=\"Bật nền\"]');c.checked=true;c.dispatchEvent(new Event('change'));})()");
    assert.equal(await evaluate("document.querySelector('[data-preview-name]').getBoundingClientRect().bottom<=document.querySelector('[data-modal-preview]').getBoundingClientRect().top"), true);
    assert.equal(await evaluate("document.querySelectorAll('#agy-custom-themes-panel [role=tab]').length"),4);
    for(const index of [1,2,3,0]){
      await evaluate(`document.querySelectorAll('#agy-custom-themes-panel [role=tab]')[${index}].click()`);
      assert.equal(await evaluate("[...document.querySelectorAll('#agy-custom-themes-panel [role=tabpanel]')].filter(n=>!n.hidden).length"),1);
      assert.equal(await evaluate(`document.querySelectorAll('#agy-custom-themes-panel [role=tab]')[${index}].getAttribute('aria-selected')`),'true');
    }
    await evaluate("document.querySelector('#hw-tab-0').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))");
    assert.equal(await evaluate("document.activeElement.id"),'hw-tab-1');
    await evaluate("document.querySelector('#hw-tab-0').click()");
    for(const [lang,expected] of [['en','Appearance'],['ja','外観'],['ko','모양'],['zh','外观'],['vi','Giao diện']]){
      await evaluate(`(()=>{const e=document.querySelector('[data-setting-label="Ngôn ngữ"]');e.value='${lang}';e.dispatchEvent(new Event('change'))})()`);
      assert.equal(await evaluate("document.querySelector('#hw-tab-1').textContent"),expected);
      assert.equal(await evaluate("document.querySelector('#agy-custom-themes-panel').lang"),lang);
      for(let i=0;i<40;i++){
        if((await (await fetch(base+'state')).json()).settings.ui_language===lang)break;
        await sleep(50);
      }
      assert.equal((await (await fetch(base+'state')).json()).settings.ui_language,lang);
    }
    assert.equal(await evaluate("document.querySelector('[data-setting-label=\"Độ tối\"]').closest('label').querySelector('output').textContent"),'65%');
    for(const width of [520,760,1100]){
      await call('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:false});await sleep(100);
      assert.equal(await evaluate("(()=>{const d=document.querySelector('#agy-themes-settings'),p=document.querySelector('#agy-custom-themes-panel'),r=d.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&p.scrollWidth<=p.clientWidth+1})()"),true);
    }
    await call('Emulation.clearDeviceMetricsOverride');await sleep(100);

    const beforeModalPreview = (await (await fetch(base + 'state')).json()).library.length;
    await evaluate(stage); await sleep(150);
    assert.equal(await evaluate("document.querySelector('[data-modal-preview] img,[data-modal-preview] video').getAttribute('data-source').startsWith('blob:')"), true);
    assert.equal((await (await fetch(base + 'state')).json()).library.length, beforeModalPreview);
    await evaluate("document.querySelector('[data-candidate]').querySelectorAll('button')[1].click()");
    await evaluate("document.querySelector('#agy-themes-settings .hw-modal-header button').click()");
    for (let i=0;i<30;i++) { if (await evaluate("document.querySelector('[data-agy-custom-themes-layer] video')?.paused === false")) break; await sleep(100); }
    assert.equal(await evaluate("document.querySelector('[data-agy-custom-themes-layer] video')?.paused ?? false"), false);
    for (const width of [760, 1100]) { await call('Emulation.setDeviceMetricsOverride', { width, height: 700, deviceScaleFactor: 1, mobile: false }); await sleep(150); await verifyBounds(); assert.equal(await evaluate(quotaAligned),true); }
    // Readability must remove ancestor opacity, and glass must never blur text itself.
    for (const mode of ['dark','light']) {
      await evaluate("window.__agyCustomThemes.destroy()");
      await evaluate(`(()=>{let s=document.getElementById('native-theme-test');if(!s){s=document.createElement('style');s.id='native-theme-test';document.head.append(s)}s.textContent='body{color:#f5f7ff}.opacity-50{opacity:.5}.text-muted-foreground{color:rgb(135,136,143)}body.light{color:#111827;background:#fff}body.light .body{background:#fff}body.light .side{background:#fafafa}';document.body.classList.toggle('light',${mode === 'light'});return true})()`);
      const snapshot = "(()=>{const nodes=[document.querySelector('.agy-shell'),document.querySelector('.body'),document.querySelector('.side'),document.querySelector('.composer'),document.querySelector('#project-name'),document.querySelector('#project-name').parentElement,document.querySelector('#toolbar-paint'),document.querySelector('[data-main-content-header]')];return nodes.map(e=>{const c=getComputedStyle(e);return {rect:e.getBoundingClientRect().toJSON(),color:c.color,bg:c.backgroundColor,background:c.backgroundImage,opacity:c.opacity,shadow:c.textShadow,filter:c.filter,backdrop:c.backdropFilter,isolation:c.isolation,position:c.position,radius:c.borderRadius}})})()";
      const native = await evaluate(snapshot);
      const nativeShapeExpression="(()=>{const nodes=[document.querySelector('.side'),document.querySelector('.body'),document.querySelector('[data-main-content-header]'),document.querySelector('[data-hw-pane-frame]')||document.querySelector('.app'),document.querySelector('#test-side-portal')];return nodes.map(n=>{const s=getComputedStyle(n);return {rect:n.getBoundingClientRect().toJSON(),radius:s.borderRadius,padding:s.padding,gap:s.gap,margin:s.margin}})})()";
      const nativeShape=await evaluate(nativeShapeExpression);

      await evaluate(`AGYCustomThemes(${JSON.stringify(base)},'[data-main-content-body=true]')`); await waitForClient();await sleep(100);
      await evaluate("document.querySelector('#agy-custom-themes-launch').click()");
      await evaluate("(()=>{for(const label of ['Liquid glass','Ưu tiên chữ dễ đọc','Bật nền']){const e=document.querySelector('[data-setting-label=\"'+label+'\"]');e.checked=true;e.dispatchEvent(new Event('change'));}return true})()");
      if(process.env.AGY_THEMES_TEST_VIDEO){
        await evaluate("window.dispatchEvent(new Event('blur'))");
        assert.equal(await evaluate("[...document.querySelectorAll('video')].every(v=>v.paused)"),true);
        await evaluate("window.dispatchEvent(new Event('focus'))"); await sleep(100);
      }
      const geometry = await evaluate("document.querySelector('.composer').getBoundingClientRect().toJSON()");
      assert.ok(geometry.width < native[3].rect.width);
      const readable = await evaluate("(()=>{const e=document.querySelector('#project-name'),c=getComputedStyle(e);let o=1;for(let p=e;p;p=p.parentElement)o*=Number(getComputedStyle(p).opacity);return {opacity:o,color:c.color,shadow:c.textShadow,filter:c.filter}})()");
      assert.equal(readable.opacity,1);assert.notEqual(readable.shadow,'none');assert.equal(readable.filter,'none');
      const colors=readable.color.match(/[0-9.]+/g).map(Number);
      assert.ok(mode==='dark'?colors[0]>=240:colors[0]<40);
      assert.notEqual(await evaluate("getComputedStyle(document.querySelector('.bg-sidebar')).backdropFilter"),'none');
      assert.notEqual(await evaluate("getComputedStyle(document.querySelector('#agy-themes-settings')).backdropFilter"),'none');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.bg-sidebar')).borderTopLeftRadius"),'24px');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#toolbar-paint')).backgroundColor"),'rgba(0, 0, 0, 0)');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-main-content-header]')).borderTopRightRadius"),'20px');
      assert.equal(await evaluate("(()=>{const p=document.querySelector('#test-side-portal').getBoundingClientRect(),r=document.querySelector('.agy-inset-shell').getBoundingClientRect();return Math.abs(p.top-r.top-8)<1&&Math.abs(r.right-p.right-8)<1})()"),true);

      assert.equal(await evaluate("getComputedStyle(document.querySelector('.agy-shell')).overflow"),'visible');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#agy-themes-settings')).borderTopLeftRadius"),'30px');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#agy-themes-settings select')).borderTopLeftRadius"),'10px');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#agy-themes-settings [data-modal-preview]')).borderTopLeftRadius"),'16px');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#test-titlebar>div')).backgroundColor"),'rgba(0, 0, 0, 0)');
      await evaluate("(()=>{const m=document.createElement('div');m.id='test-native-menu';m.setAttribute('role','menu');m.innerHTML='<div role=menuitem>Rename</div>';document.body.append(m)})()");
      assert.ok(Number((await evaluate("getComputedStyle(document.querySelector('#test-native-menu')).backgroundColor")).match(/[\d.]+/g)[3])>=.95);
      await evaluate("document.querySelector('#test-native-menu').remove()");
      await evaluate("(()=>{const d=document.createElement('div');d.id='test-confirm-dialog';d.setAttribute('role','alertdialog');d.textContent='Confirm';document.body.append(d)})()");
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#test-confirm-dialog')).backgroundColor"),mode==='light'?'rgb(244, 247, 252)':'rgb(27, 34, 48)');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#test-confirm-dialog')).backgroundImage"),'none');
      await evaluate("document.querySelector('#test-confirm-dialog').remove()");
      for(const surface of ['gradient','solid','glass']) {
        await evaluate(`(()=>{const e=document.querySelector('[data-setting-label="Kiểu nền khung chat"]');e.value=${JSON.stringify(surface)};e.dispatchEvent(new Event('change'));const f=document.querySelector('[data-setting-label="Dùng màu lớp phủ hình nền"]');f.checked=false;f.dispatchEvent(new Event('change'));for(const [label,value] of [['Màu đầu khung chat','#275381'],['Màu cuối khung chat','#8451a3'],['Độ phủ khung chat','60'],['Độ mờ kính khung chat','24']]){const n=document.querySelector('[data-setting-label="'+label+'"]');n.value=value;n.dispatchEvent(new Event('input'))}})()`);
        const surfaceComputed=await evaluate("(()=>{const c=getComputedStyle(document.querySelector('[data-testid=agent-input-box]'));return {background:c.backgroundImage,color:c.backgroundColor,blur:c.backdropFilter,filter:getComputedStyle(document.querySelector('.scroll')).filter}})()");
        assert.equal(surfaceComputed.filter,'none');
        assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-hw-sidebar-surface]')).backgroundColor"),'rgba(0, 0, 0, 0)');
        assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-hw-sidebar-surface]')).backgroundImage"),'none');
        if(surface==='gradient')assert.ok(surfaceComputed.background.includes('linear-gradient'));
        else assert.equal(surfaceComputed.color,'rgba(39, 83, 129, 0.6)');
        assert.equal(surfaceComputed.blur,surface==='glass'?'blur(24px) saturate(1.45)':'none');

      }
      assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-main-content-body]'),'::before').content"),'none');
      await evaluate("(()=>{const e=document.querySelector('[data-setting-label=\"Độ mờ thanh bên\"]');e.value='7';e.dispatchEvent(new Event('input'))})()");
      assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-hw-sidebar-surface]')).backdropFilter"),'blur(7px) saturate(1.25)');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-main-content-header]')).backdropFilter"),'blur(7px) saturate(1.25)');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#test-titlebar')).backdropFilter"),'blur(7px) saturate(1.25)');
      await sleep(400);
      assert.equal((await (await fetch(base+'state')).json()).settings.sidebar_blur,7);
      const verifySurfaceShells = "(()=>{const c=document.querySelector('[data-testid=agent-input-box]');return [...c.querySelectorAll('.surface-composer,.surface-composer-card')].every(n=>getComputedStyle(n).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(n).boxShadow==='none')})()";
      assert.equal(await evaluate(verifySurfaceShells),true);
      assert.equal(await evaluate("(()=>{const s=document.querySelector('[data-hw-sidebar-surface]').getBoundingClientRect(),t=document.querySelector('#test-sidebar-toolbar'),g=t.firstElementChild.getBoundingClientRect(),r=t.getBoundingClientRect();return Math.abs((g.left+g.right-s.left-s.right)/2)<1&&Math.abs((g.top+g.bottom-r.top-r.bottom)/2)<1&&Math.abs(r.top-s.top)<1})()"),true);

      assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-testid=agent-input-box]')).borderRadius"),'24px');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-testid=agent-input-box]')).backgroundColor"),'rgba(39, 83, 129, 0.6)');
      await sleep(300);
      const persisted=(await (await fetch(base+'state')).json()).settings;
      assert.equal(persisted.chat_opacity,60); assert.equal(persisted.chat_tint_start,'#275381');
      await evaluate("(()=>{const e=document.querySelector('[data-setting-label=\"Liquid glass\"]');e.checked=false;e.dispatchEvent(new Event('change'))})()");
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.bg-sidebar')).backdropFilter"),'none');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-main-content-body]')).marginBottom"),'0px');
      assert.deepEqual((await evaluate(nativeShapeExpression)).filter((_,i)=>i!==1),nativeShape.filter((_,i)=>i!==1));
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#test-side-portal>div')).backgroundColor"),'rgba(0, 0, 0, 0)');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.side')).boxShadow"),'none');

      assert.equal(await evaluate(verifySurfaceShells),true);
      assert.equal(await evaluate("(()=>{const s=document.querySelector('[data-hw-sidebar-surface]').getBoundingClientRect(),t=document.querySelector('#test-sidebar-toolbar'),g=t.firstElementChild.getBoundingClientRect(),r=t.getBoundingClientRect();return Math.abs((g.left+g.right-s.left-s.right)/2)<1&&Math.abs((g.top+g.bottom-r.top-r.bottom)/2)<1&&Math.abs(r.top-s.top)<1})()"),true);

      assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-testid=agent-input-box]')).borderRadius"),'24px');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#test-titlebar>div')).backgroundColor"),'rgba(0, 0, 0, 0)');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-testid=agent-input-box]')).backgroundColor"),'rgba(39, 83, 129, 0.6)');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-testid=agent-input-box]')).backdropFilter"),'blur(24px) saturate(1.45)');
      assert.equal(await evaluate("document.querySelector('[data-setting-label=\"Độ mờ kính khung chat\"]').disabled"),false);
      assert.equal(await evaluate("document.querySelector('[data-agy-custom-themes-layer]').hidden"),false);

      await evaluate("(()=>{const e=document.querySelector('[data-setting-label=\"Ưu tiên chữ dễ đọc\"]');e.checked=false;e.dispatchEvent(new Event('change'))})()");
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#project-name').parentElement).opacity"),'0.5');
      await evaluate("(()=>{for(const label of ['Liquid glass','Ưu tiên chữ dễ đọc']){const e=document.querySelector('[data-setting-label=\"'+label+'\"]');e.checked=true;e.dispatchEvent(new Event('change'));}const e=document.querySelector('[data-setting-label=\"Bật nền\"]');e.checked=false;e.dispatchEvent(new Event('change'));return true})()"); await sleep(250);
      assert.deepEqual(await evaluate(snapshot),native);
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.surface-composer')).backgroundColor"),'rgb(13, 13, 17)');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.surface-composer-card')).backgroundColor"),'rgb(21, 21, 26)');
      assert.equal(await evaluate("document.documentElement.hasAttribute('data-agy-themes-glass-active')"),false);
      assert.equal(await evaluate("document.querySelector('#agy-themes-settings').open"),true);
      await evaluate("document.querySelector('#agy-themes-settings').close();document.querySelector('#agy-custom-themes-launch').click()");
      assert.equal(await evaluate("document.querySelector('#agy-themes-settings').open"),true);
      await evaluate("(()=>{const e=document.querySelector('[data-setting-label=\"Bật nền\"]');e.checked=true;e.dispatchEvent(new Event('change'));document.querySelector('#agy-themes-settings').close()})()"); await sleep(250);
    }
    // New AGY chrome: draggable titlebar, renamed app menu and native window-control reserve.
    await evaluate("window.__agyCustomThemes.destroy()");
    await evaluate(`(()=>{document.querySelector('.tools').style.display='none';document.querySelector('[data-main-content-body]').style.cssText='margin-bottom:8px;border-radius:12px';const inset=document.querySelector('.agy-inset-shell');inset.style.setProperty('--titlebar-row-height','46px');const header=document.querySelector('[data-main-content-header]');header.style.cssText='app-region:drag;min-height:46px;padding-top:4px';header.firstElementChild.style.cssText='app-region:drag;height:100%;min-height:40px;padding-right:104px';document.querySelector('[data-testid=app-icon-new-conversation-button]').setAttribute('data-testid','app-logo-menu-trigger');const left=document.querySelector('#test-sidebar-toolbar');left.style.height='46px';left.style.paddingTop='4px';left.style.boxSizing='border-box';document.querySelector('#test-side-portal').style.height='46px';document.querySelector('#test-side-portal').innerHTML='<div data-testid="window-controls-reserve" style="width:104px;height:46px;app-region:drag"></div>'})()`);
    await evaluate(`AGYCustomThemes(${JSON.stringify(base)},'[data-main-content-body=true]')`);await waitForClient();await sleep(100);
    for(const enabled of [true,false]){
      await evaluate(`(()=>{const g=document.querySelector('[data-setting-label="Liquid glass"]');g.checked=${enabled};g.dispatchEvent(new Event('change'))})()`);await sleep(100);
      assert.equal(await evaluate("getComputedStyle(document.querySelector('#agy-custom-themes-launch')).getPropertyValue('app-region')"),'no-drag');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-main-content-header]')).getPropertyValue('app-region')"),'drag');
      assert.equal(await evaluate("(()=>{const s=document.querySelector('[data-hw-sidebar-surface]').getBoundingClientRect(),g=document.querySelector('#test-sidebar-toolbar>div').getBoundingClientRect(),h=document.querySelector('[data-main-content-header]').getBoundingClientRect(),r=document.querySelector('#test-side-portal').getBoundingClientRect();return Math.abs((g.left+g.right-s.left-s.right)/2)<1&&Math.abs((g.top+g.bottom-h.top-h.bottom)/2-2)<1&&Math.abs(h.top-r.top)<1})()"),true);
      assert.equal(await evaluate("(()=>{const g=document.querySelector('#test-sidebar-toolbar>div').getBoundingClientRect(),c=(g.top+g.bottom)/2;return [...document.querySelectorAll('[data-main-content-header] button')].every(b=>{const r=b.getBoundingClientRect();return Math.abs((r.top+r.bottom)/2-c)<1})})()"),true);
      if(enabled) assert.equal(await evaluate("(()=>{const h=document.querySelector('[data-main-content-header]').getBoundingClientRect(),r=document.querySelector('#test-side-portal').getBoundingClientRect();return Math.abs(h.right-r.right)<1&&Math.abs(h.top-document.querySelector('.agy-inset-shell').getBoundingClientRect().top-8)<1})()"),true);
      if(!enabled) assert.equal(await evaluate("(()=>{const b=document.querySelector('[data-main-content-body]'),r=b.getBoundingClientRect(),p=b.parentElement.getBoundingClientRect();return Math.abs(r.bottom-p.bottom)<1&&getComputedStyle(b).borderRadius==='0px'})()"),true);
      const launchRect=await evaluate("document.querySelector('#agy-custom-themes-launch').getBoundingClientRect().toJSON()");
      const x=launchRect.x+launchRect.width/2,y=launchRect.y+launchRect.height/2;
      await call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});
      await call('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});
      assert.equal(await evaluate("document.querySelector('#agy-themes-settings').open"),true);
      await evaluate("document.querySelector('#agy-themes-settings').close()");
    }
    await sleep(500); // Let the last appearance change persist before refreshing the library.
    // Two-frame synthetic GIF: backgrounding releases the animated image source too.
    const gif=Buffer.from('4749463839610100010080000028518cca527321ff0b4e45545343415045322e30030100000021f904000a0000002c000000000100010000020244010021f904000a0000002c00000000010001000002024c01003b','hex');
    const gifName=(await (await fetch(base+'upload/generated-animation.gif',{method:'POST',body:gif})).json()).name;
    await evaluate("document.dispatchEvent(new Event('visibilitychange'))");
    for(let i=0;i<60;i++){if(await evaluate(`!!document.querySelector('[data-setting-label=\"Chọn nền\"] option[value=\"${gifName}\"]')`))break;await sleep(50)}
    await evaluate(`(()=>{const e=document.querySelector('[data-setting-label=\"Chọn nền\"]');e.value=${JSON.stringify(gifName)};e.dispatchEvent(new Event('change'))})()`);
    for(let i=0;i<60;i++){if(await evaluate("document.querySelector('[data-agy-custom-themes-layer] img')?.naturalWidth===1"))break;await sleep(50)}
    assert.equal(await evaluate("document.querySelector('[data-agy-custom-themes-layer] img').naturalWidth"),1);
    await evaluate("document.querySelector('#agy-custom-themes-launch').click()");
    assert.equal(await evaluate("document.querySelector('[data-agy-custom-themes-layer] img').hasAttribute('src')"),true);
    await evaluate("document.querySelector('#agy-themes-settings').close()");
    for(const rate of [30,0]){
      await evaluate(`(()=>{const e=document.querySelector('[data-setting-label="FPS hình nền"]');e.value='${rate}';e.dispatchEvent(new Event('change'))})()`);await sleep(100);
      await evaluate("window.dispatchEvent(new Event('blur'))");
      assert.equal(await evaluate("document.querySelector('[data-agy-custom-themes-layer] img').hasAttribute('src')"),false);
      assert.equal(await evaluate("!!document.querySelector('[data-agy-custom-themes-layer] canvas')"),true);
      await evaluate("window.dispatchEvent(new Event('focus'))");await sleep(100);
      assert.equal(await evaluate("document.querySelector('[data-agy-custom-themes-layer] img').hasAttribute('src')"),true);
      assert.equal(await evaluate("!!document.querySelector('[data-agy-custom-themes-layer] canvas')"),rate!==0);
    }
    await evaluate("window.__agyCustomThemes.destroy()");
    assert.equal(await evaluate("document.querySelector('.agy-shell').hasAttribute('data-agy-custom-themes-root')"), false);
    assert.equal(await evaluate("document.querySelector('#agy-themes-quota')"),null);
    assert.equal(await evaluate("document.querySelector('#agy-themes-pets')"),null);
    assert.equal(await evaluate("getComputedStyle(document.querySelector('#native-fade')).backgroundImage.includes('linear-gradient')"), true);
    await call('Browser.close');
  } finally {
    socket?.close(); await stop(edge); await stop(server);
    await fs.rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
});
