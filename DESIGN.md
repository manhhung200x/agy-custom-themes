# Hung Wallpaper — implementation plan

Create a new repository and initial Git history. Write the application independently; do not import the older wallpaper/Prism project or its assets. Normal open-source Rust dependencies remain separately licensed dependencies, not project ancestry.

The Rust process owns configuration, a private local media library, a bounded loopback HTTP server, and optional CDP attachment. The web client owns an original settings panel and image/video layer, with dim/fit controls and visibility-based pause. A standalone preview allows tests without touching the user's host application. The host content selector is configurable because Antigravity DOM structure is not a stable public interface.

Security and performance: random capability URLs per run, no arbitrary file serving, bounded upload size, streaming byte ranges, four HTTP workers, event-driven UI mounting, no periodic DOM scans, and no traffic to external services. Configuration and media stay in an ignored data folder. Native app integration is opt-in through a supplied CDP port.

Acceptance: range/upload/config API tests, traversal and malformed range rejection, JavaScript lifecycle tests, release build/lint checks, browser preview smoke test, and separate reporting of real Antigravity acceptance. Quota/token metrics are outside this initial version: no copied Prism RPC bridge and no simulated numbers.
