# Renderer performance check

The client now redraws pet sprites only when their frame changes, caches the pet track width, avoids unchanged DOM writes and settings rebuilds, and limits geometry scans to once per 80 ms. Explicit wallpaper state attributes replace the global relational selector used by dialog styling. Video canvas output is limited to the displayed resolution (at most 1920 pixels wide); Settings previews use at most 560 pixels.

On the user's actual Antigravity installation, two 6-second Chromium profiler samples were taken with AGY foreground and Liquid Glass enabled. The original sample used a 3840×2160 wallpaper with unlimited FPS. The updated sample used a locally generated 1920×1080, 30 FPS copy; the original file was preserved. Personal media and session data are excluded from the repository.

| Renderer metric | Before | After |
| --- | ---: | ---: |
| Task duration | 1.213 s | 0.931 s |
| Script duration | 0.116 s | 0.193 s |
| Style recalculation duration | 0.316 s | 0.0013 s |
| Style recalculation count | 176 | 3 |
| Layout count | 0 | 0 |

The combined code and local playback changes reduced sampled renderer task time by about 23%. Script time increased with the capped canvas rendering path. These short samples include profiler overhead, do not isolate individual changes, and do not measure GPU load, total application CPU, or typing latency.

Real AGY acceptance: 28 foreground samples over 28 seconds, four video loop wraps, three Settings open/close cycles, and no stalled samples. Minimize/restore was not repeated for this performance change.

Validation: release build, six Rust tests, Clippy with warnings denied, six API tests, reconnect test, and browser integration test passed. The browser language persistence assertion now waits for the actual saved value rather than assuming saving completes within 250 ms. JavaScript syntax and diff whitespace checks passed. Coverage was not measured.
