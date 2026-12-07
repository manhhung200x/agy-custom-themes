# Verification — 2026-12-07

## Passed

- `cargo fmt --check`.
- `cargo clippy --locked --all-targets -- -D warnings`.
- `cargo test --locked`: 3 Rust tests covering byte-range boundaries, malformed ranges, traversal/extension rejection, loopback origins, setting limits, and session entropy.
- `cargo build --locked --release`.
- `node --test tests/api.test.mjs tests/client.test.mjs`: 5 tests including a real isolated Edge headless session. The client test used a newly generated 320×180 video, not media from the older wallpaper repository.
- API checks: capability URL, blocked remote Origin, streamed upload, exact partial/suffix reads, 416 response, persistent settings, oversized/invalid JSON, traversal and unsupported format rejection.
- Browser preview: settings panel, imported media selection, decoded video, synthetic visibility-change pause/resume, dim persistence, layer recovery after removal, single-instance reload and teardown.
- JavaScript syntax and PowerShell AST parsing for both launch scripts.

## Independence

New folder, new Git repository, and new initial commit. No copied `.git`, source, media, generated payload, RPC adapter, or build/runtime dependency on Prism/agy-wallpaper. Third-party Rust dependencies are declared in Cargo manifests and THIRD_PARTY.md. See PROVENANCE.md for the precise claim and the fact that the assistant had previously seen the other project.

## Not yet verified

- Actual integration with a live Antigravity page, including its content-security restrictions and changing DOM structure.
- Native OS minimize/restore behavior: the browser test drives visibility events on a real DOM, not an actual minimized Antigravity window.
- Sustained renderer/GPU resource consumption or long-running CDP reconnect behavior.

The previous wallpaper process and its startup task remain unchanged. Preview mode runs independently and does not inject into the old host. Enable the new host connector only when checking it in a live Antigravity session; do not run two injectors on the same page.
