# Kết quả kiểm chứng

Bản chức năng trong commit `8155ef1` đã qua 6 test Rust, 6 test API/browser, build release, Clippy, kiểm tra cú pháp JavaScript và whitespace. Các commit tài liệu sau đó bổ sung README và GIF; chúng không chạy lại bộ test ứng dụng khi không sửa code sản phẩm.

Trong AGY thật đã kiểm tra quota cùng hàng composer, màu/gradient, bật/tắt LG, độ trong của các lớp nền, vị trí nút Side Panel, ô nhập bo góc 24 px và Settings đa ngôn ngữ. Các đường lifecycle blur/hidden đã được kiểm tra; thao tác thu nhỏ cửa sổ bằng nút Windows chưa được xác nhận. Chưa đo GPU dài hạn hoặc nhịp hiển thị 120 Hz, và chưa kiểm tra mọi phiên bản AGY, popup hay bố cục split.

## Cách đọc lịch sử

Các mục bên dưới giữ kết quả theo từng lần thay đổi ngày 2026-12-07. Một số hành vi đã được thay thế: autosave/dedup đã rollback; quota chuyển từ dưới composer vào hàng chọn model; Settings chuyển sang ba tab; tắt LG khôi phục bố cục lớn, còn ô nhập vẫn bo góc. Số đo và trạng thái commit ở mỗi mục chỉ áp dụng tại lúc kiểm tra đó.

Lượt biên tập Humanizer sửa câu chữ tài liệu, không thay code ứng dụng hay GIF. Lịch sử kiểm chứng được giữ nguyên để tra cứu.

# Verification — 2026-12-07

## Passed

- `cargo fmt --check`.
- `cargo clippy --locked --all-targets -- -D warnings`.
- `cargo test --locked`: 6 Rust tests covering byte-range boundaries, malformed ranges, traversal/extension rejection, loopback origins, setting limits, session entropy, legacy gradient defaults, color validation, Content-Length discovery without waiting for keepalive EOF, and bounded/truncated discovery rejection.
- `cargo build --locked --release`.
- `node --test tests/api.test.mjs tests/client.test.mjs`: 5 tests including a real isolated Edge headless session. The client test used a newly generated 320×180 video, not media from the older wallpaper repository.
- API checks: capability URL, blocked remote Origin, streamed upload, exact partial/suffix reads, 416 response, persistent settings, oversized/invalid JSON, traversal and unsupported format rejection.
- Browser preview: settings panel, imported media selection, decoded video, synthetic visibility-change pause/resume, dim persistence, layer recovery after removal, single-instance reload and teardown.
- JavaScript syntax and PowerShell AST parsing for both launch scripts.

## Independence

New folder, new Git repository, and new initial commit. No copied `.git`, source, media, generated payload, RPC adapter, or build/runtime dependency on Prism/agy-wallpaper. Third-party Rust dependencies are declared in Cargo manifests and THIRD_PARTY.md. See PROVENANCE.md for the precise claim and the fact that the assistant had previously seen the other project.

## Not yet verified

- Other Antigravity versions, non-default layouts, and additional host content-security configurations.
- Native OS minimize/restore behavior: the browser test drives visibility events on a real DOM, not an actual minimized Antigravity window.
- Sustained renderer/GPU resource consumption or long-running CDP reconnect behavior.

The previous wallpaper process and its startup task remain unchanged. Preview mode runs independently and does not inject into the old host. Enable the new host connector only when checking it in a live Antigravity session; do not run two injectors on the same page.

## Live Antigravity acceptance — 2026-12-07

Verified in the installed Antigravity Desktop, connected through its loopback CDP endpoint. The previous wallpaper daemon was paused before testing; no previous wallpaper layer was present.

- Original settings button, panel, and one background layer mounted inside the real application.
- Local API connection succeeded under the existing host policy, without disabling content-security protections.
- A newly generated 320×180/15 fps test video decoded at readyState 4 and played visibly; 44 additional frames were observed over a 3-second interval. This checks basic playback, not production-resolution performance.
- Changing dim to 55 through the injected UI persisted to the local backend.
- Removing the background layer triggered recovery; one control and one layer remained, and playback recovered to readyState 4.
- Local screenshot inspected to confirm visible rendering and placement. It is not committed because it shows the user's host UI.
- Native minimize/restore was NOT VERIFIED: Browser.getWindowForTarget is not implemented by this host. Synthetic visibility pause/resume remains covered by the browser suite.

The live test exposed a discovery bug: waiting for TCP EOF failed on the host's keepalive response. Discovery now reads the bounded Content-Length body exactly. Two Rust regression tests cover this condition and invalid/truncated bodies.

The new controller remains running for this test session, with the generated test clip selected. No Windows startup task was changed; the older wallpaper daemon remains temporarily stopped.

## Full-canvas, readability and in-app configuration revision — 2026-12-07

The final requested behavior supersedes the earlier viewport-only/external-settings design. A single fixed media layer covers the entire Antigravity client window. The toolbar control opens a native HTML modal in the same host page, with preview on the left and the full settings panel on the right. It does not call window.open or launch a localhost tab.

The real host exposed opaque shell/inset surfaces and a 48 px pointer-inert bottom fade that made the picture appear split into frames. Only those canvas decorations become transparent while wallpaper is active. Native composer/menu surfaces remain intact; no font size or pane coordinates are rewritten. The fixed layer does not receive pointer events. The native fade is narrowly identified by its bottom-positioned pointer-inert gradient and size, and all markers/styles are removed on teardown. Disabling wallpaper restores the stock surfaces.

The expanded browser regression test checks full-window dimensions at normal, 760 and 1100 px viewports, unchanged pane/composer coordinates, stable background during scroll, non-overlapping toolbar controls, modal bounds, no external-window call, video preview, pause/resume around the modal, pending-file preview without upload, cancellation, confirmation, gradient/color persistence and restoration of the native fade when disabled/destroyed.

The settings include cover/contain, enable/disable, dim, readability, two color pickers, overlay opacity and solid/vertical/radial/none modes. Candidate files are previewed with revocable object URLs before import. Rust validates color/gradient values and loads older settings with safe defaults. The user's selected file is retained. The removed status sentence is not rendered.

Local screenshots are inspected but not committed because the native host view contains personal conversation content. Native OS minimize/restore and long-duration GPU measurements remain outside this verification.

The stop script waits for the verified process to exit before replacing its executable, fixing the observed stop/copy race.

Final live check on the installed binary, with temporary diagnostic styles removed: one layer covered exactly 1536x816 CSS pixels from (0,0); the opaque inset shell and narrow native bottom fade no longer split the picture. Composer coordinates stayed x=508.5, y=710, w=768, h=82. The layer had pointer-events:none and the selected video decoded at readyState 4. Configuration was a native modal within the same page, entirely inside the viewport, with two color pickers, gradient/readability settings and a working video preview. Opening paused the main video; closing resumed it. No Page.windowOpen event occurred. The user's selected media and current setting values were preserved.

