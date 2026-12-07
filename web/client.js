function HungWallpaper(base, selector) {
  'use strict';
  if (!document.body || !document.head) {
    document.addEventListener('DOMContentLoaded', () => HungWallpaper(base, selector), { once: true });
    return;
  }
  window.__hungWallpaper?.destroy();
  const session = new AbortController();
  let settings = null, root = null, layer = null, media = null, mountedObserver = null;
  let refreshTimer = null, saveTimer = null, saving = false, stopped = false, revision = 0;
  const own = new Set();
  function element(tag, attrs = {}, text = '') {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (text) node.textContent = text;
    return node;
  }
  async function api(path, options = {}) {
    const response = await fetch(base + path, { ...options, credentials: 'omit', signal: session.signal });
    if (!response.ok) throw new Error(`Không thực hiện được (${response.status})`);
    return response.json();
  }
  const style = element('style');
  style.textContent = `
    [data-hung-wallpaper-root]{isolation:isolate!important;position:relative!important;background:transparent!important}
    [data-hung-wallpaper-layer]{position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none;background:#101a24}
    [data-hung-wallpaper-layer] video,[data-hung-wallpaper-layer] img{height:100%;width:100%;display:block}
    #hung-wallpaper-launch{position:fixed;right:22px;bottom:22px;z-index:2147483000;border:1px solid #719f91;border-radius:50px;background:#15372f;color:#e1f9f0;padding:10px 18px;font:13px system-ui;cursor:pointer}
    #hung-wallpaper-panel{position:fixed;right:22px;bottom:76px;z-index:2147483000;width:min(340px,calc(100vw - 44px));box-sizing:border-box;border:1px solid #456257;border-radius:18px;padding:22px;background:#14231ff5;color:#f3eee5;box-shadow:0 18px 70px #0006;font:14px/1.5 system-ui}
    #hung-wallpaper-panel[hidden]{display:none}
    #hung-wallpaper-panel label{display:block;margin:14px 0}
    #hung-wallpaper-panel select,#hung-wallpaper-panel button{width:100%;padding:9px;border:1px solid #456257;border-radius:8px;background:#213a32;color:#f3eee5;font:inherit}
    #hung-wallpaper-panel input[type=range]{width:100%;accent-color:#a6dfcb}
    #hung-wallpaper-panel small{display:block;color:#aac4ba;margin-top:12px}
  `;
  document.head.appendChild(style); own.add(style);
  const launch = element('button', { id: 'hung-wallpaper-launch', 'aria-expanded': 'false' }, '◐ Nền');
  const panel = element('section', { id: 'hung-wallpaper-panel', hidden: '', 'aria-label': 'Thiết lập redRum-wallpaper' });
  const title = element('strong', {}, 'redRum-wallpaper');
  const enabled = element('input', { type: 'checkbox', 'aria-label': 'Bật nền' });
  const select = element('select', { 'aria-label': 'Chọn nền' });
  const fit = element('select', { 'aria-label': 'Cách hiển thị' });
  fit.append(element('option', { value: 'cover' }, 'Phủ đầy khung'), element('option', { value: 'contain' }, 'Giữ toàn khung'));
  const dim = element('input', { type: 'range', min: '0', max: '90', 'aria-label': 'Độ tối' });
  const upload = element('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm', hidden: '' });
  const add = element('button', {}, 'Thêm ảnh hoặc video');
  const message = element('small', { role: 'status' }, 'Đang kết nối…');
  const label = (text, child) => { const n = element('label', {}, text); n.append(child); return n; };
  panel.append(title, label(' Bật hình nền ', enabled), select, label('Độ tối', dim), fit, add, upload, message);
  document.body.append(launch, panel); own.add(launch); own.add(panel);
  launch.addEventListener('click', () => { panel.hidden = !panel.hidden; launch.setAttribute('aria-expanded', String(!panel.hidden)); }, { signal: session.signal });
  function attach() {
    if (document.hidden || stopped) return;
    const next = document.querySelector(selector);
    if (root === next && layer?.isConnected) return;
    if (root) delete root.dataset.hungWallpaperRoot;
    if (media?.tagName === 'VIDEO') { media.pause(); media.removeAttribute('src'); media.load(); }
    layer?.remove(); layer = media = null; root = next;
    if (!root) return;
    root.dataset.hungWallpaperRoot = '1';
    layer = element('div', { 'data-hung-wallpaper-layer': '' }); root.prepend(layer); paint();
  }
  function playback() {
    if (media?.tagName !== 'VIDEO') return;
    if (document.hidden || !settings?.enabled) media.pause();
    else media.play().catch(() => { message.textContent = 'Bấm nút Nền để cho phép phát video.'; });
  }
  function paint() {
    if (!layer || !settings) return;
    layer.hidden = !settings.enabled;
    const name = settings.selected;
    const url = name ? base + 'media/' + encodeURIComponent(name) : '';
    if ((media?.getAttribute('data-source') || '') !== url) {
      if (media?.tagName === 'VIDEO') { media.pause(); media.removeAttribute('src'); media.load(); }
      layer.replaceChildren(); media = null;
      if (name) {
        const video = /\.(mp4|webm)$/i.test(name);
        media = element(video ? 'video' : 'img', { src: url, 'data-source': url });
        if (video) { media.muted = true; media.loop = true; media.playsInline = true; media.preload = 'metadata'; }
        else media.alt = '';
        media.addEventListener('error', () => { message.textContent = 'Không đọc được tệp nền này.'; }, { signal: session.signal });
        layer.append(media);
      }
    }
    if (media) { media.style.objectFit = settings.fit; media.style.filter = `brightness(${1 - settings.dim / 100})`; }
    playback();
  }
  async function refresh() {
    if (saveTimer || saving) return;
    const requestRevision = revision;
    try {
      const state = await api('state');
      if (stopped || requestRevision !== revision) return;
      settings = state.settings;
      select.replaceChildren(element('option', { value: '' }, 'Chưa chọn nền'));
      state.library.forEach(item => select.append(element('option', { value: item.name }, `${item.name.replace(/^[a-f0-9]+_/, '')} · ${(item.bytes / 1048576).toFixed(1)} MB`)));
      select.value = settings.selected || ''; dim.value = settings.dim; fit.value = settings.fit; enabled.checked = settings.enabled;
      message.textContent = 'Lưu trên máy · Video tạm dừng khi cửa sổ ẩn';
      attach(); paint();
    } catch (error) { if (!stopped) message.textContent = error.message; }
  }
  function changed() {
    if (!settings) return;
    revision++;
    settings = { enabled: enabled.checked, selected: select.value || null, dim: Number(dim.value), fit: fit.value };
    paint(); clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      saveTimer = null; saving = true;
      try { await api('settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings) }); }
      catch (error) { message.textContent = error.message; }
      finally { saving = false; }
    }, 180);
  }
  [select, fit, enabled].forEach(n => n.addEventListener('change', changed, { signal: session.signal }));
  dim.addEventListener('input', changed, { signal: session.signal });
  add.addEventListener('click', () => upload.click(), { signal: session.signal });
  upload.addEventListener('change', async () => {
    const file = upload.files[0]; if (!file) return;
    if (!/\.(mp4|webm|png|jpg|jpeg|webp|gif)$/i.test(file.name) || file.size > 150 * 1048576) { message.textContent = 'Chọn ảnh/video hỗ trợ, tối đa 150 MB.'; return; }
    const name = file.name.replace(/[^a-zA-Z0-9_.-]/g, '_').replace(/\.{2,}/g, '_').replace(/^\.+/, '').slice(-100);
    add.disabled = true; message.textContent = 'Đang chép vào thư viện trên máy…';
    try { await api('upload/' + encodeURIComponent(name), { method: 'POST', body: file, headers: { 'Content-Type': 'application/octet-stream' } }); await refresh(); }
    catch (error) { message.textContent = error.message; }
    finally { add.disabled = false; upload.value = ''; }
  }, { signal: session.signal });
  function observe() {
    if (document.hidden) return;
    mountedObserver?.disconnect();
    mountedObserver = new MutationObserver(() => {
      // Only navigation/removal can require a new layer. Text streaming is ignored.
      if (!root?.isConnected || !layer?.isConnected) attach();
    });
    mountedObserver.observe(document.body, { childList: true, subtree: true });
  }
  function visibility() {
    clearTimeout(refreshTimer);
    if (document.hidden) mountedObserver?.disconnect();
    else { observe(); refresh(); scheduleRefresh(); }
    playback();
  }
  function scheduleRefresh() {
    if (!document.hidden && !stopped) refreshTimer = setTimeout(async () => { await refresh(); scheduleRefresh(); }, 15000);
  }
  document.addEventListener('visibilitychange', visibility, { signal: session.signal });
  window.__hungWallpaper = { destroy() {
    stopped = true; session.abort(); clearTimeout(saveTimer); clearTimeout(refreshTimer); mountedObserver?.disconnect();
    if (media?.tagName === 'VIDEO') { media.pause(); media.removeAttribute('src'); media.load(); }
    layer?.remove(); if (root) delete root.dataset.hungWallpaperRoot; own.forEach(n => n.remove());
  } };
  refresh(); observe(); scheduleRefresh();
}
