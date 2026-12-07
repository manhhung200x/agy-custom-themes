// Isolated, synthetic UI recordings; never connect to the user's AGY/session/media.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const temporary = await fs.mkdtemp(path.join(os.tmpdir(), 'agy-themes-demo-'));
const destination = path.join(repo, 'docs', 'demos');
const executable = process.env.AGY_THEMES_EXE || path.join(repo, 'dist', 'agy-custom-themes.exe');
const browser = process.env.AGY_THEMES_BROWSER || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let server, edge, socket;
async function stop(child) {
  if (!child || child.exitCode !== null) return;
  const exited = new Promise(resolve => child.once('exit', resolve));
  child.kill(); await exited;
}
try {
  await fs.mkdir(destination, { recursive: true });
  const data = path.join(temporary, 'app');
  server = spawn(executable, ['serve', '--data', data], { windowsHide: true, stdio: 'ignore' });
  let base;
  for (let i = 0; i < 100; i++) {
    try { base = JSON.parse(await fs.readFile(path.join(data, 'session.json'), 'utf8')).base; break; }
    catch { await sleep(50); }
  }
  if (!base) throw Error('Demo server did not start');
  const profile = path.join(temporary, 'browser');
  edge = spawn(browser, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
  let port;
  for (let i = 0; i < 150; i++) {
    try { port = (await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split(/\r?\n/)[0]; break; }
    catch { await sleep(50); }
  }
  const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(p => p.type === 'page');
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  socket.onmessage = e => {
    const result = JSON.parse(e.data), handler = pending.get(result.id);
    if (handler) { pending.delete(result.id); result.error ? handler.reject(Error(result.error.message)) : handler.resolve(result.result); }
  };
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const next = ++id, timeout = setTimeout(() => { pending.delete(next); reject(Error(`CDP timeout: ${method}`)); }, 30000);
    pending.set(next, { resolve: value => { clearTimeout(timeout); resolve(value); }, reject: error => { clearTimeout(timeout); reject(error); } });
    socket.send(JSON.stringify({ id: next, method, params }));
  });
  const evaluate = async expression => {
    const result = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
    return result.result.value;
  };
  await call('Emulation.setDeviceMetricsOverride', { width: 1040, height: 760, deviceScaleFactor: 1, mobile: false });
  await call('Emulation.setFocusEmulationEnabled', { enabled: true });
  await call('Page.navigate', { url: base }); await sleep(250);
  const tests = await fs.readFile(path.join(repo, 'tests', 'client.test.mjs'), 'utf8');
  const literal = tests.match(/const fixture = ('(?:\\.|[^'])*');/)[1];
  let fixture = vm.runInNewContext(literal);
  fixture = fixture.replace('<aside class="side bg-sidebar">', '<div style="width:180px;flex:none;display:flex"><aside class="side bg-sidebar">').replace('</aside><section class=app>', '</aside></div><section class=app>');
  fixture = fixture.replace('Conversation', 'Sample workspace').replace('Projects', 'Workspace').replace('>code<', '>AGY Custom Themes demo<').replace('>Gemini<', '>Gemini · Demo<');
  fixture = '<div class=agy-shell style="display:flex;flex-direction:column;width:100%;height:100%"><div style="height:30px;flex:none"><div class="bg-[var(--shell-canvas)]" style="height:100%;padding:6px 14px;box-sizing:border-box;background:#111114;font-size:12px">AGY Custom Themes · Demo workspace</div></div><div class=agy-inset-shell style="position:relative;display:flex;flex:1;min-height:0">' + fixture + '</div></div><style>body{color:#f4f7fd;background:#11141e}.side{width:100%!important}.body{padding:0}.scroll{padding:28px;box-sizing:border-box}.composer{padding:16px}.tools{width:0}.head{box-sizing:border-box}.toolbar{padding:0 8px}#native-tool{color:inherit;background:transparent;border:0}.surface-composer,.surface-composer-card{border-radius:16px}textarea{box-sizing:border-box;width:100%;border:0;background:transparent;color:inherit;resize:none;height:32px}.agy-composer-footer button{background:transparent;color:inherit;border:0;font:12px system-ui}.scroll>div{height:100%!important}#project-name{display:block;padding:20px 12px}.side>a{padding:10px 12px}.agy-shell{font-family:Segoe UI,system-ui}</style>';
  const frame = (await call('Page.getFrameTree')).frameTree.frame.id;
  await call('Page.setDocumentContent', { frameId: frame, html: fixture });
  // Generate an original abstract wallpaper inside the isolated browser.
  const png = await evaluate(`(()=>{const c=document.createElement('canvas');c.width=1040;c.height=760;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,1040,760);g.addColorStop(0,'#15364c');g.addColorStop(.5,'#26335d');g.addColorStop(1,'#663949');x.fillStyle=g;x.fillRect(0,0,1040,760);for(const [cx,cy,r,color] of [[160,150,300,'#49b6bf'],[870,630,370,'#c46886']]){const a=x.createRadialGradient(cx,cy,0,cx,cy,r);a.addColorStop(0,color+'66');a.addColorStop(1,color+'00');x.fillStyle=a;x.fillRect(0,0,1040,760)}x.strokeStyle='#ffffff16';for(let i=0;i<8;i++){x.beginPath();x.ellipse(650,420,200+i*26,100+i*18,-.5,0,Math.PI*2);x.stroke()}return c.toDataURL('image/png').split(',')[1]})()`);
  const media = await (await fetch(base + 'upload/agy-themes-demo.png', { method: 'POST', body: Buffer.from(png, 'base64') })).json();
  const defaults = (await (await fetch(base + 'state')).json()).settings;
  const demoSettings = { ...defaults, selected: media.name, dim: 10, readability: false, glass: true };
  await fetch(base + 'settings', { method: 'POST', body: JSON.stringify(demoSettings) });
  await evaluate(await fs.readFile(path.join(repo, 'web', 'client.js'), 'utf8'));
  await evaluate(`AGYCustomThemes(${JSON.stringify(base)},'[data-main-content-body=true]')`); await sleep(350);
  await evaluate(`document.querySelector('[data-testid=agent-input-box]').__reactFiber$demo={memoizedProps:{value:{userStatus:{cascadeModelConfigData:{clientModelConfigs:[{label:'Gemini (High)',quotaInfo:{remainingFraction:.724}},{label:'Claude',quotaInfo:{remainingFraction:.46}}]}}}}}`);
  await evaluate(`(()=>{const c=document.createElement('div');c.id='demo-cursor';c.style.cssText='position:fixed;left:960px;top:700px;width:14px;height:14px;border:2px solid white;border-radius:50%;background:#c8758c88;box-shadow:0 0 0 3px #0004;pointer-events:none;z-index:2147483647';document.body.append(c)})()`);
  const setting = label => `[data-setting-label=${JSON.stringify(label)}]`;
  let directory, count = 0, cursor = { x: 960, y: 700 }, recording = false;
  async function capture() {
    if (!recording) return;
    let result;
    for (let attempt = 0; attempt < 2; attempt++) {
      try { result = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, optimizeForSpeed: true }); break; }
      catch (error) { if (attempt) throw error; await sleep(300); }
    }
    await fs.writeFile(path.join(directory, String(count++).padStart(4, '0') + '.png'), Buffer.from(result.data, 'base64'));
    await sleep(75);
  }
  async function hold(frames = 7) {
    if (!recording) return;
    await capture();
    // UI and source wallpaper are static during a hold; repeat its frame without
    // forcing the headless compositor to rasterize identical glass surfaces.
    const still = path.join(directory, String(count - 1).padStart(4, '0') + '.png');
    for (let i = 1; i < frames; i++) {
      await fs.copyFile(still, path.join(directory, String(count++).padStart(4, '0') + '.png'));
    }
  }
  async function action(selector, value) {
    const box = await evaluate(`(()=>{const n=document.querySelector(${JSON.stringify(selector)});if(!n)throw Error('Missing demo control');n.scrollIntoView({block:'nearest'});const r=n.getBoundingClientRect();if(!r.width||!r.height)throw Error('Hidden demo control');return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
    const old = cursor;
    for (let i = 1; i <= 2; i++) { cursor = { x: old.x + (box.x - old.x) * i / 2, y: old.y + (box.y - old.y) * i / 2 }; await evaluate(`Object.assign(document.querySelector('#demo-cursor').style,{left:'${cursor.x}px',top:'${cursor.y}px'})`); await capture(); }
    await evaluate(`(()=>{const n=document.querySelector(${JSON.stringify(selector)});${value === undefined ? 'n.click()' : `if(n.type==='checkbox')n.checked=${JSON.stringify(value)};else n.value=${JSON.stringify(value)};n.dispatchEvent(new Event(n.type==='range'||n.type==='color'?'input':'change'))`}})()`);
    await sleep(220); await hold();
  }
  const open = async () => { if (!await evaluate('document.querySelector("#agy-themes-settings").open')) await action('#agy-custom-themes-launch'); };
  const scenarios = [
    ['01-settings-tabs', async () => { await open(); await action('#hw-tab-1'); await action('#hw-tab-2'); await action('#hw-tab-0'); }],
    ['02-languages', async () => { await open(); for (const language of ['en','ja','ko','zh','vi']) await action(setting('Ngôn ngữ'), language); }],
    ['03-chat-colors', async () => { await open(); await action('#hw-tab-1'); await action(setting('Dùng màu lớp phủ hình nền'), false); await action(setting('Kiểu nền khung chat'), 'gradient'); await action(setting('Màu đầu khung chat'), '#285b71'); await action(setting('Màu cuối khung chat'), '#914b6e'); for (const opacity of [25,45,65]) await action(setting('Độ phủ khung chat'), String(opacity)); await action(setting('Kiểu nền khung chat'), 'glass'); for (const blur of [4,16,30]) await action(setting('Độ mờ kính khung chat'), String(blur)); }],
    ['04-glass-on-off', async () => { await open(); await action('#hw-tab-1'); for(const enabled of [false,true]){await action(setting('Liquid glass'),enabled);await action('#agy-themes-settings .hw-modal-header button');await hold(12);await open();} }],
    ['05-frame-rate', async () => { await open(); await action('#hw-tab-2'); for(const rate of ['30','60','120','0']) await action(setting('FPS hình nền'),rate); }],
    ['06-quota-details', async () => { await open(); await action('#agy-themes-settings .hw-modal-header button'); await sleep(2200);await action('#agy-themes-quota button');await hold(12);await action('#agy-themes-quota button'); }],
  ];
  const selected = process.env.AGY_THEMES_DEMO_CASES?.split(',');
  for (const [name, scenario] of scenarios.filter(([name]) => !selected || selected.includes(name))) {
    // Rehearse each workflow first; reconstruct the injector to restore defaults/tab state.
    async function reset() {
      await evaluate('window.__agyCustomThemes.destroy()');
      await fetch(base + 'settings', { method: 'POST', body: JSON.stringify(demoSettings) });
      await evaluate(`AGYCustomThemes(${JSON.stringify(base)},'[data-main-content-body=true]')`); await sleep(300);
    }
    await reset(); await scenario(); console.log(`Rehearsed ${name}`);
    await reset(); directory = path.join(temporary, name); await fs.mkdir(directory); count = 0; recording = true;
    await scenario(); await hold(8); recording = false;
    const encoder = spawn(process.env.AGY_THEMES_PYTHON || 'python', [path.join(repo, 'scripts', 'encode-demo-gif.py'), directory, path.join(destination, name + '.gif')], { windowsHide: true, stdio: 'inherit' });
    if (await new Promise(resolve => encoder.once('exit', resolve)) !== 0) throw Error(`GIF encoding failed: ${name}`);
  }
  console.log('Selected synthetic GIF demos recorded and decoded successfully.');
} finally {
  socket?.close(); await stop(edge); await stop(server);
}
