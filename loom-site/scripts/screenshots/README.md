# Product screenshots

These assets capture the actual Loom Dashboard example host, not the archived design concepts. The source revision, dimensions, capture time, and SHA-256 hashes are recorded in `static/assets/screenshots/manifest.json`. Samples are deterministic; no model provider is called. The six-step research example uses the public workflow API and the host's fixture operations.

## Refresh

1. Make an isolated copy of the Loom source and prepare a **fresh disposable PostgreSQL database** using its native dashboard setup. Keep its receipt key and runtime credentials together. Never seed an existing preview.
2. Supply that host's PostgreSQL/runtime environment, `PHX_SERVER=true`, a free loopback `PORT`, `LOOM_DEMO_SEED=false`, and `LOOM_SCREENSHOT_FIXTURE=1`. From its `examples/dashboard_host` directory, run `mix run --no-halt /absolute/path/to/loom-site/scripts/screenshots/seed.exs`. The seed refuses a nonempty Studio scope. Wait for `SCREENSHOT_FIXTURE_READY`; keep this same host process running during capture.
3. Run the capture with a locally installed Playwright and Chrome:

```sh
LOOM_DASHBOARD_URL=http://127.0.0.1:YOUR_PORT \
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs \
CHROMIUM_PATH=/opt/google/chrome/chrome \
LOOM_SOURCE_REVISION=YOUR_SOURCE_COMMIT \
node loom-site/scripts/screenshots/capture.mjs
npm run build
npm run check
```

The capture uses only loopback, real browser interactions, and element crops. It previews a weekday schedule without submitting it. It never rewrites dashboard DOM, metrics, timestamps, or status labels. The graph is zoomed out one step using its existing control so all branches fit. PNGs are captured at 2× density; the website's viewer supports native CSS size and pan/scroll.

Review all captures before keeping them. Stop the disposable host and remove only its own database container afterward. Keep credentials and database files out of this website repository.

## Placement

`scripts/screenshots.py` supplies shared figures and injects them into selected guides during the build, preserving the imported Markdown and its provenance hashes. Product pages and website-owned guides use `<!-- capture:NAME -->` markers. Captions identify sample data. Every figure links to its original PNG when JavaScript is unavailable, and otherwise opens a keyboard-accessible viewer.


## Loom Code and repair evidence

The `code-candidate`, `repair-trace`, and `validation-repair` captures come from a real `Loom.Code` instance. `code-host.ex` supplies an inspection-only resolver and a deterministic `Loom.Code.Agent`. Its first implementation intentionally omits whitespace normalization. Actual Python tests fail, the next coding round repairs the file, and the candidate retains both validation results. The model spans describe the simulated agent; file operations and Git validation are real. No provider CLIs or APIs are invoked.

For a fresh isolated host copy:

1. Add `{:loom_code, path: Path.expand("../../packages/loom_code", __DIR__)}` to the example host's Mix dependencies. Copy `code-host.ex` into that isolated host's `lib/dashboard_host/` directory.
2. Mount `loom_dashboard("/coding", as: :code_showcase, resolver: DashboardHost.CodeShowcase.Access)` in its existing browser scope. Dashboard components are unchanged.
3. Start the fresh PostgreSQL-backed host with `LOOM_SCREENSHOT_FIXTURE=1` and `mix run --no-halt /absolute/path/to/seed-code.exs`. This fixture uses only `/tmp/loom-code-showcase` for its repository and worktrees; use a fresh directory. Keep the process alive. Read its `CODE_WORKFLOW_ID` output.
4. Set `LOOM_DASHBOARD_URL`, `LOOM_CODE_WORKFLOW`, `PLAYWRIGHT_MODULE`, and `CHROMIUM_PATH`, then run `node loom-site/scripts/screenshots/capture-code.mjs`.

The capture expands the recorded diff, collapses secondary panels, selects the repair attempt, and crops its complete expanded trace group. The original simpler timeline remains in the general documentation. The Code host enables inspection only and never approves or publishes the candidate.


## Marketing framing

Use full application viewports on product pages so the Loom brand, workspace menu, navigation, and current screen remain visible. The homepage uses `execution`, Platform uses `platform-timeline`, and Loom Code uses `code-workspace`. Keep focused evidence crops in the documentation. Capture the actual UI at the top of its scrollable content; do not hide menus or retouch product text. The marketing frame is a simple border and shadow, without an extra mock application toolbar.

## Platform execution

`platform-timeline` shows the full dashboard around a four-step research workflow: Research and Analyze run in parallel, Synthesize waits for both, and Approve waits for a human decision. The expanded Research attempt includes a deterministic simulated agent span and a real read of local sample reports. No provider is called.

1. In a fresh isolated host copy with a disposable PostgreSQL database, copy `platform-host.ex` into `lib/dashboard_host/`.
2. Mount `loom_dashboard("/research", as: :research_showcase, resolver: DashboardHost.PlatformShowcase.Access)` in its existing browser scope.
3. Start the configured host with `LOOM_SCREENSHOT_FIXTURE=1` and `mix run --no-halt /absolute/path/to/seed-platform.exs`. Use a fresh `/tmp/loom-platform-capture` directory. Wait for `PLATFORM_SCREENSHOT_READY` and read `PLATFORM_WORKFLOW_ID`.
4. Set `LOOM_DASHBOARD_URL`, `LOOM_PLATFORM_WORKFLOW`, `PLAYWRIGHT_MODULE`, and `CHROMIUM_PATH`, then run `node loom-site/scripts/screenshots/capture-platform.mjs`.

The capture selects the Research attempt and opens only its native disclosure group. It retains the sidebar, run title, approval status, and complete application viewport. It does not rewrite product content or styling. Stop the isolated host and remove its disposable database after capture.