## Automatic import, stacked preview, chat backing and exact disable restoration

This section supersedes the earlier confirmation-upload and side-by-side preview flows. Choosing a file now uploads automatically and applies the returned library entry. The backend compares file lengths and streams exact bytes in 64 KiB blocks; there is no filename-only or probabilistic hash match. The compare/commit portion is serialized so concurrent identical uploads share one entry. Duplicate content preserves the existing name even after a rename or extension change. Re-selecting the current content does not rewrite settings; identical settings POSTs are also idempotent. No pre-existing library assets are deleted.

Preview is stacked: the actual selected filename above the wallpaper, controls underneath. A new chat_backdrop setting applies a high-opacity surface to each actual assistant/user message block, selected from the native computed text color. It does not add padding, margins, change text color or resize the message. Disabling wallpaper removes all active backdrop/transparency/contrast/isolation/position effects while retaining the controller, media selection and settings. Existing configuration files gain the setting by serde defaults.

New API cases cover renamed duplicates, different bytes under the same filename, a change beyond the second 64 KiB block, three simultaneous uploads, and settings mtime stability. Expanded browser tests cover automatic file selection without a second action, exact library cardinality, repeated selection without settings rewrite, stacked preview bounds, matched message geometry, and exact light/dark host style/geometry snapshots when wallpaper is disabled. The dialog remains open when toggled off, reopens while off, and preserves selected media and gradient on re-enable.

Live target acceptance: Antigravity was running theme-standalone theme-light. A stock style/geometry snapshot was captured after tearing down the injector, then compared after re-injection and disabling: exact match. The settings dialog remained usable and reopened, the media and gradient were retained, and the filename and preview had the same width with the name directly above. In a real conversation, two light chat surfaces matched existing message widths (768 px) and native black text, with no padding or geometry modification. Screenshots were inspected locally and not published.

Final installed-build automatic-import check used the bytes of an existing small local test video under a different name: selecting the file applied the existing entry, library count did not change, repeating the selection left settings.json mtime unchanged, and the modal stayed open without a Save-to-library control. The prior selected media/settings were restored afterward. Final verification: 6 Rust tests and 6 Node API/browser tests pass; release build, rustfmt, Clippy with warnings denied, and JavaScript syntax pass.

## Rollback requested by user and media deletion — 2026-12-07

The user requested restoring the earlier behavior after issues. Runtime UI, upload and settings behavior were restored from commit 3f26236, while retaining the current vertical modal shell (filename above wallpaper, controls below). Automatic imports, content deduplication and chat_backdrop were removed. Existing persisted chat_backdrop fields are explicitly discarded on load to permit migration without deleting user settings. This supersedes the preceding automatic-import section.

The only new behavior is a capability-protected POST delete endpoint and an in-modal confirmation flow. Filenames use the existing strict library validation; paths outside the library, symlinks, wrong methods and remote origins are rejected. A selected file is unselected without changing unrelated settings. The backend stages deletion under a private temporary filename and rolls back on setting-save/removal failure. No pre-existing user media was deleted during installation or validation.

Verification: 6 Rust tests and 6 Node API/browser tests passed, release build and Clippy with warnings denied passed. API tests cover selected/unselected removal, preserved other settings, forbidden origin, traversal, invalid method, missing files and persisted selected:null. Real-browser tests cover cancellation, confirmation, library cardinality and video playback after deletion. Native AGY check created one generated test clip, cancelled its removal once, then confirmed deletion. The test clip alone disappeared, original library cardinality returned, the configuration dialog remained usable, the old upload-confirm control was present, and the new chat-layer toggle was absent. The previous selected media/settings were restored afterward.

## Readability and liquid glass — 2026-12-07

Added persistent glass settings (default enabled), theme-aware glass surfaces, and stronger readability colors/shadows. Sidebar project labels now avoid inherited opacity-50 fading. Backdrop blur applies to control surfaces, not a text filter or the main scrolling chat pane. The in-app settings retain their vertical preview and existing upload/delete behavior.

Automated verification: 6 Rust tests and 6 Node API/browser tests pass; release build, rustfmt, Clippy with warnings denied, JavaScript syntax and diff whitespace checks pass. The browser fixture checks both light and dark themes, project ancestor opacity, no text filter, glass toggle, exact host style/geometry restoration on disable, unchanged composer geometry, and configuration accessibility while wallpaper is off.

Live Antigravity acceptance: installed the release binary and inspected the welcome screen and configuration screenshots locally. Projects text computed to rgb(248,250,255) with total ancestor opacity 1; sidebar backdrop blur was 12 px. The settings opened in the same AGY window with 16 px backdrop blur; its 1000 x 750 bounds fit the 1536 x 816 viewport and lower controls remained scrollable. Composer filter was none. The modal was closed after checking. No user media was deleted or replaced. Live checks used the current dark theme; light-theme restoration was verified in the browser fixture. GPU cost and every third-party/native popup were not benchmarked or exhaustively checked.

## Rounded liquidGL-inspired surfaces — 2026-12-07

Reference reviewed: https://liquidgl.naughtyduk.com/. Implemented an independent CSS surface treatment: translucent lens tint, layered inset bevel highlights, softer shadows, 24 px pane corners, 30 px configuration corners, 14 px controls and 20 px previews. Continuous squircle corners are progressive enhancement; reduced-motion disables hover transitions. No transforms or layout padding changes are applied to host panes. This is not the reference's WebGPU/WebGL refraction engine and does not implement true optical distortion.

Release build and all 6 API/browser tests passed. Expanded light/dark acceptance checks verify pane/dialog/control/preview corner radii, and exact host restoration includes border radius. Live AGY acceptance: enabled Liquid glass, confirmed sidebar radius 24 px, dialog radius 30 px and blur 24 px; inspected the configuration screenshot and closed the dialog afterward. User media and other settings remain unchanged. GPU performance and every host popup were not exhaustively tested.

## Toolbar black patch and matched corners — 2026-12-07

Live inspection identified an opaque shell-canvas trailing-button surface. AGY mounts this overlay directly under agy-inset-shell, outside the header/toolbar DOM subtree. Scoped glass-only rules clear its background and fade token without clipping menus. Header and its inner container share a 20 px corner, header shadows are inset only, and the layout shell no longer draws a second rounded outline.

Verification: release build, 6 Rust tests, Clippy with warnings denied, JavaScript syntax and 6 API/browser tests passed. The fixture includes an opaque toolbar surface, transparent-background checks, header radius and light/dark restoration snapshots. Two timing-dependent browser assertions now wait for persistence/playback within a bounded deadline rather than fixed short sleeps. Final installed-build AGY screenshot was inspected after removing the temporary diagnostic stylesheet: the black patch was absent, trailing surface computed transparent with 14 px corners. No geometry, personal media or user configuration was changed. All native popup variants were not exhaustively exercised.

