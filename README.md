# Loom website

The product website for Loom, served at https://loom.absmach.eu.

## Deployment

The site runs on Cloudflare Workers as `loom-website`, configured in `wrangler.jsonc`. Every push to `main` deploys: Cloudflare runs `npx wrangler deploy`, which uploads the committed `loom-site/dist` as-is. There is no build step on Cloudflare, so run `npm run build` locally and commit `dist` with your changes.

## Preview

```sh
npm run dev
```

Open http://127.0.0.1:3000. The server binds only to loopback. The generated site is included, so preview requires only Node.js and Python 3, with no dependency installation.

- `/` — concise homepage with an interactive workflow and execution timeline
- `/platform/` — architecture, capabilities, recovery, and integrations
- `/code/` — agent collaboration illustration, worktrees, validated repair, retained execution, and candidate evidence
- `/docs/` — 26 imported guides and API references, plus an API integration guide, with local search

## Edit and build

- `loom-site/src/pages/`: product page HTML fragments and docs landing page
- `loom-site/src/docs/`: website-authored product guides, kept separate from imported references
- `loom-site/src/icons.html`: shared SVG symbols
- `loom-site/static/`: CSS, browser JavaScript, local fonts, favicon, and guide diagrams
- `loom-site/scripts/build.py`: shared layouts, document renderer, navigation, and search index
- `loom-site/content/docs/`: imported Markdown and source provenance
- `loom-site/dist/`: generated output; edit the sources above, then rebuild

Stylesheets and browser JavaScript use content-versioned URLs so a rebuild loads matching assets.

Regeneration requires Python's `Markdown==3.11` package, listed in `loom-site/requirements-build.txt`. It is already available in this workspace. Use a virtual environment when installing it elsewhere.

```sh
npm run build
npm run check
```

The checks cover JavaScript syntax, local pages and assets, internal anchor targets, and duplicate HTML IDs.

To explicitly refresh the guides from the product checkout:

```sh
python3 loom-site/scripts/sync_docs.py ~/ideas/loom
npm run build
npm run check
```

Sync is read-only against the product repository. It records the source revision and per-file SHA-256 hashes. Links between imported guides resolve locally; references to other repository files link to that exact upstream revision. No runtime calls to GitHub are required. The docs search index is local.

## Product illustrations

The homepage workflow is a deterministic browser illustration. It demonstrates a custom workflow with parallel tests and review, a failed whitespace check, bounded repair, a fresh review of the repaired candidate, and human approval. The inspector shows example artifacts and retained attempts. On desktop the full demo fits beneath the site header; one playback control brings it into view. Selecting a stage pauses playback; pause/resume, reset, and replay work locally. This illustrates orchestration patterns, rather than the built-in Loom Code stage order. It never invokes an agent, model, engine, or external API.

Eleven real dashboard captures now illustrate execution, timelines, approvals, overview, runs, and scheduling. The homepage, platform page, and Loom Code page each feature a full application viewport with its navigation visible; the docs include contextual captures in the dashboard and coding guides. Screenshots use deterministic sample workflows in an isolated local PostgreSQL host, with no model calls. They are labeled as demo data and open in a keyboard-accessible full-size viewer.

Capture provenance and hashes live in `loom-site/static/assets/screenshots/manifest.json`. See `loom-site/scripts/screenshots/README.md` for the fixture and refresh procedure. Screenshot annotations are applied at build time; imported Markdown and its hashes remain unchanged.

The Code page opens with a revision illustration: a retained failed attempt leads to a repaired candidate with checks and review attached. The artwork is static and makes no external calls. Below the API / agent services / MCP row, the infrastructure section presents one Loom runtime diagram with compact agent labels: scheduling and capacity, the bounded coding/check/review loop, detached worktrees, and a retained attempt history. It is an illustration, with no agent or model calls. The product screenshot follows the diagram, without a repeated feature-card row. Further chapters explain custom SDK waits/signals and child workflows, then remote pool capacity, provider-call accounting, and the limits of coding recovery. Accounting, worker capacity, and custom workflow patterns link to their detailed guides.

The existing Loom logo and lavender identity are retained. Fonts and their licenses are bundled locally. All product copy is grounded in the imported Loom documentation.

Local coding-provider CLI adapters are internal testing infrastructure. Product pages describe API-backed agent services and MCP tools without claiming bundled provider API connectors. The API/MCP guide documents the host-owned integration boundary; imported implementation references that describe test adapters carry a scope note.

## Verification

Browser checks cover the homepage, Platform, Loom Code, docs index, quickstart, dashboard guide, and HTTP reference at 320, 390, 768, 1024, and 1440 pixel widths. Interaction checks cover workflow inspection/repair/approval/reset/replay, documentation search and keyboard selection, empty search results, code copying, mobile navigation, reduced motion, and failed asset/runtime detection.

To verify the interactive workflow against the running local preview:

```sh
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs \
CHROMIUM_PATH=/opt/google/chrome/chrome \
node loom-site/scripts/check_workflow.mjs
```

This checks parallel execution, retained evidence, pause/resume, explicit approval, replay, reset cancellation, mobile layouts, keyboard controls, and reduced motion. Review screenshots are written to the system temporary directory.

The old `loom-site/.openai/hosting.json` is retained solely to identify the previously uploaded private Site for removal. It is gitignored and outside `loom-site/dist`, so it is never deployed.
