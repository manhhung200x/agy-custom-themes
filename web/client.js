function AGYCustomThemes(base, selector) {
  'use strict';
  if (!document.body || !document.head) {
    document.addEventListener('DOMContentLoaded', () => AGYCustomThemes(base, selector), { once: true }); return;
  }
  window.__agyCustomThemes?.destroy();
  const legacyInstance = '__hung' + 'Wallpaper';
  window[legacyInstance]?.destroy(); delete window[legacyInstance];
  const standalone = selector === '#preview' && location.href.startsWith(base);
  const session = new AbortController(), own = new Set();
  let settings = null, root = null, viewport = null, layer = null, media = null, shade = null;
  let previewMedia = null;
  let focused = document.hasFocus();
  let nativeActive=null,activityTimer=null,activityBusy=false;
  let themeObserver = null, themeFrame = 0;
  const videoSurfaces = new Map();
  const videoHealth = new Map();
  const imageSurfaces = new Map();
  let needsPosition = false;
  let observer = null, resizeObserver = null, raf = 0, refreshTimer = null, saveTimer = null;
  let saving = false, stopped = false, revision = 0, pendingFile = null, previewUrl = null, stagedPreview = false;
  const events = { signal: session.signal };
  let lastStateSignature='',petWidth=240,petPaintKey='',petAtlasVersion=0,geometryAt=0;
  const setAttr=(node,name,value)=>{if(node.getAttribute(name)!==String(value))node.setAttribute(name,String(value))};
  const setStyle=(node,name,value)=>{if(node.style[name]!==value)node.style[name]=value};
  let quotaReadAt = 0, quotaSignature = '';
  const languages = ['vi','en','ja','ko','zh'];
  let uiLanguage = 'vi';
  const uiText = {"Xám–trắng · vệt trắng dạng line":["Xám–trắng · vệt trắng dạng line","Gray & white · fine white streaks","グレー＆白・細い白模様","회색·흰색 · 가는 흰 무늬","灰白 · 细白纹"],"Áo xanh–trắng":["Áo xanh–trắng","Blue & white jersey","青白シャツ","파란색·흰색 유니폼","蓝白球衣"],"Xám–trắng · bản cũ":["Xám–trắng · bản cũ","Gray & white · original","グレー＆白・旧版","회색·흰색 · 이전 버전","灰白 · 旧版"],"Pet":["Pet","Pet","ペット","펫","宠物"],"Trang phục mèo":["Chọn pack pet","Pet pack","ペットパック","펫 팩","宠物包"],"Pet hint":["Rê chuột để vẫy chân, bấm để nhảy. Pack chỉ lưu trên máy.","Hover to wave, click to jump. Packs stay on this computer.","ホバーで挨拶、クリックでジャンプ。パックはローカル保存です。","마우스를 올리면 인사, 클릭하면 점프합니다. 팩은 로컬에 저장됩니다.","悬停挥手，点击跳跃。宠物包保存在本机。"],"Thú pixel":["Thú pixel trên ô nhập","Pixel pets on prompt","入力欄のピクセルペット","입력창 픽셀 펫","输入框像素宠物"],"Độ mờ thanh bên":["Độ mờ khung","Frame blur","フレームのぼかし","프레임 흐림","框架模糊"],"Settings":["Cài đặt","Settings","設定","설정","设置"],"Wallpaper":["Wallpaper","Wallpaper","壁紙","배경화면","壁纸"],"Appearance":["Giao diện","Appearance","外観","모양","外观"],"Performance":["Hiệu năng","Performance","パフォーマンス","성능","性能"],"Ngôn ngữ":["Ngôn ngữ","Language","言語","언어","语言"],"Bật hình nền":["Bật wallpaper","Enable wallpaper","壁紙を有効にする","배경화면 사용","启用壁纸"],"Bật nền":["Bật wallpaper","Enable wallpaper","壁紙を有効にする","배경화면 사용","启用壁纸"],"Chọn nền":["Thư viện","Library","ライブラリ","라이브러리","素材库"],"Chưa chọn nền":["Chọn wallpaper…","Choose a wallpaper…","壁紙を選択…","배경화면 선택…","选择壁纸…"],"Chọn ảnh hoặc video":["Thêm ảnh hoặc video","Add photo or video","画像・動画を追加","사진 또는 동영상 추가","添加图片或视频"],"Xóa nền đã chọn":["Xóa khỏi thư viện","Remove from library","ライブラリから削除","라이브러리에서 삭제","从素材库删除"],"Xác nhận xóa":["Xóa wallpaper","Delete wallpaper","壁紙を削除","배경화면 삭제","删除壁纸"],"Giữ lại":["Giữ lại","Keep it","残す","유지","保留"],"Thêm vào thư viện":["Thêm vào thư viện","Add to library","ライブラリに追加","라이브러리에 추가","添加到素材库"],"Hủy":["Hủy","Cancel","キャンセル","취소","取消"],"Độ tối":["Làm tối nền","Dim wallpaper","壁紙の暗さ","배경 어둡게","壁纸亮度遮罩"],"Ưu tiên chữ dễ đọc":["Tăng độ rõ của chữ","Improve text contrast","文字を読みやすくする","텍스트 대비 높이기","增强文字对比度"],"Liquid glass":["Liquid Glass","Liquid Glass","Liquid Glass","Liquid Glass","Liquid Glass"],"Cách hiển thị":["Cách căn ảnh","Image fit","画像の表示方法","이미지 맞춤","图片适应方式"],"Phủ đầy khung":["Lấp đầy","Fill","画面いっぱい","채우기","填充"],"Giữ toàn khung":["Vừa khung","Fit","全体を表示","맞추기","适应"],"FPS hình nền":["Giới hạn FPS","Frame rate limit","フレームレート上限","프레임 속도 제한","帧率限制"],"Không giới hạn":["Không giới hạn","Unlimited","無制限","제한 없음","无限制"],"Kiểu gradient":["Phủ màu nền","Color overlay","カラーオーバーレイ","색상 오버레이","颜色叠加"],"Lớp phủ màu":["Phủ màu nền","Color overlay","カラーオーバーレイ","색상 오버레이","颜色叠加"],"Không phủ màu":["Tắt","Off","オフ","끄기","关闭"],"Một màu":["Màu đơn","Solid color","単色","단색","纯色"],"Gradient dọc":["Gradient dọc","Linear gradient","縦グラデーション","선형 그라데이션","线性渐变"],"Gradient tỏa tròn":["Gradient tròn","Radial gradient","円形グラデーション","원형 그라데이션","径向渐变"],"Màu đầu":["Màu chính","Primary color","メインカラー","기본 색상","主色"],"Màu cuối":["Màu phụ","Secondary color","サブカラー","보조 색상","辅助色"],"Độ phủ màu":["Độ đậm màu","Overlay opacity","色の不透明度","색상 불투명도","叠加不透明度"],"Bề mặt khung chat":["Khung nhập prompt","Prompt box","プロンプト入力欄","프롬프트 입력창","提示词输入框"],"Kiểu nền khung chat":["Kiểu hiển thị","Surface style","背景スタイル","배경 스타일","背景样式"],"Liquid glass theo nền":["Kính mờ","Frosted glass","すりガラス","반투명 유리","磨砂玻璃"],"Gradient":["Gradient","Gradient","グラデーション","그라데이션","渐变"],"Màu đặc":["Màu đơn","Solid color","単色","단색","纯色"],"Dùng màu lớp phủ hình nền":["Đồng bộ màu wallpaper","Match wallpaper colors","壁紙の色に合わせる","배경화면 색상 동기화","同步壁纸颜色"],"Màu đầu khung chat":["Màu chính","Primary color","メインカラー","기본 색상","主色"],"Màu cuối khung chat":["Màu phụ","Secondary color","サブカラー","보조 색상","辅助色"],"Độ phủ khung chat":["Độ đậm nền ô nhập","Prompt opacity","入力欄の不透明度","입력창 불투명도","输入框不透明度"],"Độ mờ kính khung chat":["Độ mờ kính","Background blur","ぼかし","배경 흐림","背景模糊"],"Đóng cấu hình":["Đóng cài đặt","Close settings","設定を閉じる","설정 닫기","关闭设置"],"Xem trước hình nền\nChữ mẫu để kiểm tra độ tương phản.":["Preview","Preview","プレビュー","미리보기","预览"],"Auto save":["Thay đổi được lưu tự động","Changes save automatically","変更は自動保存されます","변경 사항은 자동 저장됩니다","更改会自动保存"],"Performance hint":["Tự dừng khi thu nhỏ hoặc chuyển sang ứng dụng khác. FPS thực tế tùy video và màn hình.","Pauses when minimized or unfocused. Actual FPS depends on your video and display.","最小化・非アクティブ時は自動停止。実際のFPSは動画と画面に依存します。","최소화하거나 다른 앱으로 전환하면 일시 정지합니다. 실제 FPS는 영상과 화면에 따라 달라집니다.","最小化或切换应用时自动暂停。实际帧率取决于视频和显示器。"],"Glass hint":["Bo góc và hiệu ứng kính. Tắt để dùng bố cục gốc, vẫn giữ wallpaper.","Rounded glass surfaces. Turn off for the original layout while keeping your wallpaper.","角丸とガラス効果。オフにすると壁紙を残して元のレイアウトに戻ります。","유리 효과와 둥근 모서리. 끄면 배경은 유지하고 기본 레이아웃을 사용합니다.","圆角与玻璃效果。关闭后保留壁纸，恢复原始布局。"],"Color hint":["Tắt đồng bộ để chọn màu riêng cho ô nhập prompt.","Turn off matching to choose custom prompt box colors.","同期をオフにすると入力欄の色を個別に選べます。","동기화를 끄면 입력창 색상을 직접 선택할 수 있습니다.","关闭同步可自定义输入框颜色。"],"Xóa khỏi thư viện":["Xóa khỏi thư viện","Remove from library","ライブラリから削除","라이브러리에서 삭제","从素材库删除"],"Xem trước":["Xem trước","Preview","プレビュー","미리보기","预览"],"Không đọc được tệp nền này.":["Không mở được wallpaper này.","Could not open this wallpaper.","この壁紙を開けません。","배경화면을 열 수 없습니다.","无法打开此壁纸。"],"Chọn ảnh/video hỗ trợ, tối đa 150 MB.":["Chọn ảnh hoặc video hợp lệ, tối đa 150 MB.","Choose a supported photo or video, up to 150 MB.","対応する画像・動画を選択してください（最大150 MB）。","지원되는 사진 또는 동영상을 선택하세요(최대 150 MB).","请选择支持的图片或视频，最大 150 MB。"]};
  uiText['Cấu hình AGY Custom Themes']=uiText.Settings;
  uiText['Thiết lập AGY Custom Themes']=uiText.Settings;
  uiText['Tùy chỉnh nền']=uiText.Settings;
  const t = key => uiText[key]?.[languages.indexOf(uiLanguage)] || key;
  const surfaceNodes = new Set();
  const surfaceStyle = el('style'); document.head.append(surfaceStyle); own.add(surfaceStyle);
  function el(tag, attrs = {}, text = '') {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([name, value]) => node.setAttribute(name, value));
    if(uiText[text])node.setAttribute('data-i18n',text);
    if(attrs['aria-label']){
      if(tag==='input'||tag==='select')node.setAttribute('data-setting-label',attrs['aria-label']);
      if(uiText[attrs['aria-label']]){node.setAttribute('data-i18n-aria',attrs['aria-label']);node.setAttribute('aria-label',t(attrs['aria-label']));}
    }
    node.textContent = t(text); return node;
  }
  function status(text = '') { message.textContent = t(text); message.hidden = !text; }
  async function api(path, options = {}) {
    const response = await fetch(base + path, { ...options, credentials: 'omit', signal: session.signal });
    if (!response.ok) throw Error('Không thực hiện được (' + response.status + ')');
    return response.json();
  }
  const style = el('style');
  style.textContent = [
    '[data-agy-custom-themes-root][data-hw-full],[data-agy-custom-themes-root][data-hw-preview-active]{isolation:isolate!important}',
    '[data-agy-custom-themes-root][data-hw-full]{background:transparent!important}',
    '[data-agy-custom-themes-root][data-hw-relative]{position:relative!important}',
    '[data-agy-custom-themes-layer]{position:absolute;z-index:-1;overflow:hidden;pointer-events:none;background:#10131b;contain:paint}',
    '[data-agy-custom-themes-root][data-hw-full] [data-agy-custom-themes-layer]{position:fixed;inset:0}',
    '[data-hw-full] [data-main-content-body],[data-hw-full] [data-side-panel-body],[data-hw-full] .bg-sidebar,[data-hw-full] .agy-inset-shell{background-color:transparent!important}',
    '[data-hw-full] [data-hw-native-fade]{background-image:none!important}',
    '[data-agy-custom-themes-layer]>video,[data-agy-custom-themes-layer]>img,[data-agy-custom-themes-layer]>canvas{position:absolute;inset:0;height:100%;width:100%;display:block}',
    '[data-hw-shade]{position:absolute;inset:0;pointer-events:none}',
    '[data-hw-readable][data-hw-tone="dark"]{--hw-text-shadow:0 1px 2px #000,0 0 4px #000b;--hw-readable-fg:#f8faff;--hw-readable-muted:#eef2f8}',
    '[data-hw-readable][data-hw-tone="light"]{--hw-text-shadow:0 1px 1px #fffc;--hw-readable-fg:#111827;--hw-readable-muted:#253248}',
    '[data-hw-readable] [data-testid="agent-response"] :where(p,li,td,th,h1,h2,h3,h4,blockquote),[data-hw-readable] [data-testid="user-message"],[data-hw-readable] .bg-sidebar{color:var(--hw-readable-fg)!important;text-shadow:var(--hw-text-shadow)!important}',
    '[data-hw-readable] .bg-sidebar :where(a,button,span,p,h2,h3,label),[data-hw-readable] [data-main-content-header] :where(a,button,span){text-shadow:var(--hw-text-shadow)!important}',
    '[data-hw-readable] .bg-sidebar :where(.text-muted-foreground,.text-secondary-foreground,.text-foreground){color:var(--hw-readable-muted)!important}',
    '[data-hw-readable] .bg-sidebar :where(.opacity-50,.opacity-60,.opacity-70,.opacity-75){opacity:1!important}',
    '[data-hw-readable] .bg-sidebar [data-hw-project-label]{color:var(--hw-readable-fg)!important;font-weight:600!important;opacity:1!important}',
    '[data-agy-themes-glass-active]{--hw-glass-fg:#f4f7fd;--hw-glass-bg:rgba(20,27,43,.76);--hw-glass-control:rgba(38,47,67,.64);--hw-glass-edge:rgba(255,255,255,.24);--hw-glass-highlight:rgba(255,255,255,.16);--hw-glass-shadow:0 10px 32px #0003;--hw-glass-reflection:linear-gradient(135deg,rgba(255,255,255,.16),rgba(255,255,255,.025) 45%,rgba(130,180,255,.06))}',
    '[data-agy-themes-glass-active][data-agy-themes-glass-tone="light"]{--hw-glass-fg:#142034;--hw-glass-bg:rgba(250,253,255,.82);--hw-glass-control:rgba(255,255,255,.7);--hw-glass-edge:rgba(255,255,255,.9);--hw-glass-highlight:rgba(255,255,255,.9);--hw-glass-shadow:0 8px 28px #18345125;--hw-glass-reflection:linear-gradient(135deg,rgba(255,255,255,.7),rgba(255,255,255,.1) 50%,rgba(150,190,235,.1))}',
    '[data-hw-glass] .bg-sidebar,[data-hw-glass] [data-main-content-header],[data-hw-glass] [data-testid="agent-input-box"], [data-agy-themes-glass-active] :where([role="menu"],[role="dialog"]:not(#agy-themes-settings),.settings-modal-container){background-color:var(--hw-glass-bg)!important;background-image:var(--hw-glass-reflection)!important;backdrop-filter:blur(12px) saturate(135%);box-shadow:inset 0 1px 0 var(--hw-glass-highlight),inset 0 0 0 1px var(--hw-glass-edge),var(--hw-glass-shadow);color:var(--hw-glass-fg)}',
    '[data-hw-glass] [data-main-content-body],[data-hw-glass] [data-side-panel-body]{background-image:linear-gradient(145deg,rgba(255,255,255,.06),rgba(255,255,255,.015))!important;box-shadow:inset 0 1px 0 var(--hw-glass-highlight),inset 0 0 0 1px var(--hw-glass-edge)}',
    '[data-hw-glass] [data-testid="agent-input-box"]{border-radius:16px}',
    '[data-hw-glass] .bg-sidebar :where(a,button){border-radius:8px}',
    '[data-hw-glass] .bg-sidebar :where(a,button):hover,[data-hw-glass] [data-testid="pane-titlebar-toolbar"] button:hover{background-color:var(--hw-glass-control)!important;box-shadow:inset 0 0 0 1px var(--hw-glass-edge)}',
    '[data-hw-glass] .bg-sidebar a[aria-current="page"],[data-hw-glass] .bg-sidebar [data-state="active"]{background-color:var(--hw-glass-control)!important}',
    '#agy-custom-themes-launch{font:13px system-ui;cursor:pointer;flex:none;box-sizing:border-box}',
    '#agy-themes-quota{position:relative;display:flex;align-items:center;flex:0 1 auto;min-width:54px;max-width:140px;margin-left:8px;height:28px;overflow:hidden;white-space:nowrap;font:12px/20px system-ui;color:inherit;pointer-events:auto}',
    '#agy-themes-quota[hidden],#agy-themes-quota-details[hidden]{display:none}#agy-themes-quota button{display:flex;align-items:center;gap:5px;flex:0 1 auto;min-width:0;overflow:hidden;border:0;border-radius:8px;padding:0 4px;height:28px;font:inherit;color:inherit;background:#202735eb;cursor:pointer}#agy-themes-quota button:hover{border-color:#9dcfff99}#agy-themes-quota button:focus-visible{outline:2px solid #9acfff;outline-offset:-2px}#agy-themes-quota [data-low]{color:#f5b980}',
    '#agy-themes-quota [data-ring]{width:9px;height:9px;border-radius:50%;background:conic-gradient(currentColor var(--quota-fill),#91a6c133 0);mask:radial-gradient(transparent 45%,#000 50%);flex:none}',
    '#agy-themes-quota-details{position:fixed;z-index:10000;box-sizing:border-box;width:320px;max-width:calc(100vw - 24px);max-height:300px;overflow:auto;padding:14px;border:1px solid #a1bad54d;border-radius:18px;background:#172030f5;color:#f3f7ff;font:12px/1.5 system-ui;box-shadow:0 12px 36px #0005}#agy-themes-quota-details h3{font:600 13px system-ui;margin:0 0 10px}#agy-themes-quota-details p{margin:10px 0}#agy-themes-quota-details small{display:block;opacity:.8}',
    '[data-agy-themes-glass-active] #agy-themes-quota{color:var(--hw-glass-fg);text-shadow:0 1px 2px #0006}',
    '[data-agy-themes-glass-active] #agy-themes-quota button,[data-agy-themes-glass-active] #agy-themes-quota-details{background-color:var(--hw-glass-bg);background-image:var(--hw-glass-reflection);color:var(--hw-glass-fg);backdrop-filter:blur(16px) saturate(140%);box-shadow:inset 0 1px 0 #ffffff35,inset 0 -1px 0 #a8caff20}',
    '#agy-custom-themes-launch[data-host]{position:static;width:28px;height:28px;padding:0;margin:0 4px;border:0;border-radius:6px;background:transparent;color:inherit}',
    '#agy-custom-themes-launch[data-host]:hover{background:#8882}',
    '#agy-custom-themes-launch:not([data-host]){padding:9px 12px;border:1px solid #414955;border-radius:8px;background:#202733;color:#f3f5f8;width:100%;margin-bottom:12px}',
    '#agy-custom-themes-panel{box-sizing:border-box;min-width:0;color:#edf1f7;font:14px/1.5 system-ui}',
    '#agy-custom-themes-panel[hidden]{display:none}',
    '#agy-custom-themes-panel label{display:grid;gap:6px;margin:14px 0}',
    '#agy-custom-themes-panel .hw-check{display:flex;align-items:center;gap:8px}',
    '#agy-custom-themes-panel select,#agy-custom-themes-panel button{box-sizing:border-box;min-width:0;width:100%;padding:9px;border:1px solid #414955;border-radius:8px;background:#202733;color:#f3f5f8;font:inherit}',
    '#agy-custom-themes-panel input[type=range]{width:100%;margin:0;accent-color:#bd5265}',
    '#agy-custom-themes-panel input[type=color]{width:100%;height:36px;padding:3px;border:1px solid #414955;border-radius:6px;background:#202733}',
    '#agy-custom-themes-panel .hw-colors{display:grid;grid-template-columns:1fr 1fr;gap:12px}',
    '#agy-custom-themes-panel [data-candidate]{margin:14px 0;padding:12px;border:1px solid #9a5260;border-radius:10px;background:#1a202a}',
    '#agy-custom-themes-panel [data-candidate][hidden]{display:none}',
    '#agy-custom-themes-panel [data-candidate] strong{overflow-wrap:anywhere}',
    '#agy-custom-themes-panel [data-candidate] img,#agy-custom-themes-panel [data-candidate] video{width:100%;max-height:170px;object-fit:contain;display:block;margin:8px 0}',
    '#agy-custom-themes-panel .hw-actions{display:flex;gap:8px}',
    '#agy-custom-themes-panel [role=status]{color:#f5c6cd;display:block;margin-top:12px}',
    '#agy-custom-themes-panel [role=status][hidden]{display:none}',
    '#agy-custom-themes-panel button:focus-visible,#agy-custom-themes-launch:focus-visible{outline:2px solid #e7a0ac;outline-offset:2px}',
    '#agy-themes-settings{width:min(1000px,calc(100vw - 48px));max-height:calc(100vh - 48px);padding:0;margin:auto;border:1px solid #414955;border-radius:14px;background:#151a24;color:#edf1f7;font:14px system-ui;box-shadow:0 20px 80px #0009}',
    '#agy-themes-settings:not([open]){display:none}',
    '#agy-themes-settings,#agy-themes-settings *{box-sizing:border-box}',
    '#agy-themes-settings::backdrop{background:#05070b66}',
    '#agy-themes-settings .hw-modal-header{display:flex;align-items:center;justify-content:space-between;padding:16px 22px;border-bottom:1px solid #303744}',
    '#agy-themes-settings .hw-modal-header button{border:0;background:transparent;color:inherit;font:22px system-ui;cursor:pointer;padding:0 6px}',
    '#agy-themes-settings .hw-modal-body{display:flex;flex-direction:column;gap:18px;padding:22px;max-height:calc(100vh - 130px);overflow:auto}',
    '#agy-themes-settings [data-modal-preview]{position:relative;width:100%;aspect-ratio:16/9;max-height:45vh;overflow:hidden;background:#080b12;border:1px solid #303744;border-radius:10px}',
    '#agy-themes-settings [data-preview-name]{display:block;margin:0 0 10px;overflow-wrap:anywhere;font-weight:600}',
    '#agy-themes-settings [data-modal-preview]>video,#agy-themes-settings [data-modal-preview]>img,#agy-themes-settings [data-modal-preview]>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}',
    '#agy-themes-settings .hw-preview-text{position:absolute;inset:18px;color:#f1f5f9;line-height:1.7;white-space:pre-line;text-shadow:0 1px 3px #000b;pointer-events:none}',
    '@media(max-width:760px){#agy-themes-settings .hw-modal-body{grid-template-columns:1fr}#agy-themes-settings [data-modal-preview]{position:relative;max-height:220px}}',
    '#agy-themes-settings[data-hw-glass]{background-color:var(--hw-glass-bg);background-image:var(--hw-glass-reflection);color:var(--hw-glass-fg);border-color:var(--hw-glass-edge);backdrop-filter:blur(16px) saturate(145%);box-shadow:inset 0 1px 0 var(--hw-glass-highlight),0 22px 80px #0005}',
    '#agy-themes-settings[data-hw-glass] #agy-custom-themes-panel{color:var(--hw-glass-fg)}',
    '#agy-themes-settings[data-hw-glass] .hw-modal-header{border-color:var(--hw-glass-edge);background:var(--hw-glass-reflection)}',
    '#agy-themes-settings[data-hw-glass] :where(select,button,input[type="color"]){background-color:var(--hw-glass-control)!important;background-image:var(--hw-glass-reflection)!important;color:var(--hw-glass-fg)!important;border-color:var(--hw-glass-edge)!important;box-shadow:inset 0 1px 0 var(--hw-glass-highlight),0 2px 8px #0001}',
    '#agy-themes-settings[data-hw-glass] [data-candidate]{background:var(--hw-glass-control);border-color:var(--hw-glass-edge)}',
    '#agy-themes-settings[data-hw-glass] [role="status"]{color:var(--hw-glass-fg)}',
    '#agy-themes-settings[data-hw-glass] option{background:#172133;color:#f4f7fd}',
    '#agy-themes-settings[data-hw-glass]::backdrop{background:#060b145c}',
    // Rounded lens hierarchy: only paint/compositing changes; native pane geometry is preserved.
    '[data-agy-themes-glass-active]{--hw-glass-bg:rgba(22,30,47,.53);--hw-glass-control:rgba(75,91,121,.23);--hw-glass-edge:rgba(225,239,255,.32);--hw-glass-highlight:rgba(255,255,255,.48);--hw-glass-shadow:0 12px 32px #0208172b,0 2px 6px #02081718;--hw-glass-reflection:radial-gradient(ellipse at 0% 0%,#ffffff30,transparent 58%),linear-gradient(145deg,#ffffff15,transparent 42%,#a9cfff0a 72%,#ffffff12);--hw-glass-bevel:inset 0 1px 1px #ffffff66,inset 1px 0 1px #ffffff26,inset 0 -1px 1px #b8d9ff30,inset -1px 0 1px #ffffff14;--hw-radius-pane:24px;--hw-radius-control:14px}',
    '[data-agy-themes-glass-active][data-agy-themes-glass-tone="light"]{--hw-glass-bg:rgba(244,249,255,.63);--hw-glass-control:rgba(255,255,255,.39);--hw-glass-edge:rgba(255,255,255,.8);--hw-glass-highlight:#fff;--hw-glass-shadow:0 12px 32px #29466c1c,0 2px 6px #29466c12;--hw-glass-reflection:radial-gradient(ellipse at 0% 0%,#ffffffaa,transparent 60%),linear-gradient(145deg,#ffffff55,transparent 45%,#aacfff18 76%,#ffffff44);--hw-glass-bevel:inset 0 1px 1px #fff,inset 1px 0 1px #ffffffb3,inset 0 -1px 1px #97b4da44,inset -1px 0 1px #ffffff80}',
    '[data-hw-glass] .bg-sidebar,[data-hw-glass] [data-main-content-header],[data-hw-glass] [data-testid="agent-input-box"],[data-agy-themes-glass-active] :where([role="menu"],[role="dialog"]:not(#agy-themes-settings),.settings-modal-container){border-radius:var(--hw-radius-pane)!important;background-clip:padding-box;backdrop-filter:blur(18px) saturate(155%);box-shadow:var(--hw-glass-bevel),inset 0 0 0 1px var(--hw-glass-edge),var(--hw-glass-shadow)}',
    '[data-hw-glass] :where([data-main-content-body],[data-side-panel-body],.agy-inset-shell){border-radius:var(--hw-radius-pane)!important;box-shadow:inset 0 1px 0 #ffffff24,inset 0 0 0 1px #ffffff18}',
    '[data-hw-glass] .bg-sidebar :where(a,button),[data-hw-glass] [data-testid="pane-titlebar-toolbar"] button{border-radius:var(--hw-radius-control)!important;transition:background-color 180ms ease,box-shadow 180ms ease}',
    '[data-hw-glass] .bg-sidebar :where(a,button):hover,[data-hw-glass] [data-testid="pane-titlebar-toolbar"] button:hover{background-image:var(--hw-glass-reflection)!important;box-shadow:var(--hw-glass-bevel),inset 0 0 0 1px var(--hw-glass-edge),0 3px 10px #0001}',
    '#agy-themes-settings[data-hw-glass]{border-radius:30px;overflow:hidden;backdrop-filter:blur(24px) saturate(160%);box-shadow:var(--hw-glass-bevel),inset 0 0 0 1px #ffffff18,0 24px 72px #0005}',
    '#agy-themes-settings[data-hw-glass] .hw-modal-header{border-radius:29px 29px 0 0;border-bottom-color:#ffffff14}',
    '#agy-themes-settings[data-hw-glass] .hw-modal-body{gap:22px;scrollbar-width:thin;scrollbar-color:#a6bed84d transparent}',
    '#agy-themes-settings[data-hw-glass] :where(select,button,input[type="color"],[data-candidate]){border-radius:var(--hw-radius-control)!important;box-shadow:var(--hw-glass-bevel),0 3px 10px #0001;transition:background-color 180ms ease,box-shadow 180ms ease}',
    '#agy-themes-settings[data-hw-glass] button:not(:disabled):hover{background-color:var(--hw-glass-edge)!important;box-shadow:var(--hw-glass-bevel),0 4px 14px #0002}',
    '#agy-themes-settings[data-hw-glass] .hw-modal-header button{width:32px;height:32px;padding:0;display:grid;place-items:center;border-radius:50%!important}',
    '#agy-themes-settings[data-hw-glass] :where([data-modal-preview],[data-candidate] img,[data-candidate] video){border-radius:20px;box-shadow:inset 0 0 0 1px var(--hw-glass-edge)}',
    '#agy-themes-settings[data-hw-glass] input[type="checkbox"]{accent-color:#80b9ef;cursor:pointer}',
    '#agy-themes-settings[data-hw-glass] input[type="range"]{accent-color:#80b9ef;cursor:pointer;border-radius:999px}',
    '#agy-themes-settings[data-hw-glass] :where(button,select,input):focus-visible{outline:2px solid #9acfff;outline-offset:3px}',
    '@supports(corner-shape:squircle){[data-hw-glass] :where(.bg-sidebar,[data-main-content-header],[data-main-content-body],[data-side-panel-body],[data-testid="agent-input-box"]),#agy-themes-settings[data-hw-glass],#agy-themes-settings[data-hw-glass] :where(select,button,[data-modal-preview],[data-candidate]){corner-shape:squircle}}',
    '@media(prefers-reduced-motion:reduce){[data-hw-glass] .bg-sidebar :where(a,button),[data-hw-glass] [data-testid="pane-titlebar-toolbar"] button,#agy-themes-settings[data-hw-glass] :where(select,button,input){transition:none!important}}',
    // The host toolbar paints an opaque shell-canvas behind its trailing buttons/fade.
    // Clear that paint without clipping the toolbar: its popovers must remain usable.
    '[data-hw-full] [data-main-content-header]{--shell-canvas:transparent}',
    '[data-hw-full] [data-main-content-header] [class*="--shell-canvas"]{background-color:transparent!important;background-image:none!important}',
    '[data-hw-glass] [data-main-content-header]{border-radius:20px!important;box-shadow:var(--hw-glass-bevel),inset 0 0 0 1px var(--hw-glass-edge)}',
    '[data-hw-full] [data-main-content-header]>div{border-radius:inherit;corner-shape:inherit}',
    '[data-hw-full] .agy-inset-shell{border-radius:0!important;box-shadow:none}',
    '[data-hw-full] .agy-inset-shell>[class~="absolute"][class~="right-0"]{--shell-canvas:transparent}',
    '[data-hw-full] .agy-inset-shell>[class~="absolute"][class~="right-0"] [class*="--shell-canvas"]{background:transparent!important;border-radius:0!important}',
    // Surface spacing is scoped to discovered pane frames; native split/resize structure stays intact.
    '[data-hw-glass] [data-hw-pane-frame]{padding:8px 8px 8px 4px!important;gap:8px!important;box-sizing:border-box}',
    '[data-hw-glass] [data-hw-pane-frame]>[data-main-content-body]{margin:0!important}',
    '[data-hw-glass] [data-hw-sidebar-surface]{margin:8px 4px 8px 8px!important;width:calc(100% - 12px)!important;height:calc(100% - 16px)!important;box-sizing:border-box}',
    // Sidebar samples the wallpaper layer, independently of the prompt surface.
    '[data-hw-full] [data-hw-sidebar-surface]{background:transparent!important;backdrop-filter:none!important}',
    '[data-hw-glass] :is([data-hw-sidebar-surface],[data-main-content-header],[data-hw-titlebar]){background:transparent!important;backdrop-filter:blur(var(--hw-sidebar-blur,9px)) saturate(125%)!important}',
    '[data-hw-full] [data-hw-sidebar-surface] .bg-sidebar{background:transparent!important;box-shadow:none!important;backdrop-filter:none!important;border-radius:0!important}',
    '[data-agy-themes-glass-active] [role="menu"]{background-color:rgba(26,34,51,.96)!important;backdrop-filter:blur(28px) saturate(125%)!important;color:#f4f7fd!important;border-radius:14px!important;text-shadow:none!important;isolation:isolate}',
    '[data-agy-themes-glass-active][data-agy-themes-glass-tone="light"] [role="menu"]{background-color:rgba(244,248,255,.97)!important;color:#142034!important}',
    '[data-agy-themes-glass-active] [role="menu"] :where([role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]){color:inherit!important;text-shadow:none!important}',
    '[data-hw-glass] [data-hw-titlebar]{background:transparent!important;backdrop-filter:blur(var(--hw-sidebar-blur,9px)) saturate(125%)!important;box-shadow:inset 0 -1px 0 #ffffff26}',
    '[data-hw-full] [data-hw-titlebar]>[class*="--shell-canvas"]{background:transparent!important}',
    '[data-hw-chat-surface] [data-testid="agent-input-box"]{background:var(--hw-chat-paint)!important;backdrop-filter:var(--hw-chat-backdrop)!important}',
    '[data-hw-full]:not([data-hw-glass]) [data-main-content-body]{margin:0!important;border-radius:0!important;box-shadow:none!important}',
    // Native composer paints two opaque nested layers plus a black outer ring.
    // The user's surface is painted once on agent-input-box; these shells only provide layout.
    '[data-hw-chat-surface] [data-testid="agent-input-box"] :where(.surface-composer,.surface-composer-card){background:transparent!important;box-shadow:none!important;border-color:transparent!important}',
    '[data-hw-glass] [data-hw-sidebar-surface],[data-hw-glass] [data-main-content-body],[data-hw-glass] [data-side-panel-body]{border-radius:24px!important}',
    '[data-hw-glass] [data-main-content-header]{border-radius:20px!important}',
    '[data-hw-chat-surface] [data-testid="agent-input-box"]{border-radius:24px!important}',
    '[data-hw-full]:not([data-hw-glass]) :where([data-hw-sidebar-surface],[data-main-content-header],[data-side-panel-body],[data-hw-titlebar],[data-testid="agent-input-box"]){box-shadow:none!important}',
    // This native Side Panel portal is outside the header; follow the glass inset only.
    '[data-hw-glass] .agy-inset-shell>[class~="absolute"][class~="right-0"]:has([data-testid="toggle-aux-sidebar"]){top:8px!important;right:8px!important}',
    // Compact settings workbench: preview at left, task-based controls at right.
    '#agy-themes-settings{width:min(940px,calc(100vw - 40px));max-height:calc(100vh - 40px);font-family:"Segoe UI Variable","Segoe UI",system-ui,sans-serif;border-radius:22px;background:#171c27}',
    '#agy-themes-settings .hw-modal-header{padding:16px 20px;gap:16px}',
    '#agy-themes-settings .hw-heading{display:flex;align-items:baseline;gap:12px;min-width:0}#agy-themes-settings .hw-heading strong{font-size:16px;letter-spacing:-.3px}#agy-themes-settings .hw-heading span{font-size:12px;opacity:.65}',
    '#agy-themes-settings .hw-modal-body{display:grid;grid-template-columns:minmax(200px,280px) minmax(0,1fr);align-items:start;gap:24px;padding:20px;max-height:calc(100vh - 112px);overflow:auto;scrollbar-width:thin}',
    '#agy-themes-settings [data-preview-block]{position:sticky;top:0;min-width:0}#agy-themes-settings [data-preview-name]{font-size:12px;font-weight:500;opacity:.8;margin:0 0 10px;line-height:1.5}',
    '#agy-themes-settings [data-modal-preview]{aspect-ratio:4/3;max-height:240px;border-radius:16px}#agy-themes-settings .hw-preview-text{inset:14px;font-size:12px;line-height:1.6}',
    '#agy-custom-themes-panel .hw-preferences{display:flex;justify-content:flex-end;margin-bottom:14px}#agy-custom-themes-panel .hw-preferences .hw-field{display:flex;align-items:center;gap:10px}#agy-custom-themes-panel .hw-preferences select{width:140px}',
    '#agy-custom-themes-panel .hw-tabs{display:flex;gap:4px;padding:4px;border-radius:13px;background:#0002;margin-bottom:18px}',
    '#agy-themes-settings #agy-custom-themes-panel .hw-tabs button,#agy-custom-themes-panel .hw-tabs button{width:auto;flex:1;min-height:36px;padding:7px 8px;border:0!important;border-radius:10px!important;background:transparent!important;background-image:none!important;box-shadow:none!important;font-size:12px;font-weight:600;white-space:nowrap;color:inherit}',
    '#agy-themes-settings #agy-custom-themes-panel .hw-tabs button[aria-selected="true"],#agy-custom-themes-panel .hw-tabs button[aria-selected="true"]{background:#ffffff1c!important;box-shadow:0 1px 4px #0002!important}',
    '#agy-custom-themes-panel [hidden]{display:none!important}#agy-custom-themes-panel .hw-page{display:grid;gap:15px;min-width:0}#agy-custom-themes-panel .hw-page h3{font-size:13px;margin:7px 0 0;padding-top:16px;border-top:1px solid #9baac329}',
    '#agy-custom-themes-panel .hw-field{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px 12px;margin:0;font-size:12px;line-height:1.5}#agy-custom-themes-panel .hw-field>select,#agy-custom-themes-panel .hw-field>input[type="range"],#agy-custom-themes-panel .hw-field>input[type="color"]{grid-column:1/-1}',
    '#agy-custom-themes-panel .hw-field>output{font-size:11px;font-variant-numeric:tabular-nums;opacity:.75;min-width:36px;text-align:right}#agy-custom-themes-panel .hw-field:has(input:disabled){opacity:.45}',
    '#agy-custom-themes-panel select,#agy-custom-themes-panel button{font-size:12px;line-height:1.4;padding:9px 11px;min-height:36px;border-color:#9baac333;cursor:pointer}#agy-custom-themes-panel select{padding-right:25px}',
    '#agy-custom-themes-panel .hw-check{display:grid;grid-template-columns:minmax(0,1fr) 36px;min-height:28px}#agy-custom-themes-panel input[role="switch"]{appearance:none;position:relative;box-sizing:border-box;width:36px;height:20px;margin:0;border:1px solid #a0afc447;border-radius:999px;background:#7e89964a;cursor:pointer}#agy-custom-themes-panel input[role="switch"]::before{content:"";position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#e8eef8;box-shadow:0 1px 3px #0003}#agy-custom-themes-panel input[role="switch"]:checked{background:#b34f68;border-color:#d77b91}#agy-custom-themes-panel input[role="switch"]:checked::before{left:18px}',
    '#agy-custom-themes-panel input[type="range"]{accent-color:#c8758c;height:20px}#agy-custom-themes-panel input[type="color"]{height:32px;border-radius:9px;padding:2px}',
    '#agy-custom-themes-panel .hw-media-actions{display:flex;gap:8px}#agy-custom-themes-panel .hw-media-actions button{width:auto;flex:1}#agy-custom-themes-panel .hw-media-actions .hw-primary{background:#af4d65!important;border-color:#d17a8f!important;color:#fff!important}#agy-custom-themes-panel .hw-media-actions .hw-danger{flex:.8;background:transparent!important;color:inherit!important;font-size:11px;opacity:.8}',
    '#agy-custom-themes-panel .hw-hint{margin:-7px 0 0;font-size:11px;line-height:1.6;opacity:.65;max-width:60ch}#agy-custom-themes-panel .hw-save-note{margin:20px 0 0;font-size:11px;opacity:.55;padding-top:12px;border-top:1px solid #9baac324}',
    '#agy-custom-themes-panel :where(button,input,select):focus-visible{outline:2px solid #e39ab0!important;outline-offset:3px}#agy-custom-themes-panel button:disabled{opacity:.4;cursor:default}',
    '@media(max-width:760px){#agy-themes-settings .hw-modal-body{grid-template-columns:1fr;gap:18px;padding:16px}#agy-themes-settings [data-preview-block]{position:static}#agy-themes-settings [data-modal-preview]{aspect-ratio:3/1;max-height:140px}#agy-themes-settings .hw-heading span{display:none}}',
    '@media(prefers-reduced-motion:reduce){#agy-custom-themes-panel *{transition:none!important}}',
    '#agy-themes-settings #agy-custom-themes-panel :is(select,input[type="color"],.hw-media-actions button){box-shadow:inset 0 1px 0 #ffffff0d!important;border:1px solid #a9bbd633!important;border-radius:10px!important;background-image:none!important}',
    '#agy-themes-settings #agy-custom-themes-panel select{background-color:#111b2c66!important}',
    '#agy-themes-settings #agy-custom-themes-panel input[type="range"]{accent-color:#c8758c}',
    '[data-hw-full] .agy-inset-shell>[class~="absolute"][class~="left-0"]:has(:is([data-testid="app-icon-new-conversation-button"],[data-testid="app-logo-menu-trigger"])){left:var(--agt-sidebar-left)!important;top:var(--agt-sidebar-top)!important;width:var(--agt-sidebar-width)!important;justify-content:center!important}',
    '[data-hw-full] .agy-inset-shell>[class~="absolute"][class~="left-0"]:has(:is([data-testid="app-icon-new-conversation-button"],[data-testid="app-logo-menu-trigger"]))>div{padding-left:0!important;padding-right:0!important}',
    '#agy-custom-themes-launch,#agy-themes-settings{app-region:no-drag!important;-webkit-app-region:no-drag!important}',
    '[data-agy-themes-glass-active] body>[class~="fixed"]:has(>[data-testid="window-control-close"]){top:8px!important;right:14px!important}',
    '[data-agy-themes-glass-active] [data-testid="window-control-close"]{width:28px!important;height:28px!important;margin-top:0!important;padding:0!important;align-self:center!important;align-items:center!important;justify-content:center!important}',

    '[data-hw-full] [data-main-content-header] :is(button,a,input,select,[role="button"],[role="combobox"]){app-region:no-drag!important;-webkit-app-region:no-drag!important}',
    // Native window controls keep their original top edge in the newer AGY chrome.
    '[data-hw-full][data-hw-window-controls] [data-main-content-header]{height:var(--titlebar-row-height,46px)!important;min-height:var(--titlebar-row-height,46px)!important;padding-top:0!important;box-sizing:border-box}',
    '[data-hw-full][data-hw-window-controls] [data-main-content-header]>div{height:100%!important;min-height:0!important;box-sizing:border-box;padding-top:var(--titlebar-row-top-padding,4px)!important}',
    '[data-hw-glass][data-hw-window-controls] .agy-inset-shell>[class~="absolute"][class~="right-0"]:has([data-testid="window-controls-reserve"]){top:8px!important;right:8px!important}',
    '[data-hw-full][data-hw-window-controls] .agy-inset-shell>[class~="absolute"][class~="left-0"]:has([data-testid="app-logo-menu-trigger"]){padding-top:var(--titlebar-row-top-padding,4px)!important}',
    '#agy-themes-settings[data-hw-tone="light"]::backdrop{background:#6b7f994d}',
    '#agy-themes-settings[data-hw-tone="light"],#agy-custom-themes-panel[data-hw-tone="light"]{color:#17233b!important;background-color:#f2f6fbeF!important;color-scheme:light}',
    '#agy-themes-settings[data-hw-tone="light"] #agy-custom-themes-panel{background:transparent!important}',
    '#agy-themes-settings[data-hw-tone="light"] #agy-custom-themes-panel :is(select,input[type="color"]){background-color:#ffffffc9!important;color:#17233b!important;border-color:#566b8b55!important}',
    '#agy-themes-settings[data-hw-tone="light"] #agy-custom-themes-panel .hw-tabs button[aria-selected="true"]{background:#3d67951a!important}',
    '#agy-themes-settings[data-hw-tone="light"] #agy-custom-themes-panel input[role="switch"]::before{background:#fff}',
    '#agy-themes-settings[data-hw-tone="light"] #agy-custom-themes-panel :is(button:not(.hw-primary),[data-candidate]){color:#17233b!important;background-color:#e2eaf3!important}',
    '#agy-themes-settings[data-hw-tone="light"] #agy-custom-themes-panel [role="status"]{color:#923e54}',
    '[data-hw-full] [data-testid="agent-input-box"]{color:var(--hw-prompt-fg)!important;--foreground:var(--hw-prompt-fg);--secondary-foreground:var(--hw-prompt-fg);--muted-foreground:var(--hw-prompt-fg);--placeholder:var(--hw-prompt-fg)}',
    '[data-hw-full] [data-testid="agent-input-box"] :is(textarea,[contenteditable="true"]){color:var(--hw-prompt-fg)!important;caret-color:var(--hw-prompt-fg)}',
    '[data-hw-full][data-hw-tone="light"] [data-main-content-header]{color:#17233b!important}',
    '[data-hw-full][data-hw-tone="light"] [data-hw-sidebar-surface]{color:#17233b!important}',
    '#agy-themes-pets{position:fixed;height:28px;z-index:45;pointer-events:none!important;user-select:none;contain:layout style;--pet-travel:120px}',
    '#agy-themes-pets[hidden]{display:none!important}#agy-themes-pets .hw-pet{position:absolute;left:0;bottom:0;width:28px;height:28px;animation:agy-pet-roam var(--pet-speed,12s) linear infinite alternate;animation-delay:var(--pet-delay,0s);will-change:transform}',
    '#agy-themes-pets canvas{width:28px;height:28px;image-rendering:pixelated;filter:drop-shadow(0 1px 1px #1119);animation:agy-pet-step .48s steps(2,end) infinite}',
    '#agy-themes-pets[data-paused] :is(.hw-pet,canvas){animation-play-state:paused!important}',
    '@keyframes agy-pet-roam{from{transform:translateX(0)}to{transform:translateX(var(--pet-travel))}}',
    '@keyframes agy-pet-step{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}',
    '@media(prefers-reduced-motion:reduce){#agy-themes-pets :is(.hw-pet,canvas){animation:none!important}#agy-themes-pets .hw-pet:nth-child(2){left:36px}#agy-themes-pets .hw-pet:nth-child(3){left:72px}}',
    '#agy-themes-pets{height:56px;pointer-events:none!important}',
    '#agy-themes-pets .hw-personal-pet{position:absolute;left:0;bottom:0;width:56px;height:56px;padding:0;border:0;background:transparent;pointer-events:auto;cursor:pointer;app-region:no-drag;-webkit-app-region:no-drag}',
    '#agy-themes-pets .hw-personal-pet canvas{width:56px;height:56px;animation:none!important;image-rendering:pixelated}',
    '#agy-themes-pets .hw-personal-pet:focus-visible{outline:2px solid #dca644;outline-offset:2px;border-radius:8px}',
    '[data-agy-themes-wallpaper-active] :is([role="dialog"],[role="alertdialog"],dialog,.settings-modal-container):not(#agy-themes-settings){background:#1b2230!important;background-image:none!important;color:#f4f7fd!important;--foreground:#f4f7fd;--secondary-foreground:#d7deeb;--muted-foreground:#bbc6d8;text-shadow:none!important;isolation:isolate;backdrop-filter:blur(24px) saturate(125%)!important}',
    '[data-agy-themes-wallpaper-active][data-agy-themes-wallpaper-tone="light"] :is([role="dialog"],[role="alertdialog"],dialog,.settings-modal-container):not(#agy-themes-settings){background:#f4f7fc!important;color:#17233b!important;--foreground:#17233b;--secondary-foreground:#3c4f6a;--muted-foreground:#52657e}',
  ].join('\n');
  document.head.append(style); own.add(style);
  const petTrack=el('div',{id:'agy-themes-pets','aria-hidden':'true',hidden:''});
  const pet=el('button',{class:'hw-personal-pet',type:'button','aria-label':'Pet cat'}),petCanvas=el('canvas',{width:'192',height:'208'});
  pet.append(petCanvas);petTrack.append(pet);document.body.append(petTrack);own.add(petTrack);
  petTrack.removeAttribute('aria-hidden');
  let petAtlas=null,petSkin='',petFrameHandle=0,petLast=0,petElapsed=0,petX=0,petDirection=1,petActionUntil=0,petActionRow=0;
  const reducedMotion=matchMedia('(prefers-reduced-motion:reduce)');
  let petTypingUntil=0,petThinking=false,petHoverPrevious=-1,petLastRow=-1,petUserAt=performance.now(),petRandomAt=performance.now()+3500;
  function petReact(row,duration=1400){petActionRow=row;petActionUntil=performance.now()+duration;petElapsed=0;}
  function petRandomReact(event){
    if(event)petUserAt=performance.now();
    const choices=[0,3,4,5,6,8].filter(row=>row!==petHoverPrevious);
    petHoverPrevious=choices[Math.floor(Math.random()*choices.length)];petReact(petHoverPrevious,1400+Math.random()*600);petRandomAt=performance.now()+4500+Math.random()*4500;
  }
  pet.addEventListener('pointerenter',petRandomReact,events);
  pet.addEventListener('click',petRandomReact,events);
  pet.addEventListener('keydown',e=>{if(e.key==='Escape')petActionUntil=0},events);
  const composerEvent=e=>e.target instanceof Element&&!!e.target.closest('[data-testid="agent-input-box"]');
  document.addEventListener('input',e=>{if(composerEvent(e)){petTypingUntil=performance.now()+2200;petUserAt=performance.now();petActionUntil=0}},{...events,capture:true});
  document.addEventListener('focusin',e=>{if(composerEvent(e)){petUserAt=performance.now();petReact(6,900)}},{...events,capture:true});
  document.addEventListener('keydown',e=>{if(composerEvent(e)&&e.key==='Enter'&&!e.shiftKey){petTypingUntil=0;petReact(6,1800)}},{...events,capture:true});
  function detectPetThinking(){
    const body=root?.querySelector('[data-main-content-body]');if(!body)return false;
    if(body.querySelector('[aria-busy="true"],[data-state="streaming"],[data-is-streaming="true"],[data-testid="input-cancel-button"],[data-testid="stop-generation-button"],[data-testid="stop-button"],[data-testid="stop-streaming-button"]'))return true;
    return [...body.querySelectorAll('button[aria-label]')].some(b=>!b.disabled&&/^(stop|cancel|dừng|hủy|停止|取消|중지)(?:\s|$)/i.test(b.getAttribute('aria-label')||''));
  }
  function petTick(now){
    petFrameHandle=0;if(petTrack.hidden||!foreground()||!petAtlas)return;
    const dt=petLast?Math.min((now-petLast)/1000,.06):0;petLast=now;petElapsed+=dt;
    const width=petWidth,max=Math.max(0,width-56),typing=now<petTypingUntil;
    const resting=(now-petUserAt>30000)||Math.floor(now/6000)%3===2;
    if(!reducedMotion.matches&&!typing&&!petThinking&&now>=petRandomAt&&now>=petActionUntil)petRandomReact();
    const reacting=now<petActionUntil;
    const state=petThinking?'thinking':typing?'typing':reacting?'reacting':resting?'resting':'walking';
    const row=petThinking?(petSkin!=='natural-v1'?9:6):typing?7:reacting?petActionRow:resting?0:petDirection>0?1:2;
    if(!reducedMotion.matches&&state==='walking'){petX+=petDirection*12*dt;if(petX>=max){petX=max;petDirection=-1}if(petX<=0){petX=0;petDirection=1}}
    if(petLastRow!==row){petElapsed=0;petLastRow=row;}
    const count=row<3?7:8,frame=reducedMotion.matches?0:Math.floor(petElapsed*(petThinking?3:7))%count;
    const paintKey=petAtlasVersion+':'+row+':'+frame;
    if(petPaintKey!==paintKey){const ctx=petCanvas.getContext('2d');ctx.clearRect(0,0,192,208);ctx.imageSmoothingEnabled=false;ctx.drawImage(petAtlas,frame*192,row*208,192,208,0,0,192,208);petPaintKey=paintKey;setAttr(petCanvas,'data-frame',frame);setAttr(petCanvas,'data-action',row);}
    petX=Math.max(0,Math.min(petX,max));setStyle(pet,'transform','translateX('+petX.toFixed(2)+'px)');setAttr(pet,'data-state',state);
    if(!reducedMotion.matches)petFrameHandle=requestAnimationFrame(petTick);
  }
  function syncPets(){
    const thinking=detectPetThinking();if(petThinking&&!thinking){petReact(8,2200);petUserAt=performance.now()}petThinking=thinking;
    const composer=root?.querySelector('[data-testid="agent-input-box"]'),r=composer?.getBoundingClientRect();
    const skin=settings?.pet_skin||'natural';
    if(settings&&skin!==petSkin){petSkin=skin;petAtlas=null;const img=new Image();img.onload=()=>{if(petSkin!==skin||stopped)return;petAtlas=img;petAtlasVersion++;petPaintKey='';syncPets()};img.onerror=()=>{petTrack.hidden=true};img.src=base+'pets/'+skin+'.png'}
    petTrack.hidden=!settings?.pixel_pets||!petAtlas||!r||r.width<100||r.top<56||r.top>innerHeight||dialog.open;
    petTrack.toggleAttribute('data-paused',!foreground());
    if(r){const width=Math.min(240,r.width*.48);petWidth=width;setStyle(petTrack,'left',(r.right-width-16)+'px');setStyle(petTrack,'top',(r.top-53)+'px');setStyle(petTrack,'width',width+'px');}
    if(petTrack.hidden||!foreground()){if(petFrameHandle)cancelAnimationFrame(petFrameHandle);petFrameHandle=0;petLast=0}
    else if(!petFrameHandle){petLast=0;petFrameHandle=requestAnimationFrame(petTick)}
  }
  const quota = el('div', { id: 'agy-themes-quota', 'aria-label': 'Quota AGY còn lại', hidden: '' });
  const quotaDetails = el('section', { id:'agy-themes-quota-details', 'aria-label':'Chi tiết quota', hidden:'' });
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
    // Host rerenders/reinjection can leave a detached instance's chip behind.
    // Keep our actual node, rather than trusting the first matching DOM id.
    document.querySelectorAll('[id="agy-themes-quota"],[id="agy-themes-quota-details"]').forEach(node=>{
      if(node!==quota&&node!==quotaDetails)node.remove();
    });
    const composer = document.querySelector('[data-testid="agent-input-box"]');
    const modelTrigger = composer?.querySelector('[data-testid="model-selector-trigger"]');
    const footer = modelTrigger?.closest('.agy-composer-footer');
    let modelGroup = modelTrigger;
    while (modelGroup && modelGroup.parentElement?.parentElement !== footer) modelGroup = modelGroup.parentElement;
    const host = footer && modelGroup?.parentElement;
    if (!composer || !host || document.hidden) { quota.hidden = true; closeQuota(); return; }
    if (quota.parentElement !== host || quota.previousElementSibling !== modelGroup) modelGroup.after(quota);
    const rect = footer.getBoundingClientRect();
    quota.hidden = rect.width < 260 || rect.height < 1;
    if(quota.hidden)closeQuota();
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
    const values = [...groups.values()];
    const normalizeLabel = label => String(label || '').replace(/[()]/g,'').replace(/\s+/g,' ').trim();
    const selectedLabel = normalizeLabel((modelTrigger.getAttribute('aria-label') || '').replace(/^.*current:\s*/i,''));
    const selectedModel = (models || []).find(model => normalizeLabel(model.label) === selectedLabel);
    const selected = selectedModel && values.find(value => value.label === String(selectedModel.label).replace(/\s*\([^)]*\)/g,'').trim() && value.percent === Math.round(selectedModel.quotaInfo?.remainingFraction*1000)/10 && value.seconds === Number(selectedModel.quotaInfo?.resetTime?.seconds || 0));
    const signature = JSON.stringify([values, selectedLabel]);
    if (signature === quotaSignature) return;
    quotaSignature = signature; quotaValues=values; closeQuota(); quota.replaceChildren();
    if (!selected) {
      const chip=el('button',{type:'button','aria-expanded':'false','aria-controls':'agy-themes-quota-details'},'Quota —');
      chip.title='Chưa đọc được quota của model đang chọn'; quota.append(chip); return;
    }
    for (const value of [selected]) {
      const chip=el('button',{type:'button','aria-expanded':'false','aria-controls':'agy-themes-quota-details'},'Quota '+value.percent+'%');
      const ring=el('i',{'data-ring':'','aria-hidden':'true'});ring.style.setProperty('--quota-fill',value.percent+'%');chip.prepend(ring);
      if (value.percent<=10) chip.setAttribute('data-low','');
      chip.title=value.label+' · Còn lại '+value.percent+'%'+(value.seconds?' · Khôi phục '+new Date(value.seconds*1000).toLocaleString('vi-VN'):'');
      quota.append(chip);
    }
  }
  const launch = el('button', { id: 'agy-custom-themes-launch', type: 'button' }, standalone ? 'Tùy chỉnh nền' : '◐');
  launch.title = standalone ? 'Ẩn/hiện tùy chỉnh' : 'Thiết lập AGY Custom Themes';
  launch.setAttribute('aria-label', launch.title);
  if (!standalone) { launch.setAttribute('data-host', ''); launch.setAttribute('aria-haspopup', 'dialog'); launch.setAttribute('aria-controls', 'agy-themes-settings'); launch.setAttribute('aria-expanded', 'false'); }
  const panel = el('section', { id: 'agy-custom-themes-panel', 'aria-label': 'Thiết lập AGY Custom Themes' });
  const message = el('small', { role: 'status', hidden: '' });
  const enabled = el('input', { type: 'checkbox', 'aria-label': 'Bật nền' });
  const select = el('select', { 'aria-label': 'Chọn nền' });
  const fit = el('select', { 'aria-label': 'Cách hiển thị' });
  [['cover', 'Phủ đầy khung'], ['contain', 'Giữ toàn khung']].forEach(([value, text]) => fit.append(el('option', { value }, text)));
  const dim = el('input', { type: 'range', min: '0', max: '90', 'aria-label': 'Độ tối' });
  const readable = el('input', { type: 'checkbox', 'aria-label': 'Ưu tiên chữ dễ đọc' });
  const glass = el('input', { type: 'checkbox', 'aria-label': 'Liquid glass' });
  const fps = el('select',{'aria-label':'FPS hình nền'});
  [['30','30 FPS'],['60','60 FPS'],['120','120 FPS'],['0','Không giới hạn']].forEach(([value,text])=>fps.append(el('option',{value},text)));
  const chatSurface = el('select', { 'aria-label': 'Kiểu nền khung chat' });
  [['glass','Liquid glass theo nền'],['gradient','Gradient'],['solid','Màu đặc']].forEach(([value,text])=>chatSurface.append(el('option',{value},text)));
  const chatFollow = el('input', {type:'checkbox','aria-label':'Dùng màu lớp phủ hình nền'});
  const chatStart = el('input', {type:'color','aria-label':'Màu đầu khung chat'});
  const chatEnd = el('input', {type:'color','aria-label':'Màu cuối khung chat'});
  const chatOpacity = el('input', {type:'range',min:'0',max:'100','aria-label':'Độ phủ khung chat'});
  const petSkinSelect=el('select',{'aria-label':'Trang phục mèo'});for(const [v,n] of [['natural','Xám–trắng · vệt trắng dạng line'],['jersey','Áo xanh–trắng'],['natural-v1','Xám–trắng · bản cũ']])petSkinSelect.append(el('option',{value:v},n));
  const pixelPets = el('input',{type:'checkbox','aria-label':'Thú pixel'});
  const sidebarBlur = el('input', {type:'range',min:'0',max:'40','aria-label':'Độ mờ thanh bên'});
  const chatBlur = el('input', {type:'range',min:'0',max:'40','aria-label':'Độ mờ kính khung chat'});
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
  const label = (text, child, check = false) => {
    const node = el('label',{class:check?'hw-check hw-field':'hw-field'});
    node.append(el('span',{},text));
    if(check)child.setAttribute('role','switch');
    if(child.type==='range'||child.type==='color'){
      const output=el('output');output.setAttribute('aria-live','off');node.append(output);
      child.addEventListener('input',()=>updateValues(),events);
    }
    node.append(child);return node;
  };
  const colors = el('div', { class: 'hw-colors' }); colors.append(label('Màu đầu', colorStart), label('Màu cuối', colorEnd));
  const chatColors = el('div',{class:'hw-colors'}); chatColors.append(label('Màu đầu khung chat',chatStart),label('Màu cuối khung chat',chatEnd));
  const language = el('select',{'aria-label':'Ngôn ngữ'});
  [['vi','Tiếng Việt'],['en','English'],['ja','日本語'],['ko','한국어'],['zh','中文']].forEach(([value,text])=>language.append(el('option',{value},text)));
  const preferences=el('div',{class:'hw-preferences'});preferences.append(label('Ngôn ngữ',language));
  const tabs=el('div',{class:'hw-tabs',role:'tablist','aria-label':'Settings'});
  const wallpaperPage=el('section',{class:'hw-page',id:'hw-page-wallpaper',role:'tabpanel'});
  const appearancePage=el('section',{class:'hw-page',id:'hw-page-appearance',role:'tabpanel',hidden:''});
  const performancePage=el('section',{class:'hw-page',id:'hw-page-performance',role:'tabpanel',hidden:''});
  const petPage=el('section',{class:'hw-page',id:'hw-page-pet',role:'tabpanel',hidden:''});
  const pages=[wallpaperPage,appearancePage,performancePage,petPage],tabButtons=[];
  function selectTab(index,focus=false){
    pages.forEach((page,i)=>{page.hidden=i!==index;tabButtons[i].setAttribute('aria-selected',String(i===index));tabButtons[i].tabIndex=i===index?0:-1});
    if(focus)tabButtons[index].focus();
  }
  ['Wallpaper','Appearance','Performance','Pet'].forEach((name,i)=>{
    const button=el('button',{type:'button',role:'tab',id:'hw-tab-'+i,'aria-controls':pages[i].id,'aria-selected':String(i===0),tabindex:i===0?'0':'-1'},name);
    pages[i].setAttribute('aria-labelledby',button.id);tabButtons.push(button);tabs.append(button);
    button.addEventListener('click',()=>selectTab(i),events);
    button.addEventListener('keydown',e=>{let index=i;if(e.key==='ArrowRight')index=(i+1)%pages.length;else if(e.key==='ArrowLeft')index=(i+pages.length-1)%pages.length;else if(e.key==='Home')index=0;else if(e.key==='End')index=pages.length-1;else return;e.preventDefault();selectTab(index,true)},events);
  });
  const mediaActions=el('div',{class:'hw-media-actions'});mediaActions.append(add,remove);
  add.className='hw-primary';remove.className='hw-danger';
  wallpaperPage.append(label('Bật hình nền',enabled,true),label('Chọn nền',select),mediaActions,deleteBox,upload,candidate,label('Cách hiển thị',fit),label('Độ tối',dim),label('Lớp phủ màu',gradient),colors,label('Độ phủ màu',tint));
  petPage.append(label('Thú pixel',pixelPets,true),label('Trang phục mèo',petSkinSelect),el('p',{class:'hw-hint'},'Pet hint'));
  appearancePage.append(label('Liquid glass',glass,true),label('Độ mờ thanh bên',sidebarBlur),el('p',{class:'hw-hint'},'Glass hint'),label('Ưu tiên chữ dễ đọc',readable,true),el('h3',{},'Bề mặt khung chat'),label('Kiểu nền khung chat',chatSurface),label('Dùng màu lớp phủ hình nền',chatFollow,true),el('p',{class:'hw-hint'},'Color hint'),chatColors,label('Độ phủ khung chat',chatOpacity),label('Độ mờ kính khung chat',chatBlur));
  performancePage.append(label('FPS hình nền',fps),el('p',{class:'hw-hint'},'Performance hint'));
  const footer=el('p',{class:'hw-save-note'},'Auto save');
  panel.append(preferences,tabs,...pages,footer,message);
  const dialog = el('dialog', { id: 'agy-themes-settings', 'aria-label': 'Cấu hình AGY Custom Themes' });
  const dialogHeader = el('header', { class: 'hw-modal-header' });
  const close = el('button', { type: 'button', 'aria-label': 'Đóng cấu hình' }, '×');
  const heading=el('div',{class:'hw-heading'});heading.append(el('strong',{},'AGY Custom Themes'),el('span',{},'Settings'));dialogHeader.append(heading,close);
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
    const controls = document.querySelector('#agy-themes-controls') || document.body;
    controls.append(launch, panel);
  } else document.body.append(dialog);
  close.addEventListener('click', () => dialog.close(), events);
  dialog.addEventListener('close', () => { launch.setAttribute('aria-expanded', 'false'); releasePreview(); playback(); launch.focus({ preventScroll: true }); }, events);
  launch.addEventListener('click', () => {
    if (!standalone) { focused=document.hasFocus(); checkActivity(); if (!dialog.open) dialog.showModal(); launch.setAttribute('aria-expanded', 'true'); paint(); return; }
    panel.hidden = !panel.hidden; launch.setAttribute('aria-expanded', String(!panel.hidden));
  }, events);
  function restoreRoot() {
    surfaceNodes.forEach(node=>{for(const name of ['data-hw-pane-frame','data-hw-sidebar-surface','data-hw-titlebar'])node.removeAttribute(name)}); surfaceNodes.clear();
    surfaceStyle.textContent='';
    if (!root) return;
    root.removeAttribute('data-hw-chat-surface');root.removeAttribute('data-hw-window-controls');
    root.querySelectorAll('[data-hw-native-fade]').forEach(node => node.removeAttribute('data-hw-native-fade'));
    root.querySelectorAll('[data-hw-project-label]').forEach(node => node.removeAttribute('data-hw-project-label'));
    delete root.dataset.agyCustomThemesRoot; delete root.dataset.hwReadable; delete root.dataset.hwRelative; delete root.dataset.hwFull; delete root.dataset.hwGlass; delete root.dataset.hwTone; delete root.dataset.hwPreviewActive;
    document.documentElement.removeAttribute('data-agy-themes-glass-active'); document.documentElement.removeAttribute('data-agy-themes-glass-tone');document.documentElement.removeAttribute('data-agy-themes-wallpaper-active');document.documentElement.removeAttribute('data-agy-themes-wallpaper-tone');
  }
  function releaseMedia() {
    releaseVideoSurface(media); releaseImageSurface(media);
    if (media?.tagName === 'VIDEO') { media.pause(); media.removeAttribute('src'); media.load(); }
  }
  function toolbar() { return root?.querySelector('[data-testid="pane-titlebar-toolbar"]') || root?.parentElement?.querySelector('[data-testid="pane-titlebar-toolbar"]'); }
  function geometry() {
    raf = 0;geometryAt=performance.now();
    if (stopped || document.hidden || !root || !layer) return;
    syncAppearance();
    updateQuota();
    syncPets();
    if (!standalone) {
      const host = toolbar();
      if (host && launch.parentElement !== host) host.prepend(launch);
      else if (!host) launch.remove();
      root.querySelectorAll('[data-main-content-body] .pointer-events-none.bottom-0').forEach(node => {
        if (node.hasAttribute('data-hw-native-fade')) return;
        const r = node.getBoundingClientRect();
        if (r.height > 0 && r.height <= 96 && r.width > innerWidth * .35 && getComputedStyle(node).backgroundImage.startsWith('linear-gradient')) node.setAttribute('data-hw-native-fade', '');
      });
      setStyle(layer,'left','0px');setStyle(layer,'top','0px');setStyle(layer,'width',innerWidth+'px');setStyle(layer,'height',innerHeight+'px');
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
  function scheduleGeometry() { if (!raf && !document.hidden) raf=requestAnimationFrame(now=>{if(now-geometryAt<80){raf=0;scheduleGeometry()}else geometry()}); }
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
    root.dataset.agyCustomThemesRoot = '1';
    layer = el('div', { 'data-agy-custom-themes-layer': '', 'aria-hidden': 'true' });
    shade = el('div', { 'data-hw-shade': '' }); layer.append(shade); root.prepend(layer);
    resizeObserver = new ResizeObserver(scheduleGeometry); resizeObserver.observe(root);
    geometry(); paint();
  }
  function foreground() { return !stopped && (nativeActive===null ? focused&&!document.hidden : nativeActive); }
  function recoverVideoProgress(video){
    if(video?.tagName!=='VIDEO')return;
    if(!videoAllowed(video)){videoHealth.delete(video);return;}
    const now=performance.now(),time=video.currentTime,frames=video.getVideoPlaybackQuality?.().totalVideoFrames||0;
    let health=videoHealth.get(video);
    if(!health){videoHealth.set(video,{time,frames,at:now,attempts:0});return;}
    if(Math.abs(time-health.time)>.01||frames!==health.frames){health.time=time;health.frames=frames;health.at=now;health.attempts=0;return;}
    const duration=video.duration,nearEnd=Number.isFinite(duration)&&duration-time<.5;
    if(video.seeking||now-health.at<(nearEnd?700:2500)||video.readyState<2)return;
    health.at=now;health.attempts++;
    // Chromium can remain "playing" at the loop boundary with no decoded frames.
    // A real seek restarts decoding; reload only if that fails to make progress.
    if(health.attempts<2){try{const target=nearEnd?0:Math.min(time+.04,Number.isFinite(duration)?Math.max(0,duration-.1):time+.04);health.time=target;video.currentTime=target}catch{}}
    else{
      const resume=nearEnd?0:time;health.attempts=0;
      video.addEventListener('loadedmetadata',()=>{if(stopped)return;try{video.currentTime=Math.min(resume,Math.max(0,video.duration-.1))}catch{}if(videoAllowed(video))video.play().catch(()=>{})},{...events,once:true});
      video.load();
    }
    const surface=videoSurfaces.get(video);if(surface)stopVideoFrames(surface);
    if(videoAllowed(video))video.play().catch(()=>{});
  }
  async function checkActivity(){
    if(standalone||stopped||activityBusy)return;activityBusy=true;
    try{const state=await api('activity');const next=typeof state.active==='boolean'?state.active:null;if(next!==nativeActive){nativeActive=next;for(const state of videoSurfaces.values())stopVideoFrames(state);if(foreground()){attach();scheduleGeometry()}}if(foreground()){for(const state of videoSurfaces.values())if(state.handle!==null&&performance.now()-state.last>1500)stopVideoFrames(state)}playback();recoverVideoProgress(media);recoverVideoProgress(previewMedia);}
    catch{if(!stopped){nativeActive=null;playback()}}finally{activityBusy=false}
  }
  function videoAllowed(video) { return foreground() && settings?.enabled && (video === media || dialog.open && video === previewMedia); }
  function stopVideoFrames(state) {
    if(state.handle!==null) {
      if(state.native)state.video.cancelVideoFrameCallback(state.handle);
      else cancelAnimationFrame(state.handle);
    }
    state.handle=null;
  }
  function releaseVideoSurface(video) {
    videoHealth.delete(video);
    const state=videoSurfaces.get(video); if(!state)return;
    stopVideoFrames(state); state.canvas?.remove(); videoSurfaces.delete(video);
  }
  function syncVideoSurface(video, stage) {
    if(video?.tagName!=='VIDEO')return;
    let state=videoSurfaces.get(video);
    if(!state){
      state={video,canvas:null,handle:null,last:-Infinity,fps:null,native:typeof video.requestVideoFrameCallback==='function'};
      videoSurfaces.set(video,state);
      video.addEventListener('play',()=>{if(!videoAllowed(video))video.pause()},events);
      video.addEventListener('waiting',()=>{
        const duration=video.duration;
        if(videoAllowed(video)&&video.loop&&Number.isFinite(duration)&&duration-video.currentTime<.5&&video.buffered.length&&video.buffered.end(video.buffered.length-1)>=duration-.02){
          video.currentTime=0;video.play().catch(()=>{});
        }
      },events);
    }
    const limit=settings.wallpaper_fps;
    if(state.fps!==limit){stopVideoFrames(state);state.last=-Infinity;state.fps=limit;}
    if(!limit){state.canvas?.remove();state.canvas=null;video.style.opacity='';return;}
    if(!state.canvas){state.canvas=el('canvas',{'aria-hidden':'true','data-hw-video-frame':''});video.after(state.canvas);}
    const canvas=state.canvas;
    canvas.style.objectFit=settings.fit;canvas.style.filter=video.style.filter;
    video.style.opacity='0';
    if(!videoAllowed(video)){stopVideoFrames(state);return;}
    if(state.handle!==null)return;
    const frame=now=>{
      state.handle=null;
      if(!videoAllowed(video)||state.fps!==limit)return;
      const interval=1000/limit;
      if(video.readyState>=2 && now-state.last>=interval-.5){
        const ratio=Math.min(1,(stage===previewStage?560:Math.min(1920,innerWidth*(devicePixelRatio||1)))/Math.max(1,video.videoWidth));
        const width=Math.max(1,Math.round(video.videoWidth*ratio)),height=Math.max(1,Math.round(video.videoHeight*ratio));
        if(width&&height){
          if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
          canvas.getContext('2d',{alpha:false}).drawImage(video,0,0,width,height);
          state.last=now;
        }
      }
      state.handle=state.native?video.requestVideoFrameCallback(frame):requestAnimationFrame(frame);
    };
    state.handle=state.native?video.requestVideoFrameCallback(frame):requestAnimationFrame(frame);
  }
  function releaseImageSurface(image) {
    const state=imageSurfaces.get(image);if(!state)return;
    if(state.handle!==null)cancelAnimationFrame(state.handle);
    state.canvas?.remove();imageSurfaces.delete(image);
  }
  function syncAnimatedImage(image) {
    if(image?.tagName!=='IMG'||! /\.(gif|webp)$/i.test(image.getAttribute('data-source')||''))return;
    let state=imageSurfaces.get(image);
    if(!state){state={canvas:null,handle:null,last:-Infinity,suspended:false};imageSurfaces.set(image,state)}
    const allowed=foreground()&&settings.enabled&&(image===media||dialog.open);
    if(state.handle!==null){cancelAnimationFrame(state.handle);state.handle=null;}
    if(allowed&&state.suspended){image.src=image.getAttribute('data-source');state.suspended=false;state.last=-Infinity;}
    const limit=settings.wallpaper_fps;
    if(allowed&&!limit){state.canvas?.remove();state.canvas=null;image.style.opacity='';return;}
    if(!state.canvas){state.canvas=el('canvas',{'aria-hidden':'true','data-hw-image-frame':''});image.after(state.canvas);}
    const canvas=state.canvas;
    canvas.style.objectFit=settings.fit;canvas.style.filter=image.style.filter;
    const draw=()=>{if(image.complete&&image.naturalWidth){if(canvas.width!==image.naturalWidth||canvas.height!==image.naturalHeight){canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;}canvas.getContext('2d',{alpha:false}).drawImage(image,0,0)}};
    if(!allowed){
      if(!state.suspended){draw();image.removeAttribute('src');state.suspended=true;}
      image.style.opacity='0';return;
    }
    image.style.opacity='0';
    const frame=now=>{state.handle=null;if(!foreground()||stopped)return;if(now-state.last>=1000/limit-.5){draw();state.last=now;}state.handle=requestAnimationFrame(frame)};
    state.handle=requestAnimationFrame(frame);
  }
  function playback() {
    syncPets();
    for(const [video,stage] of [[media,layer],[previewMedia,previewStage]]) {
      if(video?.tagName==='IMG'){syncAnimatedImage(video);continue;}
      if(video?.tagName!=='VIDEO')continue;
      syncVideoSurface(video,stage);
      if(!videoAllowed(video))video.pause();
      else video.play().catch(()=>{});
    }
  }
  function rgba(color, opacity) {
    const hex = /^#[a-f0-9]{6}$/i.test(color || '') ? color.slice(1) : '111827';
    return 'rgba(' + [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',') + ',' + opacity + ')';
  }
  function syncAppearance() {
    if (!root || !settings) return;
    const active = settings.enabled && Boolean(stagedPreview && previewUrl || settings.selected);
    const hostClasses=document.body.className+' '+document.documentElement.className;
    const rgb=/(?:light|dark)/.test(hostClasses)?[240,240,240]:getComputedStyle(root).color.match(/[\d.]+/g)?.slice(0,3).map(Number)||[240,240,240];
    const tone = /(?:^|\s)(?:light|light-theme|theme-light)(?:\s|$)/.test(hostClasses) ? 'light' : /(?:^|\s)(?:dark|dark-theme|theme-dark)(?:\s|$)/.test(hostClasses) ? 'dark' : .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2] < 140 ? 'light' : 'dark';
    setAttr(dialog,'data-hw-tone',tone);setAttr(panel,'data-hw-tone',tone);
    setAttr(root,'data-hw-tone',tone);
    document.documentElement.toggleAttribute('data-agy-themes-wallpaper-active',active);setAttr(document.documentElement,'data-agy-themes-wallpaper-tone',tone);
    root.toggleAttribute('data-hw-glass', active && settings.glass);
    dialog.toggleAttribute('data-hw-glass', active && settings.glass);
    document.documentElement.toggleAttribute('data-agy-themes-glass-active', active && settings.glass);
    if (active && settings.glass) setAttr(document.documentElement,'data-agy-themes-glass-tone',tone);
    else document.documentElement.removeAttribute('data-agy-themes-glass-tone');
    root.toggleAttribute('data-hw-chat-surface', active);
    root.toggleAttribute('data-hw-window-controls',!!root.querySelector('[data-testid="window-controls-reserve"]'));
    const start = settings.chat_follow_wallpaper ? settings.tint_start : settings.chat_tint_start;
    const end = settings.chat_follow_wallpaper ? settings.tint_end : settings.chat_tint_end;
    const alpha = settings.chat_opacity / 100;
    const paint = settings.chat_surface === 'gradient' ? 'linear-gradient(145deg,'+rgba(start,alpha)+','+rgba(end,alpha)+')' : rgba(start,alpha);
    const lightPrompt=tone==='light'&&settings.chat_follow_wallpaper;
    const promptPaint=lightPrompt ? (settings.chat_surface==='gradient' ? 'linear-gradient(145deg,'+rgba('#ffffff',Math.max(.62,alpha))+','+rgba('#e5edf8',Math.max(.62,alpha))+')' : rgba('#f7faff',Math.max(.62,alpha))) : paint;
    const fgHex=lightPrompt?'#f7faff':start;
    const components=[1,3,5].map(i=>parseInt(fgHex.slice(i,i+2),16));
    const baseLight=tone==='light'?248:18,opacity=lightPrompt?Math.max(.62,alpha):alpha;
    const luminance=components.reduce((v,c,i)=>v+[.2126,.7152,.0722][i]*(c*opacity+baseLight*(1-opacity)),0);
    const promptFg=luminance<140?'#f4f7fd':'#17233b';
    const backdrop = settings.chat_surface === 'glass' ? 'blur('+settings.chat_blur+'px) saturate(145%)' : 'none';
    const sidebarRect=root.querySelector('.bg-sidebar')?.getBoundingClientRect();
    const insetRect=root.querySelector('.agy-inset-shell')?.getBoundingClientRect();
    const sidebarVars=sidebarRect&&insetRect?'--agt-sidebar-left:'+(sidebarRect.left-insetRect.left)+'px;--agt-sidebar-top:'+(sidebarRect.top-insetRect.top)+'px;--agt-sidebar-width:'+sidebarRect.width+'px;':'';
    const surfaceCSS = '[data-hw-chat-surface]{--hw-chat-paint:'+promptPaint+';--hw-chat-backdrop:'+backdrop+';--hw-prompt-fg:'+promptFg+';--hw-sidebar-blur:'+settings.sidebar_blur+'px;'+sidebarVars+'}';
    if(surfaceStyle.textContent!==surfaceCSS)surfaceStyle.textContent=surfaceCSS;
    const mark = (node,name) => {if(node){if(!node.hasAttribute(name))node.setAttribute(name,'');surfaceNodes.add(node)}};
    root.querySelectorAll('[data-main-content-header]').forEach(header=>{
      if([...header.parentElement.children].some(node=>node.hasAttribute('data-main-content-body')))mark(header.parentElement,'data-hw-pane-frame');
    });
    const inset = root.querySelector('.agy-inset-shell');
    if(inset?.previousElementSibling && getComputedStyle(inset.previousElementSibling).display!=='none')mark(inset.previousElementSibling,'data-hw-titlebar');
    const side = root.querySelector('.bg-sidebar');
    mark(side,'data-hw-sidebar-surface');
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
        current.addEventListener('error', () => { if (current === media && current.getAttribute('src') && !stopped) status('Không đọc được tệp nền này.'); }, events);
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
    previewName.textContent = pendingFile?.name || (settings.selected ? settings.selected.replace(/^[a-f0-9]+_/, '') : t('Chưa chọn nền'));
    paintPreview(url, video);
    playback();
  }
  function releasePreview() {
    releaseVideoSurface(previewMedia); releaseImageSurface(previewMedia);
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
    if (previewMedia?.tagName === 'VIDEO') syncVideoSurface(previewMedia,previewStage);
    previewShade.style.backgroundImage = shade.style.backgroundImage;
  }
  function updateValues(){
    panel.querySelectorAll('.hw-field').forEach(field=>{const input=field.querySelector('input'),output=field.querySelector('output');if(!input||!output)return;output.textContent=input.value+((input===chatBlur||input===sidebarBlur)?' px':input.type==='range'?'%':'')});
  }
  function updateLanguage(){
    uiLanguage=languages.includes(settings.ui_language)?settings.ui_language:'vi';
    for(const container of [panel,dialog]){
      container.lang=uiLanguage;
      container.querySelectorAll('[data-i18n]').forEach(n=>n.textContent=t(n.getAttribute('data-i18n')));
      container.querySelectorAll('[data-i18n-aria]').forEach(n=>n.setAttribute('aria-label',t(n.getAttribute('data-i18n-aria'))));
    }
    language.value=uiLanguage;
    if(!standalone){launch.title=t('Settings');launch.setAttribute('aria-label',t('Settings'));}
  }
  function applyControls() {
    if (!settings) return;
    select.value = settings.selected || ''; dim.value = settings.dim; fit.value = settings.fit; enabled.checked = settings.enabled;
    gradient.value = settings.gradient; colorStart.value = settings.tint_start; colorEnd.value = settings.tint_end;
    tint.value = settings.tint_opacity; readable.checked = settings.readability;
    glass.checked = settings.glass; fps.value=String(settings.wallpaper_fps);
    chatSurface.value=settings.chat_surface; chatFollow.checked=settings.chat_follow_wallpaper;
    chatStart.value=settings.chat_tint_start; chatEnd.value=settings.chat_tint_end;
    petSkinSelect.value=settings.pet_skin||'natural'; pixelPets.checked=settings.pixel_pets ?? true; sidebarBlur.value=settings.sidebar_blur ?? 9; sidebarBlur.disabled=!glass.checked; chatOpacity.value=settings.chat_opacity; chatBlur.value=settings.chat_blur;
    chatStart.disabled=chatEnd.disabled=chatFollow.checked;
    chatColors.hidden=chatFollow.checked;
    sidebarBlur.disabled=!glass.checked;
    chatBlur.disabled=chatSurface.value!=='glass';
    colors.hidden=gradient.value==='none';
    tint.closest('label').hidden=gradient.value==='none';
    remove.disabled = !settings.selected;updateLanguage();updateValues();
  }
  async function refresh() {
    if (saveTimer || saving || pendingFile) return;
    const atRevision = revision;
    try {
      const state = await api('state'); if (stopped || atRevision !== revision) return;
      const signature=JSON.stringify(state);if(signature===lastStateSignature&&root?.isConnected&&layer?.isConnected)return;lastStateSignature=signature;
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
    settings = { enabled: enabled.checked, selected: select.value || null, dim: Number(dim.value), fit: fit.value, gradient: gradient.value, tint_start: colorStart.value, tint_end: colorEnd.value, tint_opacity: Number(tint.value), readability: readable.checked, glass: glass.checked, chat_surface:chatSurface.value, chat_follow_wallpaper:chatFollow.checked, chat_tint_start:chatStart.value, chat_tint_end:chatEnd.value, chat_opacity:Number(chatOpacity.value), chat_blur:Number(chatBlur.value), sidebar_blur:Number(sidebarBlur.value), pixel_pets:pixelPets.checked, pet_skin:petSkinSelect.value, wallpaper_fps:Number(fps.value), ui_language:language.value };
    updateLanguage();updateValues();
    chatStart.disabled=chatEnd.disabled=chatFollow.checked;
    chatColors.hidden=chatFollow.checked;
    sidebarBlur.disabled=!glass.checked;
    chatBlur.disabled=chatSurface.value!=='glass';
    colors.hidden=gradient.value==='none';
    tint.closest('label').hidden=gradient.value==='none';
    paint(); clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      saveTimer = null; saving = true;
      try { await api('settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings) }); status(); }
      catch (error) { status(error.message); }
      finally { saving = false; }
    }, 180);
  }
  [select, fit, enabled, gradient, readable, glass, pixelPets, petSkinSelect, chatSurface, chatFollow, fps, language].forEach(node => node.addEventListener('change', changed, events));
  [dim, tint, colorStart, colorEnd, chatStart, chatEnd, chatOpacity, chatBlur, sidebarBlur].forEach(node => node.addEventListener('input', changed, events));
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
    deleteName.textContent = t('Xóa khỏi thư viện')+': ' + deletingName.replace(/^[a-f0-9]+_/, '') + '?';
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
    candidateTitle.textContent = t('Xem trước')+': ' + file.name;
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
        return target && !target.closest('#agy-custom-themes-panel,#agy-custom-themes-launch,#agy-themes-pets,#agy-themes-quota,#agy-themes-quota-details,[data-agy-custom-themes-layer]');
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
  window.addEventListener('blur',()=>{focused=false;playback()},events);
  window.addEventListener('focus',()=>{focused=true;visibility()},events);
  window.addEventListener('resize', scheduleGeometry, events);
  window.__agyCustomThemes = { destroy() {
    stopped = true; session.abort(); clearTimeout(saveTimer); clearTimeout(refreshTimer); clearInterval(activityTimer); if (raf) cancelAnimationFrame(raf);
    observer?.disconnect(); themeObserver?.disconnect(); if(themeFrame)cancelAnimationFrame(themeFrame); resizeObserver?.disconnect(); if(petFrameHandle)cancelAnimationFrame(petFrameHandle);petTrack.remove(); clearCandidate(); releaseMedia(); releasePreview(); if (dialog.open) dialog.close(); layer?.remove(); restoreRoot(); own.forEach(node => node.remove());
  } };
  themeObserver=new MutationObserver(()=>{if(!themeFrame)themeFrame=requestAnimationFrame(()=>{themeFrame=0;if(!stopped){paint();scheduleGeometry()}})});
  for(const host of [document.documentElement,document.body])themeObserver.observe(host,{attributes:true,attributeFilter:['class','style']});
  document.addEventListener('scroll',scheduleGeometry,{...events,capture:true,passive:true});
  checkActivity();if(!standalone)activityTimer=setInterval(checkActivity,500);
  refresh(); observe(); scheduleRefresh();
}