## Native quota below composer — 2026-12-07

Independent read-only implementation reads native AGY React account context model quotaInfo, retaining only label, remaining fraction and reset timestamp. No Prism implementation/adapter is copied, no provider request is added, and no credentials or identity are stored. Equivalent reasoning variants are grouped; valid zero is displayed, invalid fractions are rejected. Reset time is available on hover. The row uses the existing space below the composer without changing its geometry, scrolls horizontally when needed, and hides if the viewport has insufficient room. Native context is sampled at most once per two seconds while visible; freshness depends on AGY refreshing its account state. DOM/context changes can make the adapter unavailable, in which case it reports missing data rather than fabricated percentages.

Release build, 6 Rust tests, Clippy, JS syntax and 6 API/browser tests passed. Fixture checks cover 12.5%, zero, invalid fraction, grouping, reset tooltip, unchanged composer bounds and teardown removal. Installed-build live AGY check showed native percentages for five model families, visible at y794, height20, below the composer and inside the 816 px viewport. The local cropped screenshot was inspected; no overlap with the chat input. Other AGY versions and long-term quota refresh were not verified.

## Compact glass quota controls — 2026-12-07

Replaced the long text strip with rounded glass pills, shortened family names, percentage rings and an on-click detail panel listing full model names and reset times. This is a separate AGY Custom Themes design below the composer; native model/mic/send controls are untouched. No throughput/cache/context numbers are fabricated. Detail panel closes on outside pointer or Escape, uses bounded viewport positioning, and is removed on teardown. Narrow strips safely scroll horizontally. Glass styles follow active theme tokens.

Verification: release build, 6 Rust tests, Clippy, JS syntax and 6 API/browser tests passed. Browser checks include percentage/grouping, reset tooltip, opening details, Escape dismissal and existing light/dark restoration/geometry checks. Installed AGY live inspection confirmed five compact pills, real quota values, and a fully contained detail panel; screenshots inspected locally. AGY was backgrounded, so CDP focus emulation was temporarily used for the visible-state check and disabled afterward. No provider requests or messages were sent. Cross-version AGY behavior and all viewport extremes remain unverified.


## Inline selected-model quota — 2026-12-07

Supersedes the below-composer quota layout. The indicator is mounted immediately after the model selector inside the native composer footer flex row, vertically centered with the native 28 px controls. It shows the selected model quota only; the detail panel retains all valid model families and reset times. Full normalized model labels select the native quota variant before display, so reasoning variants with different quotas are not guessed from a family prefix. Missing selected-model data displays an unavailable marker. Extremely narrow footers hide the indicator; no fixed page coordinates remain.

Local verification: 6 Rust tests, Clippy with warnings denied, rustfmt, release build, JavaScript syntax and 6 API/browser tests passed. After tightening full-label matching, the final browser suite passed again, including switching to a valid zero quota, panel dismissal, unchanged composer geometry, teardown and inline alignment/no overlap at 760 and 1100 px viewport widths. A fixed 2200 ms wait for the background refresh proved flaky; the selection assertion now polls for its expected state with a bounded deadline.

Installed target acceptance: replaced dist binary and restarted the managed daemon. Live AGY indicator displayed the actual selected Hydrogen quota inside the composer, y757–785, matching the model trigger y757–785. Indicator began 8 px after the model selector and ended before the actions group. The cropped composer screenshot was inspected locally. Temporary focus emulation was removed in finally. No messages/provider requests were sent; no user media or settings were changed. All native popup combinations, AGY versions and long-running quota freshness remain unverified. Changes are local and not committed/pushed in this task.


## Chat surface controls, readable menus and balanced frames — 2026-12-07

Adds validated, backward-compatible chat_surface (glass/gradient/solid), chat_follow_wallpaper, two chat tint colors, opacity 0–100 and blur 0–40. Defaults preserve existing selected media and wallpaper settings. Colors may follow the existing wallpaper overlay colors or use independent colors. Main-pane blur is on a behind-content pseudo-element; text itself has no filter. Composer uses the same surface. Discovered pane frames have an 8 px header/body gap and scoped inset spacing. Sidebar surface is inset once; nested bg-sidebar surfaces are cleared rather than adding glass borders repeatedly. The application titlebar's shell-canvas fills are transparent over a glass surface, preserving drag/menu/window controls. Main and nested native menus use 96% opaque dark / 97% light glass and matching item text colors.

Automated verification: all 6 Rust tests and 6 Node API/browser tests pass; rustfmt, release build, Clippy warnings denied, JavaScript syntax and diff whitespace pass. API cases reject invalid surface modes, colors, opacity, blur and FPS. Browser fixture verifies light/dark restoration, full disable teardown, color/gradient/glass selection and persistence, nonfiltered scrolling text, opaque menus, transparent titlebar fills, balanced pane bottoms and header separation, plus existing quota, wallpaper and media behavior.

Installed AGY acceptance: sidebar x8/y38/w275/h770, header x292/y38/w1236/h40, chat body x292/y86/w1236/h722. Both sidebar/body end at y808; header/body gap is 8 px. Native top titlebar children compute transparent. Cropped top/menu screenshots inspected locally. Opened the actual More actions menu and hovered Split: both menus computed rgba(26,34,51,.96); the main-menu screenshot no longer showed text bleeding through. Opened/scrolled the settings and verified new controls fit and remain reachable, then closed. Personal media/settings retained; no conversation message sent. Long-term GPU cost and every split/viewport/native popup combination remain unverified.

## Wallpaper FPS and foreground-only animation — 2026-12-07

Adds wallpaper_fps: 30 / 60 / 120 / 0 (unlimited), default 60, validated and persisted. Limited video uses requestVideoFrameCallback and a timed canvas draw budget (requestAnimationFrame fallback); unlimited uses native direct playback. This caps displayed canvas draws, not source decoding or interpolation. Both wallpaper and modal preview pause video and cancel outstanding frame callbacks on window blur or document.hidden. Focus/visible return resumes the existing video timestamp. GIF/WebP use a capped canvas while active; on background, the last image is retained on canvas and the animated source is released; returning may restart the image animation.

Final browser run used the existing generated test MP4 and a synthetic two-frame GIF, never personal assets. All 6 Node tests passed. Deterministic 120 callback pulses produced exactly 30/60/120 canvas draws for the corresponding caps. Tests also cover all options/persistence, native unlimited rendering, unchanged video time after blur, hidden pause/resume, modal-preview pause, GIF source release/restoration and both capped/unlimited image teardown. The headless fixture explicitly enables focus emulation because the product now correctly pauses an unfocused headless page.

