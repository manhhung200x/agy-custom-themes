# Verification — 2026-12-07

## Passed

- `cargo fmt --check`.
- `cargo clippy --locked --all-targets -- -D warnings`.
- `cargo test --locked`: 5 Rust tests covering byte-range boundaries, malformed ranges, traversal/extension rejection, loopback origins, setting limits, session entropy, Content-Length discovery without waiting for keepalive EOF, and bounded/truncated discovery rejection.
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
