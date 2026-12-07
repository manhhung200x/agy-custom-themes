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