Installed AGY acceptance: FPS options are present with default 60 and the limited canvas is active. Dispatched blur/hidden lifecycle states in the real renderer: video paused and currentTime remained unchanged across 300 ms in each state; focus restored playback. Temporary hidden overrides were restored in finally, and the settings dialog was closed afterward. Physical OS minimize / Alt-Tab was not operated on the user's desktop; its visibility/focus lifecycle paths were exercised instead. Actual 120 Hz display cadence and long-running decoder/GPU measurements remain unverified. No commit/push performed.


## Native composer shell and glass-independent wallpaper integration — 2026-12-07

Live DOM inspection found the missing opaque paints: .surface-composer (rgb(13,13,17) plus a solid black outer ring) and .surface-composer-card (rgb(21,21,26) plus shadows) sit inside agent-input-box. Earlier fixtures lacked these nodes. While wallpaper is active, both native shell backgrounds/shadows become transparent and the configured surface is painted once on agent-input-box. Native paints restore on full wallpaper disable/teardown.

Wallpaper transparency, titlebar/toolbar black-fill removal, balanced frame spacing and corner geometry now depend on active wallpaper, rather than the optional glass toggle. Chat input, sidebar, pane header, side-panel body and application titlebar share the user's configured paint and backdrop variables. Glass bevels remain optional. A stronger surface selector prevents older fixed glass color declarations from overriding the selected tint/gradient. Turning off glass retains wallpaper and the custom color/gradient while removing blur; turning off wallpaper restores native UI.

Verification: 6 Rust tests and 6 API/browser tests passed; release build, rustfmt, Clippy warnings denied, JavaScript syntax and diff whitespace passed. Final browser rerun passed after the selector-priority fix. The fixture now includes both real black composer shells, asserts their transparency/no black shadow, matching surface paints/backdrops across all three modes, retained custom color and titlebar transparency with glass off, and restoration of both native shell colors when wallpaper is disabled. Existing FPS, animated GIF, focus/visibility, quota and media regressions remain covered.

Installed AGY acceptance: custom gradient with glass off displayed rgba(45,82,111,.6) to rgba(107,58,125,.6), with no blur, transparent native composer shells, matching titlebar gradient and visible wallpaper. Glass-on custom tint check produced rgba(40,94,118,.55) and blur(18px) saturate(1.45) identically across composer/titlebar/sidebar/header. Local composer crops were inspected; geometry stayed x526/y710/w768/h82. Temporary color/mode/glass changes and settings-dialog state were restored in finally; no media changes or messages. All host UI variants and GPU cost remain unverified. No commit/push performed.


## Native layout when glass is off; Side Panel portal alignment — 2026-12-07

Supersedes earlier statements that retained separated glass-frame spacing/corners with glass disabled. Frame padding/gaps, sidebar inset and enlarged pane/composer corners now apply only with glass enabled. With glass off, native geometry/corners return, with no added glass outline/shadow. Wallpaper, configured paints, transparent composer shells and transparent titlebar/toolbar black fills remain active independently. Native main-body 12 px corners are retained rather than forcing a new shape.

The pictured icon is toggle-aux-sidebar, not toggle-overview-panel. AGY mounts it in a separate absolute right-0 portal under agy-inset-shell. The portal previously remained at y30 while the glass header moved to y38. Glass-only 8 px top/right offsets now align the portal with the glass header; off restores native coordinates. Its shell-canvas wrapper remains transparent and unrounded in both modes. Native button, SVG and handlers are unchanged.

Verification: 6 Rust tests and 6 Node API/browser tests pass; release build, rustfmt, Clippy warnings denied, JS syntax and whitespace checks pass. Fixture includes the separate native portal and checks glass offsets plus exact native shape/geometry restoration with glass off, while black-fill transparency and custom paint remain. Installed AGY screenshots inspected in both modes: off header x288/y30/w1248/h40, radius0/shadow none; sidebar x0/y30/w287/h786, radius0. On header x292/y38/w1236/h40, portal x1492/y38/w36/h40, matching top/right bounds. The Side Panel button opened and closed successfully in both modes. Glass preference and initial panel state restored afterward. No messages/media changes; no commit/push. Other AGY versions and every split layout remain unverified.


## Compact multilingual settings workbench — 2026-12-07

Replaces the long stacked settings list with Wallpaper / Appearance / Performance tabs, a compact sticky preview column on desktop, and a stacked layout on narrower windows. Controls use a consistent 12 px type scale, restrained edges, rose switches/range accents and flat glass selects. Range controls show live percentages/pixels, colors show hex values, tabs implement roving focus with ArrowLeft/Right/Home/End, and switches retain native checkbox keyboard behavior. Conditional wallpaper tint controls and custom chat colors hide when unused; blur is disabled when the selected mode/global glass does not apply. Existing media add/cancel/delete confirmation flows remain.

Adds validated persisted ui_language with Vietnamese (default), English, Japanese, Korean and Simplified Chinese. Static settings labels/options/hints, preview copy, dialog/close/control accessible labels and media confirmation captions use local dictionaries. Host AGY language and filenames remain untouched. Stable data-setting-label hooks preserve legacy test identifiers independently of translated aria-label values.

Verification: 6 Rust tests and 6 Node API/browser tests passed; final browser rerun after finishing accent/accessibility changes also passed. Release build, rustfmt, Clippy warnings denied, JS syntax and diff whitespace passed. Tests cover all five language changes and persistence, invalid language rejection, tab visibility/selection, arrow-key focus, live values, modal/panel bounds at 520/760/1100 px, migration defaults, plus prior media/FPS/visibility/glass/quota regressions. Earlier preview-radius expectation was updated from the old 20 px design to the new 16 px preview.

Installed AGY acceptance: inspected full settings and English Appearance screenshots locally. English tabs/controls fit without horizontal overflow; live opacity and blur values were visible. Final release installed and opened in Vietnamese on Wallpaper tab; range accent computes rgb(200,117,140). The brief English inspection was restored to the original Vietnamese preference. Media and wallpaper settings retained; no messages sent. All language variants were automatically exercised; only Vietnamese/English were visually inspected in live AGY. Other system font/rendering combinations remain unverified. No commit/push performed.


## Rounded composer in both modes and shareable UI demos — 2026-12-07

Latest user clarification: agent-input-box has 24 px corners with wallpaper active, independently of LG. Larger pane/sidebar/header geometry still returns to the native layout with LG off. Automated assertions verify the composer radius with both glass states. All 6 Rust and 6 API/browser tests passed after this final product change; release build, Clippy warnings denied, JS syntax and diff whitespace passed. Installed AGY check confirmed radius24 on the 768 x 118 welcome-screen composer with LG off; local crop inspected.

