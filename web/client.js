function HungWallpaper(base, selector) {
  'use strict';
  if (!document.body || !document.head) {
    document.addEventListener('DOMContentLoaded', () => HungWallpaper(base, selector), { once: true }); return;
  }
  window.__hungWallpaper?.destroy();
  const standalone = selector === '#preview' && location.href.startsWith(base);
  const session = new AbortController(), own = new Set();
  let settings = null, root = null, viewport = null, layer = null, media = null, shade = null;
  let previewMedia = null;
  let needsPosition = false;
  let observer = null, resizeObserver = null, raf = 0, refreshTimer = null, saveTimer = null;
  let saving = false, stopped = false, revision = 0, pendingFile = null, previewUrl = null, stagedPreview = false;
  const events = { signal: session.signal };
  let quotaReadAt = 0, quotaSignature = '';
  function el(tag, attrs = {}, text = '') {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([name, value]) => node.setAttribute(name, value));
    node.textContent = text; return node;
  }
  function status(text = '') { message.textContent = text; message.hidden = !text; }
  async function api(path, options = {}) {
    const response = await fetch(base + path, { ...options, credentials: 'omit', signal: session.signal });
    if (!response.ok) throw Error('Không thực hiện được (' + response.status + ')');
    return response.json();
  }
  const style = el('style');
  style.textContent = [
    '[data-hung-wallpaper-root][data-hw-full],[data-hung-wallpaper-root][data-hw-preview-active]{isolation:isolate!important}',
    '[data-hung-wallpaper-root][data-hw-full]{background:transparent!important}',
    '[data-hung-wallpaper-root][data-hw-relative]{position:relative!important}',
    '[data-hung-wallpaper-layer]{position:absolute;z-index:-1;overflow:hidden;pointer-events:none;background:#10131b;contain:paint}',
    '[data-hung-wallpaper-root][data-hw-full] [data-hung-wallpaper-layer]{position:fixed;inset:0}',
    '[data-hw-full] [data-main-content-body],[data-hw-full] [data-side-panel-body],[data-hw-full] .bg-sidebar,[data-hw-full] .agy-inset-shell{background-color:transparent!important}',
    '[data-hw-full] [data-hw-native-fade]{background-image:none!important}',
    '[data-hung-wallpaper-layer]>video,[data-hung-wallpaper-layer]>img{position:absolute;inset:0;height:100%;width:100%;display:block}',
    '[data-hw-shade]{position:absolute;inset:0;pointer-events:none}',
    '[data-hw-readable][data-hw-tone="dark"]{--hw-text-shadow:0 1px 2px #000,0 0 4px #000b;--hw-readable-fg:#f8faff;--hw-readable-muted:#eef2f8}',
    '[data-hw-readable][data-hw-tone="light"]{--hw-text-shadow:0 1px 1px #fffc;--hw-readable-fg:#111827;--hw-readable-muted:#253248}',
    '[data-hw-readable] [data-testid="agent-response"] :where(p,li,td,th,h1,h2,h3,h4,blockquote),[data-hw-readable] [data-testid="user-message"],[data-hw-readable] .bg-sidebar{color:var(--hw-readable-fg)!important;text-shadow:var(--hw-text-shadow)!important}',
    '[data-hw-readable] .bg-sidebar :where(a,button,span,p,h2,h3,label),[data-hw-readable] [data-main-content-header] :where(a,button,span){text-shadow:var(--hw-text-shadow)!important}',
    '[data-hw-readable] .bg-sidebar :where(.text-muted-foreground,.text-secondary-foreground,.text-foreground){color:var(--hw-readable-muted)!important}',
    '[data-hw-readable] .bg-sidebar :where(.opacity-50,.opacity-60,.opacity-70,.opacity-75){opacity:1!important}',
    '[data-hw-readable] .bg-sidebar [data-hw-project-label]{color:var(--hw-readable-fg)!important;font-weight:600!important;opacity:1!important}',
    '[data-redrum-glass-active]{--hw-glass-fg:#f4f7fd;--hw-glass-bg:rgba(20,27,43,.76);--hw-glass-control:rgba(38,47,67,.64);--hw-glass-edge:rgba(255,255,255,.24);--hw-glass-highlight:rgba(255,255,255,.16);--hw-glass-shadow:0 10px 32px #0003;--hw-glass-reflection:linear-gradient(135deg,rgba(255,255,255,.16),rgba(255,255,255,.025) 45%,rgba(130,180,255,.06))}',
    '[data-redrum-glass-active][data-redrum-glass-tone="light"]{--hw-glass-fg:#142034;--hw-glass-bg:rgba(250,253,255,.82);--hw-glass-control:rgba(255,255,255,.7);--hw-glass-edge:rgba(255,255,255,.9);--hw-glass-highlight:rgba(255,255,255,.9);--hw-glass-shadow:0 8px 28px #18345125;--hw-glass-reflection:linear-gradient(135deg,rgba(255,255,255,.7),rgba(255,255,255,.1) 50%,rgba(150,190,235,.1))}',
    '[data-hw-glass] .bg-sidebar,[data-hw-glass] [data-main-content-header],[data-hw-glass] [data-testid="agent-input-box"], [data-redrum-glass-active] :where([role="menu"],[role="dialog"]:not(#redrum-settings),.settings-modal-container){background-color:var(--hw-glass-bg)!important;background-image:var(--hw-glass-reflection)!important;backdrop-filter:blur(12px) saturate(135%);box-shadow:inset 0 1px 0 var(--hw-glass-highlight),inset 0 0 0 1px var(--hw-glass-edge),var(--hw-glass-shadow);color:var(--hw-glass-fg)}',
    '[data-hw-glass] [data-main-content-body],[data-hw-glass] [data-side-panel-body]{background-image:linear-gradient(145deg,rgba(255,255,255,.06),rgba(255,255,255,.015))!important;box-shadow:inset 0 1px 0 var(--hw-glass-highlight),inset 0 0 0 1px var(--hw-glass-edge)}',
    '[data-hw-glass] [data-testid="agent-input-box"]{border-radius:16px}',
    '[data-hw-glass] .bg-sidebar :where(a,button){border-radius:8px}',
    '[data-hw-glass] .bg-sidebar :where(a,button):hover,[data-hw-glass] [data-testid="pane-titlebar-toolbar"] button:hover{background-color:var(--hw-glass-control)!important;box-shadow:inset 0 0 0 1px var(--hw-glass-edge)}',
    '[data-hw-glass] .bg-sidebar a[aria-current="page"],[data-hw-glass] .bg-sidebar [data-state="active"]{background-color:var(--hw-glass-control)!important}',
    '#hung-wallpaper-launch{font:13px system-ui;cursor:pointer;flex:none;box-sizing:border-box}',
    '#redrum-quota{position:fixed;z-index:20;display:flex;align-items:center;justify-content:safe flex-end;gap:6px;height:20px;overflow-x:auto;overflow-y:hidden;white-space:nowrap;scrollbar-width:none;font:11px/18px system-ui;color:inherit;pointer-events:auto}',
    '#redrum-quota[hidden],#redrum-quota-details[hidden]{display:none}#redrum-quota button{display:flex;align-items:center;gap:5px;flex:none;border:1px solid #91a6c12e;border-radius:999px;padding:0 7px;height:20px;font:inherit;color:inherit;background:#202735eb;cursor:pointer}#redrum-quota button:hover{border-color:#9dcfff99}#redrum-quota button:focus-visible{outline:2px solid #9acfff;outline-offset:-2px}#redrum-quota [data-low]{color:#f5b980}',
    '#redrum-quota [data-ring]{width:9px;height:9px;border-radius:50%;background:conic-gradient(currentColor var(--quota-fill),#91a6c133 0);mask:radial-gradient(transparent 45%,#000 50%);flex:none}',
    '#redrum-quota-details{position:fixed;z-index:10000;box-sizing:border-box;width:320px;max-width:calc(100vw - 24px);max-height:300px;overflow:auto;padding:14px;border:1px solid #a1bad54d;border-radius:18px;background:#172030f5;color:#f3f7ff;font:12px/1.5 system-ui;box-shadow:0 12px 36px #0005}#redrum-quota-details h3{font:600 13px system-ui;margin:0 0 10px}#redrum-quota-details p{margin:10px 0}#redrum-quota-details small{display:block;opacity:.8}',
    '[data-redrum-glass-active] #redrum-quota{color:var(--hw-glass-fg);text-shadow:0 1px 2px #0006}',
    '[data-redrum-glass-active] #redrum-quota button,[data-redrum-glass-active] #redrum-quota-details{background-color:var(--hw-glass-bg);background-image:var(--hw-glass-reflection);color:var(--hw-glass-fg);backdrop-filter:blur(16px) saturate(140%);box-shadow:inset 0 1px 0 #ffffff35,inset 0 -1px 0 #a8caff20}',
    '#hung-wallpaper-launch[data-host]{position:static;width:28px;height:28px;padding:0;margin:0 4px;border:0;border-radius:6px;background:transparent;color:inherit}',
    '#hung-wallpaper-launch[data-host]:hover{background:#8882}',
    '#hung-wallpaper-launch:not([data-host]){padding:9px 12px;border:1px solid #414955;border-radius:8px;background:#202733;color:#f3f5f8;width:100%;margin-bottom:12px}',
    '#hung-wallpaper-panel{box-sizing:border-box;min-width:0;color:#edf1f7;font:14px/1.5 system-ui}',
    '#hung-wallpaper-panel[hidden]{display:none}',
    '#hung-wallpaper-panel label{display:grid;gap:6px;margin:14px 0}',
    '#hung-wallpaper-panel .hw-check{display:flex;align-items:center;gap:8px}',
    '#hung-wallpaper-panel select,#hung-wallpaper-panel button{box-sizing:border-box;min-width:0;width:100%;padding:9px;border:1px solid #414955;border-radius:8px;background:#202733;color:#f3f5f8;font:inherit}',
    '#hung-wallpaper-panel input[type=range]{width:100%;margin:0;accent-color:#bd5265}',
    '#hung-wallpaper-panel input[type=color]{width:100%;height:36px;padding:3px;border:1px solid #414955;border-radius:6px;background:#202733}',
    '#hung-wallpaper-panel .hw-colors{display:grid;grid-template-columns:1fr 1fr;gap:12px}',
    '#hung-wallpaper-panel [data-candidate]{margin:14px 0;padding:12px;border:1px solid #9a5260;border-radius:10px;background:#1a202a}',
    '#hung-wallpaper-panel [data-candidate][hidden]{display:none}',
    '#hung-wallpaper-panel [data-candidate] strong{overflow-wrap:anywhere}',
    '#hung-wallpaper-panel [data-candidate] img,#hung-wallpaper-panel [data-candidate] video{width:100%;max-height:170px;object-fit:contain;display:block;margin:8px 0}',
    '#hung-wallpaper-panel .hw-actions{display:flex;gap:8px}',
    '#hung-wallpaper-panel [role=status]{color:#f5c6cd;display:block;margin-top:12px}',
    '#hung-wallpaper-panel [role=status][hidden]{display:none}',
    '#hung-wallpaper-panel button:focus-visible,#hung-wallpaper-launch:focus-visible{outline:2px solid #e7a0ac;outline-offset:2px}',
    '#redrum-settings{width:min(1000px,calc(100vw - 48px));max-height:calc(100vh - 48px);padding:0;margin:auto;border:1px solid #414955;border-radius:14px;background:#151a24;color:#edf1f7;font:14px system-ui;box-shadow:0 20px 80px #0009}',
    '#redrum-settings:not([open]){display:none}',
    '#redrum-settings,#redrum-settings *{box-sizing:border-box}',
    '#redrum-settings::backdrop{background:#05070bc7}',
    '#redrum-settings .hw-modal-header{display:flex;align-items:center;justify-content:space-between;padding:16px 22px;border-bottom:1px solid #303744}',
    '#redrum-settings .hw-modal-header button{border:0;background:transparent;color:inherit;font:22px system-ui;cursor:pointer;padding:0 6px}',
    '#redrum-settings .hw-modal-body{display:flex;flex-direction:column;gap:18px;padding:22px;max-height:calc(100vh - 130px);overflow:auto}',
    '#redrum-settings [data-modal-preview]{position:relative;width:100%;aspect-ratio:16/9;max-height:45vh;overflow:hidden;background:#080b12;border:1px solid #303744;border-radius:10px}',
    '#redrum-settings [data-preview-name]{display:block;margin:0 0 10px;overflow-wrap:anywhere;font-weight:600}',
    '#redrum-settings [data-modal-preview]>video,#redrum-settings [data-modal-preview]>img{position:absolute;inset:0;width:100%;height:100%;display:block}',
    '#redrum-settings .hw-preview-text{position:absolute;inset:18px;color:#f1f5f9;line-height:1.7;white-space:pre-line;text-shadow:0 1px 3px #000b;pointer-events:none}',
    '@media(max-width:760px){#redrum-settings .hw-modal-body{grid-template-columns:1fr}#redrum-settings [data-modal-preview]{position:relative;max-height:220px}}',
    '#redrum-settings[data-hw-glass]{background-color:var(--hw-glass-bg);background-image:var(--hw-glass-reflection);color:var(--hw-glass-fg);border-color:var(--hw-glass-edge);backdrop-filter:blur(16px) saturate(145%);box-shadow:inset 0 1px 0 var(--hw-glass-highlight),0 22px 80px #0005}',
    '#redrum-settings[data-hw-glass] #hung-wallpaper-panel{color:var(--hw-glass-fg)}',
    '#redrum-settings[data-hw-glass] .hw-modal-header{border-color:var(--hw-glass-edge);background:var(--hw-glass-reflection)}',
    '#redrum-settings[data-hw-glass] :where(select,button,input[type="color"]){background-color:var(--hw-glass-control)!important;background-image:var(--hw-glass-reflection)!important;color:var(--hw-glass-fg)!important;border-color:var(--hw-glass-edge)!important;box-shadow:inset 0 1px 0 var(--hw-glass-highlight),0 2px 8px #0001}',
    '#redrum-settings[data-hw-glass] [data-candidate]{background:var(--hw-glass-control);border-color:var(--hw-glass-edge)}',
    '#redrum-settings[data-hw-glass] [role="status"]{color:var(--hw-glass-fg)}',
    '#redrum-settings[data-hw-glass] option{background:#172133;color:#f4f7fd}',
    '#redrum-settings[data-hw-glass]::backdrop{background:#060b145c}',
    // Rounded lens hierarchy: only paint/compositing changes; native pane geometry is preserved.
    '[data-redrum-glass-active]{--hw-glass-bg:rgba(22,30,47,.53);--hw-glass-control:rgba(75,91,121,.23);--hw-glass-edge:rgba(225,239,255,.32);--hw-glass-highlight:rgba(255,255,255,.48);--hw-glass-shadow:0 12px 32px #0208172b,0 2px 6px #02081718;--hw-glass-reflection:radial-gradient(ellipse at 0% 0%,#ffffff30,transparent 58%),linear-gradient(145deg,#ffffff15,transparent 42%,#a9cfff0a 72%,#ffffff12);--hw-glass-bevel:inset 0 1px 1px #ffffff66,inset 1px 0 1px #ffffff26,inset 0 -1px 1px #b8d9ff30,inset -1px 0 1px #ffffff14;--hw-radius-pane:24px;--hw-radius-control:14px}',
    '[data-redrum-glass-active][data-redrum-glass-tone="light"]{--hw-glass-bg:rgba(244,249,255,.63);--hw-glass-control:rgba(255,255,255,.39);--hw-glass-edge:rgba(255,255,255,.8);--hw-glass-highlight:#fff;--hw-glass-shadow:0 12px 32px #29466c1c,0 2px 6px #29466c12;--hw-glass-reflection:radial-gradient(ellipse at 0% 0%,#ffffffaa,transparent 60%),linear-gradient(145deg,#ffffff55,transparent 45%,#aacfff18 76%,#ffffff44);--hw-glass-bevel:inset 0 1px 1px #fff,inset 1px 0 1px #ffffffb3,inset 0 -1px 1px #97b4da44,inset -1px 0 1px #ffffff80}',
    '[data-hw-glass] .bg-sidebar,[data-hw-glass] [data-main-content-header],[data-hw-glass] [data-testid="agent-input-box"],[data-redrum-glass-active] :where([role="menu"],[role="dialog"]:not(#redrum-settings),.settings-modal-container){border-radius:var(--hw-radius-pane)!important;background-clip:padding-box;backdrop-filter:blur(18px) saturate(155%);box-shadow:var(--hw-glass-bevel),inset 0 0 0 1px var(--hw-glass-edge),var(--hw-glass-shadow)}',
    '[data-hw-glass] :where([data-main-content-body],[data-side-panel-body],.agy-inset-shell){border-radius:var(--hw-radius-pane)!important;box-shadow:inset 0 1px 0 #ffffff24,inset 0 0 0 1px #ffffff18}',
    '[data-hw-glass] .bg-sidebar :where(a,button),[data-hw-glass] [data-testid="pane-titlebar-toolbar"] button{border-radius:var(--hw-radius-control)!important;transition:background-color 180ms ease,box-shadow 180ms ease}',
    '[data-hw-glass] .bg-sidebar :where(a,button):hover,[data-hw-glass] [data-testid="pane-titlebar-toolbar"] button:hover{background-image:var(--hw-glass-reflection)!important;box-shadow:var(--hw-glass-bevel),inset 0 0 0 1px var(--hw-glass-edge),0 3px 10px #0001}',
    '#redrum-settings[data-hw-glass]{border-radius:30px;overflow:hidden;backdrop-filter:blur(24px) saturate(160%);box-shadow:var(--hw-glass-bevel),inset 0 0 0 1px #ffffff18,0 24px 72px #0005}',
    '#redrum-settings[data-hw-glass] .hw-modal-header{border-radius:29px 29px 0 0;border-bottom-color:#ffffff14}',
    '#redrum-settings[data-hw-glass] .hw-modal-body{gap:22px;scrollbar-width:thin;scrollbar-color:#a6bed84d transparent}',
    '#redrum-settings[data-hw-glass] :where(select,button,input[type="color"],[data-candidate]){border-radius:var(--hw-radius-control)!important;box-shadow:var(--hw-glass-bevel),0 3px 10px #0001;transition:background-color 180ms ease,box-shadow 180ms ease}',
    '#redrum-settings[data-hw-glass] button:not(:disabled):hover{background-color:var(--hw-glass-edge)!important;box-shadow:var(--hw-glass-bevel),0 4px 14px #0002}',
    '#redrum-settings[data-hw-glass] .hw-modal-header button{width:32px;height:32px;padding:0;display:grid;place-items:center;border-radius:50%!important}',
    '#redrum-settings[data-hw-glass] :where([data-modal-preview],[data-candidate] img,[data-candidate] video){border-radius:20px;box-shadow:inset 0 0 0 1px var(--hw-glass-edge)}',
    '#redrum-settings[data-hw-glass] input[type="checkbox"]{accent-color:#80b9ef;cursor:pointer}',
    '#redrum-settings[data-hw-glass] input[type="range"]{accent-color:#80b9ef;cursor:pointer;border-radius:999px}',
    '#redrum-settings[data-hw-glass] :where(button,select,input):focus-visible{outline:2px solid #9acfff;outline-offset:3px}',
    '@supports(corner-shape:squircle){[data-hw-glass] :where(.bg-sidebar,[data-main-content-header],[data-main-content-body],[data-side-panel-body],[data-testid="agent-input-box"]),#redrum-settings[data-hw-glass],#redrum-settings[data-hw-glass] :where(select,button,[data-modal-preview],[data-candidate]){corner-shape:squircle}}',
    '@media(prefers-reduced-motion:reduce){[data-hw-glass] .bg-sidebar :where(a,button),[data-hw-glass] [data-testid="pane-titlebar-toolbar"] button,#redrum-settings[data-hw-glass] :where(select,button,input){transition:none!important}}',
    // The host toolbar paints an opaque shell-canvas behind its trailing buttons/fade.
    // Clear that paint without clipping the toolbar: its popovers must remain usable.
    '[data-hw-glass] [data-main-content-header]{--shell-canvas:transparent}',
    '[data-hw-glass] [data-main-content-header] [class*="--shell-canvas"]{background-color:transparent!important;background-image:none!important}',
    '[data-hw-glass] [data-main-content-header]{border-radius:20px!important;box-shadow:var(--hw-glass-bevel),inset 0 0 0 1px var(--hw-glass-edge)}',
    '[data-hw-glass] [data-main-content-header]>div{border-radius:inherit;corner-shape:inherit}',
    '[data-hw-glass] .agy-inset-shell{border-radius:0!important;box-shadow:none}',
    '[data-hw-glass] .agy-inset-shell>[class~="absolute"][class~="right-0"]{--shell-canvas:transparent}',
    '[data-hw-glass] .agy-inset-shell>[class~="absolute"][class~="right-0"] [class*="--shell-canvas"]{background:transparent!important;border-radius:14px}',
  ].join('\n');
  document.head.append(style); own.add(style);
  const quota = el('div', { id: 'redrum-quota', 'aria-label': 'Quota AGY còn lại', hidden: '' });
  const quotaDetails = el('section', { id:'redrum-quota-details', 'aria-label':'Chi tiết quota', hidden:'' });
  let quotaValues=[];
  if (!standalone) { document.body.append(quota,quotaDetails); own.add(quota); own.add(quotaDetails); }
  function closeQuota() { quotaDetails.hidden=true; quota.querySelectorAll('button').forEach(b=>b.setAttribute('aria-expanded','false')); }
  quota.addEventListener('click', event=>{
    const button=event.target.closest('button'); if(!button)return;
    if(!quotaDetails.hidden){closeQuota();return;}
    quotaDetails.replaceChildren(el('h3',{},'Hạn mức còn lại'));
    for(const value of quotaValues){const row=el('p',{},value.label+' · '+value.percent+'%');row.append(el('small',{},value.seconds?'Khôi phục '+new Date(value.seconds*1000).toLocaleString('vi-VN'):'AGY chưa cung cấp giờ khôi phục'));quotaDetails.append(row);}
    quotaDetails.append(el('small',{},'Dữ liệu từ AGY · không phải số token đã dùng'));
    quotaDetails.hidden=false; const r=quota.getBoundingClientRect();
    quotaDetails.style.left=Math.max(12,Math.min(r.right-320,innerWidth-Math.min(320,innerWidth-24)-12))+'px';
    quotaDetails.style.bottom=Math.max(12,innerHeight-r.top+8)+'px';
    quotaDetails.style.maxHeight=Math.max(40,Math.min(300,r.top-20))+'px';
    button.setAttribute('aria-expanded','true');
  },events);
  document.addEventListener('pointerdown',e=>{if(!quota.contains(e.target)&&!quotaDetails.contains(e.target))closeQuota()},events);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!quotaDetails.hidden){closeQuota();quota.querySelector('button')?.focus()}},events);
  function updateQuota() {
    if (standalone) return;
    const composer = document.querySelector('[data-testid="agent-input-box"]');
    if (!composer || document.hidden) { quota.hidden = true; return; }
    const rect = composer.getBoundingClientRect();
    quota.hidden = rect.width < 100 || rect.height < 1 || rect.bottom + 21 > innerHeight;
    if(quota.hidden)closeQuota();
    quota.style.left = rect.left + 'px'; quota.style.top = (rect.bottom + 2) + 'px'; quota.style.width = rect.width + 'px';
    if (Date.now() - quotaReadAt < 2000) return;
    quotaReadAt = Date.now();
    // Read only the native account model quotas; never retain account identity/auth data.
    let fiber = composer[Object.keys(composer).find(key => key.startsWith('__reactFiber'))], models;
    for (let depth=0; fiber && depth<180; depth++, fiber=fiber.return) {
      const list = fiber.memoizedProps?.value?.userStatus?.cascadeModelConfigData?.clientModelConfigs;
      if (Array.isArray(list)) { models=list; break; }
    }
    const groups = new Map();
    for (const model of models || []) {
      const fraction = model.quotaInfo?.remainingFraction;
      if (typeof fraction !== 'number' || !Number.isFinite(fraction) || fraction<0 || fraction>1) continue;
      const seconds = Number(model.quotaInfo.resetTime?.seconds || 0);
      const family = String(model.label || model.modelId || 'Model').replace(/\s*\([^)]*\)/g,'').trim();
      const key = family+'|'+fraction+'|'+seconds;
      if (!groups.has(key)) groups.set(key,{label:family,percent:Math.round(fraction*1000)/10,seconds});
    }
    const values = [...groups.values()], signature = JSON.stringify(values);
    if (signature === quotaSignature) return;
    quotaSignature = signature; quotaValues=values; closeQuota(); quota.replaceChildren();
    if (!values.length) { quota.append(el('span',{},'Quota: chưa đọc được dữ liệu AGY')); return; }
    for (const value of values) {
      const short=value.label.replace(/^Gemini\s+\d+\s*/,'').replace(/^Claude\s+/,'').replace(/\s+\d+(\.\d+)?$/,'');
      const chip=el('button',{type:'button','aria-expanded':'false','aria-controls':'redrum-quota-details'},short+' '+value.percent+'%');
      const ring=el('i',{'data-ring':'','aria-hidden':'true'});ring.style.setProperty('--quota-fill',value.percent+'%');chip.prepend(ring);
      if (value.percent<=10) chip.setAttribute('data-low','');
      chip.title=value.label+' · Còn lại '+value.percent+'%'+(value.seconds?' · Khôi phục '+new Date(value.seconds*1000).toLocaleString('vi-VN'):'');
      quota.append(chip);
    }
  }
  const launch = el('button', { id: 'hung-wallpaper-launch', type: 'button' }, standalone ? 'Tùy chỉnh nền' : '◐');
  launch.title = standalone ? 'Ẩn/hiện tùy chỉnh' : 'Thiết lập redRum-wallpaper';
  launch.setAttribute('aria-label', launch.title);
  if (!standalone) { launch.setAttribute('data-host', ''); launch.setAttribute('aria-haspopup', 'dialog'); launch.setAttribute('aria-controls', 'redrum-settings'); launch.setAttribute('aria-expanded', 'false'); }
  const panel = el('section', { id: 'hung-wallpaper-panel', 'aria-label': 'Thiết lập redRum-wallpaper' });
  const message = el('small', { role: 'status', hidden: '' });
  const enabled = el('input', { type: 'checkbox', 'aria-label': 'Bật nền' });
  const select = el('select', { 'aria-label': 'Chọn nền' });
  const fit = el('select', { 'aria-label': 'Cách hiển thị' });
  [['cover', 'Phủ đầy khung'], ['contain', 'Giữ toàn khung']].forEach(([value, text]) => fit.append(el('option', { value }, text)));
  const dim = el('input', { type: 'range', min: '0', max: '90', 'aria-label': 'Độ tối' });
  const readable = el('input', { type: 'checkbox', 'aria-label': 'Ưu tiên chữ dễ đọc' });
  const glass = el('input', { type: 'checkbox', 'aria-label': 'Liquid glass' });
  const gradient = el('select', { 'aria-label': 'Kiểu gradient' });
  [['none', 'Không phủ màu'], ['solid', 'Một màu'], ['vertical', 'Gradient dọc'], ['radial', 'Gradient tỏa tròn']].forEach(([value, text]) => gradient.append(el('option', { value }, text)));
  const colorStart = el('input', { type: 'color', 'aria-label': 'Màu đầu' });
  const colorEnd = el('input', { type: 'color', 'aria-label': 'Màu cuối' });
  const tint = el('input', { type: 'range', min: '0', max: '80', 'aria-label': 'Độ phủ màu' });
  const upload = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm', hidden: '' });
  const add = el('button', { type: 'button' }, 'Chọn ảnh hoặc video');
  const remove = el('button', { type: 'button', 'data-delete-media': '' }, 'Xóa nền đã chọn');
  const deleteBox = el('section', { 'data-delete-confirm': '', hidden: '' });
  const deleteName = el('p');
  const deleteConfirm = el('button', { type: 'button' }, 'Xác nhận xóa');
  const deleteCancel = el('button', { type: 'button' }, 'Giữ lại');
  deleteBox.append(deleteName, deleteConfirm, deleteCancel);
  let deletingName = null;

  const candidate = el('section', { 'data-candidate': '', hidden: '' });
  const candidateTitle = el('strong'), candidateMedia = el('div');
  const confirm = el('button', { type: 'button', 'data-confirm-upload': '' }, 'Thêm vào thư viện');
  const cancel = el('button', { type: 'button' }, 'Hủy');
  const actions = el('div', { class: 'hw-actions' }); actions.append(confirm, cancel);
  candidate.append(candidateTitle, candidateMedia, actions);
  const label = (text, child, check = false) => { const node = el('label', check ? { class: 'hw-check' } : {}, text); node.append(child); return node; };
  const colors = el('div', { class: 'hw-colors' }); colors.append(label('Màu đầu', colorStart), label('Màu cuối', colorEnd));
  panel.append(label('Bật hình nền', enabled, true), select, add, remove, deleteBox, upload, candidate, label('Độ tối', dim), label('Ưu tiên chữ dễ đọc', readable, true), label('Liquid glass', glass, true), label('Cách hiển thị', fit), label('Lớp phủ màu', gradient), colors, label('Độ phủ màu', tint), message);
  const dialog = el('dialog', { id: 'redrum-settings', 'aria-label': 'Cấu hình redRum-wallpaper' });
  const dialogHeader = el('header', { class: 'hw-modal-header' });
  const close = el('button', { type: 'button', 'aria-label': 'Đóng cấu hình' }, '×');
  dialogHeader.append(el('strong', {}, 'redRum-wallpaper'), close);
  const dialogBody = el('div', { class: 'hw-modal-body' });
  const previewStage = el('div', { 'data-modal-preview': '' });
  const previewName = el('p', { 'data-preview-name': '' }, 'Chưa chọn nền');
  const previewBlock = el('section', { 'data-preview-block': '' });
  const previewShade = el('div', { 'data-hw-shade': '' });
  previewStage.append(previewShade, el('p', { class: 'hw-preview-text' }, 'Xem trước hình nền\nChữ mẫu để kiểm tra độ tương phản.'));
  previewBlock.append(previewName, previewStage);
  dialogBody.append(previewBlock, panel); dialog.append(dialogHeader, dialogBody);
  own.add(dialog); own.add(panel); own.add(launch);
  if (standalone) {
    const controls = document.querySelector('#redrum-controls') || document.body;
    controls.append(launch, panel);
  } else document.body.append(dialog);
  close.addEventListener('click', () => dialog.close(), events);
  dialog.addEventListener('close', () => { launch.setAttribute('aria-expanded', 'false'); releasePreview(); playback(); launch.focus({ preventScroll: true }); }, events);
  launch.addEventListener('click', () => {
    if (!standalone) { if (!dialog.open) dialog.showModal(); launch.setAttribute('aria-expanded', 'true'); paint(); return; }
    panel.hidden = !panel.hidden; launch.setAttribute('aria-expanded', String(!panel.hidden));
  }, events);
  function restoreRoot() {
    if (!root) return;
    root.querySelectorAll('[data-hw-native-fade]').forEach(node => node.removeAttribute('data-hw-native-fade'));
    root.querySelectorAll('[data-hw-project-label]').forEach(node => node.removeAttribute('data-hw-project-label'));
    delete root.dataset.hungWallpaperRoot; delete root.dataset.hwReadable; delete root.dataset.hwRelative; delete root.dataset.hwFull; delete root.dataset.hwGlass; delete root.dataset.hwTone; delete root.dataset.hwPreviewActive;
    document.documentElement.removeAttribute('data-redrum-glass-active'); document.documentElement.removeAttribute('data-redrum-glass-tone');
  }
  function releaseMedia() {
    if (media?.tagName === 'VIDEO') { media.pause(); media.removeAttribute('src'); media.load(); }
  }
  function toolbar() { return root?.querySelector('[data-testid="pane-titlebar-toolbar"]') || root?.parentElement?.querySelector('[data-testid="pane-titlebar-toolbar"]'); }
  function geometry() {
    raf = 0;
    if (stopped || document.hidden || !root || !layer) return;
    syncAppearance();
    updateQuota();
    if (!standalone) {
      const host = toolbar();
      if (host && launch.parentElement !== host) host.prepend(launch);
      else if (!host) launch.remove();
      root.querySelectorAll('[data-main-content-body] .pointer-events-none.bottom-0').forEach(node => {
        if (node.hasAttribute('data-hw-native-fade')) return;
        const r = node.getBoundingClientRect();
        if (r.height > 0 && r.height <= 96 && r.width > innerWidth * .35 && getComputedStyle(node).backgroundImage.startsWith('linear-gradient')) node.setAttribute('data-hw-native-fade', '');
      });
      layer.style.left = '0px'; layer.style.top = '0px'; layer.style.width = innerWidth + 'px'; layer.style.height = innerHeight + 'px';
      return;
    }
    viewport = root;
    const r = root.getBoundingClientRect(), v = viewport.getBoundingClientRect();
    let left = Math.max(r.left, v.left), top = Math.max(r.top, v.top);
    let right = Math.min(r.right, v.right), bottom = Math.min(r.bottom, v.bottom);
    const sx = r.width / (root.offsetWidth || r.width || 1), sy = r.height / (root.offsetHeight || r.height || 1);
    const box = { left: (left - r.left) / sx + root.scrollLeft, top: (top - r.top) / sy + root.scrollTop, width: Math.max(0, right - left) / sx, height: Math.max(0, bottom - top) / sy };
    Object.entries(box).forEach(([key, value]) => { const css = value + 'px'; if (layer.style[key] !== css) layer.style[key] = css; });
    if (resizeObserver && viewport !== root) resizeObserver.observe(viewport);
  }
  function scheduleGeometry() { if (!raf && !document.hidden) raf = requestAnimationFrame(geometry); }
  function attach() {
    if (document.hidden || stopped) return;
    const next = standalone ? document.querySelector(selector) : (document.querySelector('.agy-shell') || document.querySelector(selector));
    if (root === next && layer?.isConnected) { scheduleGeometry(); return; }
    restoreRoot(); releaseMedia(); layer?.remove(); resizeObserver?.disconnect();
    root = next; layer = media = shade = null;
    if (!root) return;
    needsPosition = getComputedStyle(root).position === 'static';
    if (needsPosition) {
      root.dataset.hwRelative = '1';
    }
    root.dataset.hungWallpaperRoot = '1';
    layer = el('div', { 'data-hung-wallpaper-layer': '', 'aria-hidden': 'true' });
    shade = el('div', { 'data-hw-shade': '' }); layer.append(shade); root.prepend(layer);
    resizeObserver = new ResizeObserver(scheduleGeometry); resizeObserver.observe(root);
    geometry(); paint();
  }
  function playback() {
    if (media?.tagName !== 'VIDEO') return;
    if (document.hidden || !settings?.enabled || dialog.open) media.pause();
    else media.play().catch(() => status('Bấm nút phát trong cửa sổ cấu hình để cho phép video.'));
  }
  function rgba(color, opacity) {
    const hex = /^#[a-f0-9]{6}$/i.test(color || '') ? color.slice(1) : '111827';
    return 'rgba(' + [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',') + ',' + opacity + ')';
  }
  function syncAppearance() {
    if (!root || !settings) return;
    const active = settings.enabled && Boolean(stagedPreview && previewUrl || settings.selected);
    const rgb = getComputedStyle(root).color.match(/[\d.]+/g)?.slice(0,3).map(Number) || [240,240,240];
    const tone = .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2] < 140 ? 'light' : 'dark';
    root.setAttribute('data-hw-tone', tone);
    root.toggleAttribute('data-hw-glass', active && settings.glass);
    dialog.toggleAttribute('data-hw-glass', active && settings.glass);
    document.documentElement.toggleAttribute('data-redrum-glass-active', active && settings.glass);
    if (active && settings.glass) document.documentElement.setAttribute('data-redrum-glass-tone', tone);
    else document.documentElement.removeAttribute('data-redrum-glass-tone');
    const side = root.querySelector('.bg-sidebar');
    if (side) {
      side.querySelectorAll('.truncate').forEach(node => {
        if (node.getAttribute('data-hw-project-label') !== '1') node.setAttribute('data-hw-project-label', '1');
      });
    }
  }
  function paint() {
    if (!layer || !settings) return;
    const url = stagedPreview && previewUrl ? previewUrl : (settings.selected ? base + 'media/' + encodeURIComponent(settings.selected) : '');
    const active = settings.enabled && Boolean(url);
    root.toggleAttribute('data-hw-readable', active && settings.readability);
    root.toggleAttribute('data-hw-relative', active && needsPosition);
    root.toggleAttribute('data-hw-full', active && !standalone);
    root.toggleAttribute('data-hw-preview-active', active && standalone);
    layer.hidden = !active;
    syncAppearance();
    const video = stagedPreview && pendingFile ? pendingFile.type.startsWith('video/') || /\.(mp4|webm)$/i.test(pendingFile.name) : /\.(mp4|webm)$/i.test(settings.selected || '');
    if ((media?.getAttribute('data-source') || '') !== url) {
      releaseMedia(); media?.remove(); media = null;
      if (url) {
        media = el(video ? 'video' : 'img', { src: url, 'data-source': url });
        if (video) { media.muted = true; media.loop = true; media.playsInline = true; media.preload = 'metadata'; }
        else media.alt = '';
        const current = media;
        current.addEventListener('error', () => { if (current === media && !stopped) status('Không đọc được tệp nền này.'); }, events);
        layer.prepend(media);
      }
    }
    if (media) { media.style.objectFit = settings.fit; media.style.filter = 'brightness(' + (1 - settings.dim / 100) + ')'; }
    const a = rgba(settings.tint_start, settings.tint_opacity / 100), b = rgba(settings.tint_end, settings.tint_opacity / 100);
    const gradients = { none: '', solid: 'linear-gradient(' + a + ',' + a + ')', vertical: 'linear-gradient(180deg,' + a + ',' + b + ')', radial: 'radial-gradient(ellipse at 30% 20%,' + a + ',' + b + ')' };
    const background = [];
    if (settings.readability) background.push(root.getAttribute('data-hw-tone') === 'light' ? 'linear-gradient(180deg,rgba(250,252,255,.62),rgba(244,248,255,.78))' : 'linear-gradient(180deg,rgba(3,7,14,.62),rgba(3,7,14,.82))');
    if (gradients[settings.gradient]) background.push(gradients[settings.gradient]);
    shade.style.backgroundImage = background.length ? background.join(',') : 'none';
    previewName.textContent = pendingFile?.name || (settings.selected ? settings.selected.replace(/^[a-f0-9]+_/, '') : 'Chưa chọn nền');
    paintPreview(url, video);
    playback();
  }
  function releasePreview() {
    if (previewMedia?.tagName === 'VIDEO') { previewMedia.pause(); previewMedia.removeAttribute('src'); previewMedia.load(); }
    previewMedia?.remove(); previewMedia = null;
  }
  function paintPreview(url, video) {
    if (!dialog.open) { releasePreview(); return; }
    if ((previewMedia?.getAttribute('data-source') || '') !== url) {
      releasePreview();
      if (url) {
        previewMedia = el(video ? 'video' : 'img', { src: url, 'data-source': url });
        if (video) { previewMedia.muted = true; previewMedia.loop = true; previewMedia.playsInline = true; }
        else previewMedia.alt = 'Xem trước hình nền';
        previewStage.prepend(previewMedia);
      }
    }
    if (previewMedia) { previewMedia.style.objectFit = settings.fit; previewMedia.style.filter = 'brightness(' + (1-settings.dim/100) + ')'; }
    if (previewMedia?.tagName === 'VIDEO') previewMedia.play().catch(() => {});
    previewShade.style.backgroundImage = shade.style.backgroundImage;
  }
  function applyControls() {
    if (!settings) return;
    select.value = settings.selected || ''; dim.value = settings.dim; fit.value = settings.fit; enabled.checked = settings.enabled;
    gradient.value = settings.gradient; colorStart.value = settings.tint_start; colorEnd.value = settings.tint_end;
    tint.value = settings.tint_opacity; readable.checked = settings.readability;
    glass.checked = settings.glass;
    remove.disabled = !settings.selected;
  }
  async function refresh() {
    if (saveTimer || saving || pendingFile) return;
    const atRevision = revision;
    try {
      const state = await api('state'); if (stopped || atRevision !== revision) return;
      settings = state.settings;
      {
        select.replaceChildren(el('option', { value: '' }, 'Chưa chọn nền'));
        state.library.forEach(item => select.append(el('option', { value: item.name }, item.name.replace(/^[a-f0-9]+_/, '') + ' · ' + (item.bytes / 1048576).toFixed(1) + ' MB')));
        applyControls();
      }
      status(); attach(); paint();
    } catch (error) { if (!stopped) status(error.message); }
  }
  function changed() {
    if (!settings) return;
    revision++;
    settings = { enabled: enabled.checked, selected: select.value || null, dim: Number(dim.value), fit: fit.value, gradient: gradient.value, tint_start: colorStart.value, tint_end: colorEnd.value, tint_opacity: Number(tint.value), readability: readable.checked, glass: glass.checked };
    paint(); clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      saveTimer = null; saving = true;
      try { await api('settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings) }); status(); }
      catch (error) { status(error.message); }
      finally { saving = false; }
    }, 180);
  }
  [select, fit, enabled, gradient, readable, glass].forEach(node => node.addEventListener('change', changed, events));
  [dim, tint, colorStart, colorEnd].forEach(node => node.addEventListener('input', changed, events));
  function clearCandidate() {
    candidateMedia.querySelectorAll('video').forEach(video => { video.pause(); video.removeAttribute('src'); video.load(); });
    candidateMedia.replaceChildren(); candidate.hidden = true; stagedPreview = false; pendingFile = null;
    if (previewUrl) URL.revokeObjectURL(previewUrl); previewUrl = null; upload.value = ''; if (!stopped) paint();
  }
  cancel.addEventListener('click', clearCandidate, events);
  add.addEventListener('click', () => upload.click(), events);
  remove.addEventListener('click', () => {
    deletingName = settings?.selected;
    if (!deletingName) return;
    deleteName.textContent = 'Xóa khỏi thư viện: ' + deletingName.replace(/^[a-f0-9]+_/, '') + '?';
    deleteBox.hidden = false;
  }, events);
  deleteCancel.addEventListener('click', () => { deleteBox.hidden = true; deletingName = null; }, events);
  deleteConfirm.addEventListener('click', async () => {
    const name = deletingName; if (!name) return;
    deleteConfirm.disabled = true;
    try {
      if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
      while (saving) await new Promise(resolve => setTimeout(resolve, 30));
      await api('delete/' + encodeURIComponent(name), { method: 'POST' });
      deleteBox.hidden = true; deletingName = null;
      await refresh(); status();
    } catch (error) { status(error.message); }
    finally { deleteConfirm.disabled = false; }
  }, events);
  upload.addEventListener('change', () => {
    const file = upload.files[0]; if (!file) return;
    clearCandidate();
    if (!/\.(mp4|webm|png|jpg|jpeg|webp|gif)$/i.test(file.name) || file.size > 150 * 1048576) { status('Chọn ảnh/video hỗ trợ, tối đa 150 MB.'); return; }
    pendingFile = file; previewUrl = URL.createObjectURL(file); stagedPreview = true;
    candidateTitle.textContent = 'Xem trước: ' + file.name;
    const video = file.type.startsWith('video/') || /\.(mp4|webm)$/i.test(file.name);
    const preview = el(video ? 'video' : 'img', { src: previewUrl, alt: 'Xem trước nền sắp thêm' });
    if (video) { preview.controls = true; preview.muted = true; preview.preload = 'metadata'; }
    candidateMedia.append(preview); candidate.hidden = false; status(); paint();
  }, events);
  confirm.addEventListener('click', async () => {
    if (!pendingFile) return;
    const file = pendingFile;
    const name = file.name.replace(/[^a-zA-Z0-9_.-]/g, '_').replace(/\.{2,}/g, '_').replace(/^\.+/, '').slice(-100);
    confirm.disabled = add.disabled = cancel.disabled = true;
    try {
      const result = await api('upload/' + encodeURIComponent(name), { method: 'POST', body: file, headers: { 'Content-Type': 'application/octet-stream' } });
      clearCandidate(); await refresh(); select.value = result.name; changed();
    } catch (error) { status(error.message); }
    finally { confirm.disabled = add.disabled = cancel.disabled = false; }
  }, events);
  function observe() {
    if (document.hidden) return;
    observer?.disconnect();
    observer = new MutationObserver(records => {
      if (!root?.isConnected || !layer?.isConnected) { attach(); return; }
      if (records.some(record => {
        const target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
        return target && !target.closest('#hung-wallpaper-panel,#hung-wallpaper-launch,[data-hung-wallpaper-layer]');
      })) scheduleGeometry();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
  function visibility() {
    clearTimeout(refreshTimer);
    if (document.hidden) { observer?.disconnect(); if (raf) cancelAnimationFrame(raf); raf = 0; }
    else { observe(); refresh(); scheduleGeometry(); scheduleRefresh(); }
    playback();
  }
  function scheduleRefresh() {
    if (!document.hidden && !stopped) refreshTimer = setTimeout(async () => { await refresh(); updateQuota(); scheduleRefresh(); }, 2000);
  }
  document.addEventListener('visibilitychange', visibility, events);
  window.addEventListener('resize', scheduleGeometry, events);
  window.__hungWallpaper = { destroy() {
    stopped = true; session.abort(); clearTimeout(saveTimer); clearTimeout(refreshTimer); if (raf) cancelAnimationFrame(raf);
    observer?.disconnect(); resizeObserver?.disconnect(); clearCandidate(); releaseMedia(); releasePreview(); if (dialog.open) dialog.close(); layer?.remove(); restoreRoot(); own.forEach(node => node.remove());
  } };
  refresh(); observe(); scheduleRefresh();
}
