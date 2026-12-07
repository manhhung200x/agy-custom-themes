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

Replaced the long text strip with rounded glass pills, shortened family names, percentage rings and an on-click detail panel listing full model names and reset times. This is a separate redRum design below the composer; native model/mic/send controls are untouched. No throughput/cache/context numbers are fabricated. Detail panel closes on outside pointer or Escape, uses bounded viewport positioning, and is removed on teardown. Narrow strips safely scroll horizontally. Glass styles follow active theme tokens.

Verification: release build, 6 Rust tests, Clippy, JS syntax and 6 API/browser tests passed. Browser checks include percentage/grouping, reset tooltip, opening details, Escape dismissal and existing light/dark restoration/geometry checks. Installed AGY live inspection confirmed five compact pills, real quota values, and a fully contained detail panel; screenshots inspected locally. AGY was backgrounded, so CDP focus emulation was temporarily used for the visible-state check and disabled afterward. No provider requests or messages were sent. Cross-version AGY behavior and all viewport extremes remain unverified.