Six GIF scenarios are recorded by scripts/Record-Settings-Demos.mjs from the actual client in an isolated synthetic workspace: tabs, five languages, chat colors/opacity/blur, glass on/off, FPS choices and quota details. Each workflow is rehearsed before recording. The background is an original generated abstract PNG; model quotas are explicitly fixture examples. No real AGY/session/account/media/chat is recorded or committed. Python/Pillow encodes the screenshots and decodes every resulting GIF frame for validation. The recorder closes its own server/browser; PNG frames and private temporary session metadata remain outside the repo. GIF selection illustrates UI operations, not actual 120 FPS rendering.


## Expanded README and real installed-AGY recordings — 2026-12-07

README now embeds real AGY GIFs near the top and all six synthetic demos inline, with expanded build/start/stop guidance, per-tab instructions, configuration ranges, FPS limitations, quota provenance and privacy details. Two new GIFs capture actual Windows UI actions in the running Antigravity app: LG toggle and English-to-Vietnamese localization. Inputs used the computer-use skill; frames came from the real renderer via read-only CDP capture, then were cropped to the settings column. Full intermediate screenshots and rejected crops stay in TEMP, outside Git. Final crops exclude personal preview, filenames, account identity and chat. The earlier test GIFs remain explicitly labeled synthetic. FPS was briefly changed to 30 via native controls and restored to its initial Unlimited value; LG restored off and language restored English. Initial Settings dialog/Appearance state retained. This update changes documentation and GIF encoding duration only; product build/test results remain those of commit 8155ef1.


## AGY Custom Themes rename (2026-12-07)

The project display name is AGY Custom Themes; the repository, Rust package and executable use agy-custom-themes. Start/stop script filenames, CLI help, shortcut filename, JavaScript entry point/global/DOM namespaces, test environment variables, preview, documentation and recording scripts use the new naming. Cargo.lock was refreshed offline with unchanged third-party package versions. The previous injected global is destroyed through a narrowly scoped compatibility cleanup when installing over an existing renderer.

The private GitHub repository was renamed to manhhung200x/agy-custom-themes and origin updated. Local repository contents moved to Documents/REPO/agy-custom-themes; runtime data moved atomically to LOCALAPPDATA/AGYCustomThemes. The two existing media files and settings remain in that directory. A local rename-migration.json records old/new locations and the post-move settings/media hash inventory; it is not committed. Old generated executable was moved out of the repository into TEMP; the new executable is installed in dist. The previous process was stopped before migration. The empty old checkout directory remains locked by another process; automated cleanup was rejected by policy.

Verification: 6 Rust tests, 6 Node API/browser tests, rustfmt, Clippy warnings denied, release build and JavaScript syntax pass under the new names. PowerShell scripts parse successfully; CLI help identifies AGY Custom Themes and the new shortcut. Installed AGY contains one new wallpaper layer, the new Settings heading and new client instance; the previous client instance is absent. Existing recorded real-AGY GIF crops show only control settings and contain no former project title. Six synthetic GIFs are re-recorded from the renamed client so their headings and demo workspace match the new brand. Historical prose uses the current brand spelling; old commit hashes remain unchanged.


## Center sidebar controls (2026-12-07)

The app/new-conversation, sidebar toggle, back/forward and search controls are mounted by AGY in a separate absolute left-0 portal, outside the sidebar surface. The portal now takes the actual sidebar left/top/width, centers its child group horizontally, and removes the one-sided wrapper padding. Native flex alignment keeps the controls vertically centered in their 40 px row. This applies while wallpaper is active in both LG states; full wallpaper disable returns native positioning.

Verification: release build, 6 Rust tests, Clippy warnings denied, JS syntax, whitespace and 6 API/browser tests passed. The fixture now includes this left-side portal and checks horizontal/vertical centering with glass on/off. Installed AGY measurements: glass on sidebar x8/y38/w244; portal has the same x/y/width, height40; control group x47/y44/w166/h28. Horizontal and vertical center deltas are both 0 px. Glass-off check also returned 0 px for both deltas; original glass preference restored. Local cropped screenshot inspected. No user media changed. Other host versions/sidebar states remain unverified.


## Startup conflict and automatic AGY reconnect (2026-12-07)

After Windows restart, the old PrismLiteRust scheduled task launched agy-wallpaper-daemon.exe from the archived legacy checkout. No startup task had been installed for AGY Custom Themes. The old task/process restored the earlier usage strip and theme. The old scheduled task has now been disabled, stopped and unregistered; its process is absent. The legacy directory remains because automated filesystem removal was rejected by policy; a separate, syntax-checked manual removal script is stored outside this repo. Personal source media outside that directory is untouched.

The new --connect-antigravity option starts the daemon even when AGY has not opened, reads the bounded DevToolsActivePort file and re-reads it during discovery. Missing/zero/invalid port files keep the daemon waiting; a changed port is picked up after restart. --cdp-port remains available for fixed-port use and cannot be combined with automatic mode. Start-AGY-Custom-Themes.ps1 uses automatic mode. Enable-AGY-Custom-Themes-Startup.ps1 installs the AGYCustomThemes logon task with the current interactive user, limited privileges, no console, unlimited runtime and bounded crash restarts. The VBS wrapper waits for the actual daemon so task state tracks its lifetime. Stop-AGY-Custom-Themes.ps1 stops only this checkout's matching scheduled run before stopping the daemon, preventing crash-restart policy from undoing a manual stop.

Verification: 6 Rust tests, Clippy warnings denied, release build and 7 Node API/browser tests passed. New reconnect test starts without a port file, confirms discovery against one loopback endpoint, survives an invalid port file and then reaches another endpoint. PowerShell scripts pass AST parsing; JavaScript syntax/whitespace pass. Installed logon task was manually started: Running, RunLevel Limited, autoConnect true and exactly one daemon. Stop command produced Ready and zero daemons; starting the task returned Running with one daemon. Existing settings/media remain.

Live AGY was reloaded only after checking that the composer had no unsent text. Old usage strip disappeared; AGY Custom Themes heading, one layer and centered toolbar returned. Temporary CDP focus emulation was restored after inspection. Physical Windows reboot and a full AGY restart were not operated; startup-task execution and port-change behavior were tested separately. No old project code/assets were copied into this implementation.

## Tương thích thanh tiêu đề AGY mới — 2026-12-08

AGY sau cập nhật đổi nút logo thành `app-logo-menu-trigger` và đặt thanh tiêu đề trong vùng kéo cửa sổ. Nút Settings tùy chỉnh trước đó kế thừa vùng kéo nên không nhận click chuột; quy tắc căn thanh công cụ cũ cũng không còn khớp.

