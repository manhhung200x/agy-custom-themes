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
    '[data-hung-wallpaper-root]{isolation:isolate!important}',
    '[data-hung-wallpaper-root][data-hw-full]{background:transparent!important}',
    '[data-hung-wallpaper-root][data-hw-relative]{position:relative!important}',
    '[data-hung-wallpaper-layer]{position:absolute;z-index:-1;overflow:hidden;pointer-events:none;background:#10131b;contain:paint}',
    '[data-hung-wallpaper-root][data-hw-full] [data-hung-wallpaper-layer]{position:fixed;inset:0}',
    '[data-hw-full] [data-main-content-body],[data-hw-full] [data-side-panel-body],[data-hw-full] .bg-sidebar,[data-hw-full] .agy-inset-shell{background-color:transparent!important}',
    '[data-hw-full] [data-hw-native-fade]{background-image:none!important}',
    '[data-hung-wallpaper-layer]>video,[data-hung-wallpaper-layer]>img{position:absolute;inset:0;height:100%;width:100%;display:block}',
    '[data-hw-shade]{position:absolute;inset:0;pointer-events:none}',
    '[data-hw-readable] [data-testid="agent-response"] :where(p,li,td,th,h1,h2,h3,h4,blockquote){text-shadow:0 1px 3px #000b}',
    '#hung-wallpaper-launch{font:13px system-ui;cursor:pointer;flex:none;box-sizing:border-box}',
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
  ].join('\n');
  document.head.append(style); own.add(style);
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
  panel.append(label('Bật hình nền', enabled, true), select, add, remove, deleteBox, upload, candidate, label('Độ tối', dim), label('Ưu tiên chữ dễ đọc', readable, true), label('Cách hiển thị', fit), label('Lớp phủ màu', gradient), colors, label('Độ phủ màu', tint), message);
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
    delete root.dataset.hungWallpaperRoot; delete root.dataset.hwReadable; delete root.dataset.hwRelative; delete root.dataset.hwFull;
  }
  function releaseMedia() {
    if (media?.tagName === 'VIDEO') { media.pause(); media.removeAttribute('src'); media.load(); }
  }
  function toolbar() { return root?.querySelector('[data-testid="pane-titlebar-toolbar"]') || root?.parentElement?.querySelector('[data-testid="pane-titlebar-toolbar"]'); }
  function geometry() {
    raf = 0;
    if (stopped || document.hidden || !root || !layer) return;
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
  function paint() {
    if (!layer || !settings) return;
    const url = stagedPreview && previewUrl ? previewUrl : (settings.selected ? base + 'media/' + encodeURIComponent(settings.selected) : '');
    const active = settings.enabled && Boolean(url);
    root.toggleAttribute('data-hw-readable', active && settings.readability);
    root.toggleAttribute('data-hw-relative', active && needsPosition);
    root.toggleAttribute('data-hw-full', active && !standalone);
    layer.hidden = !active;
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
    if (settings.readability) background.push('linear-gradient(180deg,rgba(3,7,14,.45),rgba(3,7,14,.72))');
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
    settings = { enabled: enabled.checked, selected: select.value || null, dim: Number(dim.value), fit: fit.value, gradient: gradient.value, tint_start: colorStart.value, tint_end: colorEnd.value, tint_opacity: Number(tint.value), readability: readable.checked };
    paint(); clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      saveTimer = null; saving = true;
      try { await api('settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings) }); status(); }
      catch (error) { status(error.message); }
      finally { saving = false; }
    }, 180);
  }
  [select, fit, enabled, gradient, readable].forEach(node => node.addEventListener('change', changed, events));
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
    if (!document.hidden && !stopped) refreshTimer = setTimeout(async () => { await refresh(); scheduleRefresh(); }, 2000);
  }
  document.addEventListener('visibilitychange', visibility, events);
  window.addEventListener('resize', scheduleGeometry, events);
  window.__hungWallpaper = { destroy() {
    stopped = true; session.abort(); clearTimeout(saveTimer); clearTimeout(refreshTimer); if (raf) cancelAnimationFrame(raf);
    observer?.disconnect(); resizeObserver?.disconnect(); clearCandidate(); releaseMedia(); releasePreview(); if (dialog.open) dialog.close(); layer?.remove(); restoreRoot(); own.forEach(node => node.remove());
  } };
  refresh(); observe(); scheduleRefresh();
}