- Tách nút Settings và các điều khiển tương tác khỏi vùng kéo; giữ phần trống của thanh tiêu đề có thể kéo cửa sổ.
- Nhận diện cả tên nút logo cũ và mới. Với chrome có `window-controls-reserve`, dùng chiều cao và khoảng đệm do AGY cung cấp, giữ thanh kính tại mép trên và căn tâm các cụm nút theo khoảng đệm gốc.
- Bổ sung fixture chrome mới, kiểm tra LG bật/tắt, tâm nút và mở Settings bằng sự kiện chuột CDP. Fixture cũ vẫn nằm trong cùng bộ kiểm thử.
- Kiểm tra nền trong AGY thật xác nhận Settings có `app-region: no-drag`, thanh tiêu đề và vùng nút cửa sổ chung mép trên. Ảnh cửa sổ đã được xem tại máy, không đưa vào Git.
- Thử click chuột Windows chưa xác nhận được: Computer Use trả `coordinate input geometry is unavailable`, sau đó phát hiện người dùng thao tác. Không coi click CDP trong fixture là xác nhận click Windows thật. Chưa kiểm tra mọi bố cục split hoặc mọi phiên bản AGY.

Lượt kiểm chứng cuối: 6/6 test Rust, Clippy không cảnh báo, build release, 7/7 test API/browser/reconnect, kiểm tra cú pháp JS và `git diff --check` đạt. Binary mới đã cài vào tác vụ khởi động. Trong AGY đang chạy, tâm dọc cụm bên trái, Settings, dấu ba chấm và Open IDE đều là 25 CSS px; thanh tiêu đề cao 46 px, mép trên 0. Mở/đóng Settings bằng lời gọi DOM trong live renderer đạt, nhưng không thay thế kiểm tra chuột Windows nêu trên. Không đo coverage trong lượt này.

## Khung nhập prompt và mép dưới — 2026-12-08

Phần màu đơn, gradient và kính mờ nay chỉ áp dụng cho khung nhập prompt. Bỏ lớp màu tùy chỉnh từng phủ lên toàn bộ nội dung, sidebar và thanh tiêu đề. Đổi tên mục hiển thị trong năm ngôn ngữ; giữ khóa cấu hình cũ để đọc được thiết lập đã lưu. Kính mờ của ô nhập hoạt động cả khi tắt LG toàn giao diện.

Khi tắt LG, bỏ lề và bo góc của vùng nội dung để khung chạm mép dưới. Trong AGY thật đo được khoảng hở dưới 0 px và bán kính 0 px khi LG tắt; LG bật giữ khoảng cách 8 px và bo góc 24 px. Đã kiểm tra trực tiếp màu đơn, gradient và blur 24 px của ô nhập trong cả hai chế độ qua renderer. Không dùng chuột Windows trong lượt này.

Build release và 7/7 test API/browser/reconnect đạt. Test trình duyệt bổ sung kiểm tra màu/blur trên chính ô nhập, blur vẫn hoạt động khi LG tắt, mép dưới bằng mép khung cha và các vùng còn lại giữ hình học gốc. Lượt sửa này chỉ đổi JS/CSS, bản dịch và tài liệu; không đổi mã Rust.

## Thanh bên theo wallpaper — 2026-12-08

Thanh bên bỏ lớp nền riêng, hiển thị trực tiếp wallpaper và lớp phủ màu phía sau. LG bật thêm blur 18 px; LG tắt giữ trong suốt. Màu, gradient và độ mờ của ô prompt không điều khiển thanh bên. Test trình duyệt kiểm tra nền thanh bên vẫn trong suốt và không có gradient riêng trong khi lần lượt đổi ba kiểu nền prompt.

## Giảm mờ thanh bên — 2026-12-08

Giảm blur thanh bên từ 18 xuống 9 px và saturation từ 145% xuống 125% để thấy wallpaper rõ hơn. Giữ nguyên các quy tắc tương phản và bóng chữ hiện có; không thay đổi ô nhập prompt.

## Thanh trượt độ mờ thanh bên — 2026-12-08

Thêm thanh trượt 0–40 px trong Giao diện, mặc định 9 px. Thay đổi hiện ngay và tự lưu; có nhãn Việt/Anh/Nhật/Hàn/Trung. Tắt LG thì thanh bên giữ trong suốt và thanh trượt tạm vô hiệu hóa, giá trị vẫn được giữ khi bật lại. Cấu hình cũ tự nhận mặc định 9 px. API từ chối giá trị quá 40.

Kiểm chứng: 6/6 test Rust, Clippy, build release, 7/7 test API/browser/reconnect đạt. Test trình duyệt kéo mức 7 px, kiểm tra blur thực tế và đọc lại giá trị đã lưu từ API. Binary đã cập nhật vào tác vụ khởi động; chưa xác nhận thao tác kéo bằng chuột Windows.

## Độ mờ khung dùng chung — 2026-12-08

Đổi nhãn hiển thị thành “Độ mờ khung” trong năm ngôn ngữ. Thanh bên, thanh trên và titlebar dùng chung thanh trượt 0–40 px, cùng lấy wallpaper phía sau. Giữ khóa `sidebar_blur` để tương thích cấu hình đã lưu. Ô nhập prompt tiếp tục dùng điều khiển riêng. Test trình duyệt kiểm tra cả ba vùng cùng có blur 7 px sau khi kéo thanh trượt.

Build release, kiểm tra cú pháp JS, kiểm tra whitespace và test trình duyệt đạt. Đã cập nhật binary đang dùng. Chưa xác nhận bằng thao tác chuột Windows.

## Mép phải thanh trên và hover nút cửa sổ — 2026-12-08

Vùng nút Windows nằm sát mép cửa sổ, nhưng khung kính có lề phải 8 px khiến hover nút đóng vượt khỏi khung. Chỉ với chrome mới có vùng dự trữ nút cửa sổ và LG bật, thanh trên bù lại 8 px này; vùng nội dung bên dưới giữ lề. Test trình duyệt kiểm tra mép phải header bằng mép phải portal nút cửa sổ.

Build release, cú pháp JS và test trình duyệt đạt, gồm mở Settings bằng sự kiện chuột và khớp mép phải vùng nút cửa sổ. Fixture chrome mới mô phỏng vùng dự trữ 104 px và không mở panel phụ. Chưa xác nhận hover native bằng chuột Windows.

## Khoảng hở đồng đều quanh thanh trên — 2026-12-08

Khôi phục khoảng hở 8 px phía trên và bên phải thanh kính để thẳng mép với khung nội dung bên dưới. Cụm nút cửa sổ của AGY mới thực tế là một lớp fixed trực tiếp trong body; dịch lớp này cùng 8 px khi LG bật, thay vì kéo khung kính ra sát mép cửa sổ. Chuẩn hóa vùng nút đóng thành 28×28 px để vùng hover nằm đúng vị trí biểu tượng. LG tắt trả về vị trí và hình học gốc. Mức blur chung và phần chỉnh prompt được giữ nguyên.

Kiểm tra live renderer ở viewport 1536 px: header top 8, right 1528; khung nội dung right 1528 và bottom 808. Nút đóng và span hover cùng kích thước 28×28 px, top 19, right 1528, tâm dọc 33; nút thu nhỏ và Settings cũng có tâm dọc 33. Build release và kiểm tra cú pháp JS đạt. Đây là số đo DOM trong AGY thật; chưa thao tác hover Windows bằng chuột thật.
Test trình duyệt cuối đạt, gồm khoảng hở 8 px tính từ inset shell và mép phải khớp portal nút cửa sổ.

## Dịch nút cửa sổ sang trái — 2026-12-08

Tăng khoảng cách phải của cụm nút cửa sổ LG từ 8 lên 14 px, tức dịch trái 6 px. Giữ nguyên khoảng cách trên và hình học khung.
Build release và cú pháp JS đạt. Kiểm tra live: mép phải nút đóng/hover là 1522 thay vì 1528 ở viewport 1536 px; tâm dọc giữ 33 px. Không chạy lại toàn bộ test cho thay đổi một khoảng cách CSS.

## Pixel pets — 2026-12-08

Thêm ba mèo pixel do dự án tự vẽ, đi lại/bước nhẹ trên mép phải ô prompt, không nhận chuột. Bật/tắt trong Giao diện; giá trị lưu vào `pixel_pets`, cấu hình cũ mặc định bật. Theo vị trí composer khi scroll/resize, dừng khi mất focus hoặc trang ẩn, bỏ chuyển động khi hệ thống yêu cầu reduced-motion, tạm ẩn khi mở Settings. Đã xem ảnh crop trong AGY thật để xác nhận sprite và vị trí. Không đưa ảnh giao diện cá nhân vào repo.

## Wallpaper khi mở Settings — 2026-12-08

Bỏ điều kiện chủ động dừng media nền khi dialog mở; background và preview có thể phát cùng lúc. Việc dừng khi chuyển ứng dụng/ẩn trang vẫn giữ. Kiểm thử browser xác nhận currentTime video tiếp tục tăng khi modal mở; GIF giữ nguồn ảnh khi mở modal. Trong AGY thật, video cá nhân vẫn phát và tiến thời gian sau khi mở Settings qua renderer. Chưa xác nhận thao tác chuột Windows.

## Theme sáng và Settings — 2026-12-08

Theo dõi class/style body/html để nhận theme gốc ngay, cập nhật lớp phủ và bảng màu Settings khi theme đổi. Light dùng chữ tối và control sáng cả khi LG tắt. Prompt đồng bộ wallpaper tự dùng nền sáng trong Light; màu riêng giữ nguyên, màu chữ tính theo độ sáng nền. Backdrop Settings bớt tối để thấy wallpaper chuyển động phía sau.

Đã bấm lựa chọn Light gốc của AGY qua handler DOM, mở Settings tùy chỉnh: host class `theme-light`, dialog tone `light`, chữ panel rgb(23,35,59), nền prompt rgba(247,250,255,.62); video vẫn tiến thời gian. Kiểm tra lại khi LG tắt: Settings vẫn mở, chữ panel đúng màu tối. Đã trả theme gốc về Dark và trả công tắc LG về giá trị trước kiểm tra. Ảnh crop Settings sáng đã được xem tại máy.

Verification Loop: 6/6 test Rust, Clippy không cảnh báo, build release, 7/7 test API/browser/reconnect, cú pháp JS và diff whitespace đạt. Browser còn kiểm tra pets di chuyển, không chặn chuột, dừng khi blur, bật/tắt và lưu giá trị, cập nhật theme ngay khi modal mở và dọn sạch pets khi destroy. Không đo coverage, GPU dài hạn hoặc kiểm chứng mọi bố cục/split của AGY.

## Personal sprite pet in chat — 2026-12-08

Replace sample cats with a single 56 px sprite pet above the prompt. Frame atlas uses 7-frame directional walking, 8-frame hover greeting and click jump. Animation callbacks stop on blur/hidden; Settings hides the pet; reduced-motion shows a static pose. Settings can choose natural/jersey. Local atlas files live in the data directory `pets/natural.png` and `pets/jersey.png`; only these exact session-protected paths are served. Personal assets are not bundled in Git.

Verification: 6 Rust tests, Clippy, release build and 7 API/browser/reconnect tests passed. Browser checks include motion, click action, pause and teardown. Live AGY renderer: pet visible, moving, hover action row 3, click row 4, width 56 px, center hit test resolves to the pet button. This is renderer event validation, not a native Windows mouse test. Atlas supplied locally for this live test; public installs need to provide their own atlas.

## Pet tab và vệt trắng dạng line — 2026-12-08

Thay bản vệt trắng lớn đã bị Hùng sửa bằng atlas v3: các đường trắng mảnh, gãy và tách nhánh trên nền lông xám, không tô thành mảng. 69 frame đã tách/kiểm tra, atlas 1536×2288; bản cũ giữ ở pack natural-v1. Tab Pet riêng trong cùng Settings chứa bật/tắt và chọn pack (natural mới / áo / bản cũ), có bản dịch năm ngôn ngữ. Ảnh cá nhân chỉ nằm trong dữ liệu máy, không commit.

## Wallpaper foreground và khôi phục — 2026-12-08

Chuyển Windows playback sang trạng thái cửa sổ host thật: endpoint activity chỉ trả boolean dựa trên executable foreground là Antigravity.exe và trạng thái minimized. Không trả tiêu đề hay đường dẫn tiến trình. Poll 500 ms, giữ fallback focus/visibility ở preview/nền tảng khác. Chuyển trạng thái thì hủy callback cũ và phát lại; callback canvas đứng hơn 1.5 giây được đăng ký lại. Mất focus nội bộ trong AGY không còn tự dừng wallpaper.

Kiểm chứng live trong AGY thật: mở custom Settings, video từ 7.431652 s chạy qua cuối vòng thành 0.693349 s, paused=false, host active=true. Thu nhỏ bằng electronNative.minimize thực sự làm document.hidden=true, activity=false, video paused=true và thời gian đứng yên. Khi AGY trở lại foreground, hidden=false, activity=true, video paused=false và thời gian tiến trở lại. Sky không gửi được click Minimize do `coordinate input geometry is unavailable`; phép thu nhỏ dùng API native sẵn có của AGY, không coi đây là kiểm thử click Windows. Công cụ restore báo có input người dùng; phép đo sau đó xác nhận AGY thực sự đã trở lại và nền chạy.

Đổi ba pack qua tab Pet trong AGY: mỗi file trả 200, chọn đúng giá trị và panel Pet hiện; trả lựa chọn về giá trị trước kiểm tra. Không sửa nội dung chat.

Verification Loop: 6/6 Rust, Clippy không cảnh báo, release build, 8/8 API/browser/reconnect đạt. Test mới mô phỏng host foreground=true nhưng renderer blur (vẫn phát), host=false (dừng), host=true không có focus event (tự phát lại), kiểm tra bốn tab và API activity không lộ dữ liệu. Test resize đợi geometry ổn định thay vì giả định hoàn tất trong đúng 150 ms. Không đo coverage/GPU dài hạn, chưa test mọi cửa sổ AGY hoặc monitor.

## Decoder stall at MP4 loop boundary — 2026-12-08

Live reproduction: foreground AGY true, video paused=false but currentTime stayed 7.45779 for four consecutive one-second samples, readyState=2, decoded frame count stayed 456, duration=7.7, buffered range [0,7.7]. This is distinct from expected background pausing. Seeking to 0 immediately recovered readyState=4 and time 1.076164 with 524 frames after 1.2 s.

Added real progress watchdog (media time and decoded frame count). For a stuck near-end video, seek back to 0; for other stuck playback, try a small decode seek, then reload only if progress still fails. Paused/background media is never restarted by this watchdog. A waiting event at a fully buffered loop tail also rewinds immediately. Frame callbacks are reset on recovery. Browser regression models frozen currentTime/frame count at the loop boundary and verifies a rewind, while retaining foreground/background tests.

Final validation: release build and JS syntax passed. 8/8 API/browser/reconnect passed, then the final browser suite was repeated after the waiting-event fast path and passed. New regression confirms the stuck boundary produces a seek to 0. Installed binary updated. During follow-up live sampling AGY was hidden/minimized (hidden=true, focus=false), video paused at 1.669167 with readyState=4 as expected; long CDP sampling in the hidden renderer timed out, so sustained multi-loop foreground acceptance after installation was not claimed. No Rust code changed in this fix.

## Pet activity reactions — 2026-12-08

Prompt input makes the pet sit and type (row 7, fixed X); active streaming/busy/Stop-generation controls make it think (row 6). Completion celebrates, focus greets, Enter waits briefly, idle alternates resting/walking. Hover randomly selects a row excluding the preceding hover; click jumps. No prompt content read or stored. Browser regression checks typing fixed position, thinking control, completion and five non-repeating hover transitions.

Final browser suite passed with generated video and local cat atlas. Release build and JS syntax passed. AGY live first run: 35 one-second samples, four loop wraps, all 35 playing, nine samples with Settings open across three open/close cycles, zero samples with both media time and frame count frozen.

Native minimize called through AGY electronNative: hidden=true, paused=true, unchanged media time. Sky restore attempts reported user-input conflicts. Subsequent 25 minimized samples were correctly paused. A later run had renderer visible but not focused/host not foreground and stayed paused; this is not counted as a successful foreground restore run. Additional foreground coordination was requested from the user. No AI prompt was sent for testing.

Follow-up acceptance after user restored AGY: 35/35 playing samples, five loop wraps, nine Settings-open samples across three additional open/close cycles, zero frozen samples. Second native minimize again paused and froze media time; Sky successfully restored AGY, followed by 12/12 playing samples and one more loop, no frozen samples. Total measured foreground time 82 seconds, 10 loop wraps and six Settings open/close cycles. Background/minimized intervals are reported separately and excluded from playing counts.

Live input-event check found host React propagation can stop bubbling input; changed composer listeners to capture phase. Regression now stops propagation at the input target and still requires typing state. No user text inserted or submitted. Thinking/completion tested with a synthetic Stop-generation control, not an unsolicited real AI request.
Final live capture-phase input check: typingState=typing, atlas row=7, X unchanged, foreground=true, pet visible. No text content changed. The first final rerun hit the old FPS autosave assertion before the asynchronous save completed; the test now waits for the expected persisted value (bounded 1.5 s), retaining the same final equality. Installed release matches the capture-phase code.

Test harness follow-up: asynchronous UI checks now wait (bounded) for the rendered hover frame, FPS save and client mount instead of assuming completion after 50/250 ms. The expected values and non-repeating-hover assertions remain unchanged. Earlier reruns exposed timing races in those checks while the live AGY 4K wallpaper was also playing; they are not counted as passing runs.
Final browser run after the bounded asynchronous waits: PASS (43.1 s), including capture-phase typing, thinking/completion, five non-repeating hover selections, wallpaper lifecycle and decoder recovery checks.

## Random click and autonomous reactions

Click and hover now both choose a random expression excluding the immediately previous choice. During free roaming the pet schedules an autonomous reaction every 4.5–9 seconds, holds it briefly, then continues moving. Thinking/typing take precedence over autonomous reactions. No extra random gesture interrupts an active AI response.

## Real AI state and smoke-thinking animation

A real text-only request was submitted after the user switched to an account with quota. Initial model on old account could not send (quota 0%); its unsent test draft was removed without changing unrelated text. Real AGY exposes `input-cancel-button`, aria-label `Cancel (Ctrl+D)`, while processing, rather than a Stop control. Added that selector/label and gave AI processing priority. Default and jersey local atlases now have eight drawn thinking frames in row 9 with paw at chin and rotating comic smoke above head. Original pack keeps waiting fallback. Personal assets stay local; upstream import packs were not overwritten with this custom row mapping.

Real AI acceptance after account change: actual AGY model Gemini Hydrogen Low accepted the isolated text-only math explanation request. During generation AGY used enabled `input-cancel-button` / `Cancel (Ctrl+D)`. 248 busy samples at 200 ms cadence, 247 already in thinking row 9 (the initial sample preceded detection); after Cancel disappeared, 11 samples showed celebration row 8. The generated answer included DONE, no alert was present. No tools/files were requested by the test prompt. One earlier successful request exposed the Cancel selector mismatch; the final request verified the corrected transition end to end. The old-account draft failed to send and was cleared; no paid models were selected.

Five live clicks produced rows [6,3,6,0,5], with no consecutive duplicates. Fifteen idle samples showed walking with X advancing, autonomous greeting row 3, resting and autonomous jump row 4 while no user event was sent. Final browser suite passed (51.7 s); it now covers the actual Cancel test ID/label and thinking row 9. GIF library checks wait for the uploaded option/image to finish loading rather than assuming 250 ms. The expanded scenario timeout is 60 s.

## Opaque native dialogs — 2026-12-08

Native dialog/alertdialog surfaces (including confirmation and toast dialogs) now use a fully opaque dark/light background while wallpaper is enabled, independent of LG. Removed reflection paint on these panels and applied readable foreground variables; buttons retain their existing action colors. Custom theme Settings keeps its dedicated surface. Browser regression checks opaque computed colors and no background image for alertdialog in both host themes.
Release build, JS syntax, whitespace and browser regression passed. Installed binary updated. Live existing AGY role=dialog computes background rgb(27,34,48), backgroundImage none. No destructive confirmation action was clicked.
