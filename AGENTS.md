# Website development

The site is hosted on Cloudflare Workers as `loom-website` at https://loom.absmach.eu, deployed on every push to `main` by `npx wrangler deploy`, which uploads the committed `loom-site/dist` (see `wrangler.jsonc`). Rebuild and commit `dist` with every change.
Push to `main` only when the user asks; a push is a production deploy.
For local preview use `npm run dev` from the workspace root; the server binds to `127.0.0.1:3000`.

Product positioning: local coding-provider CLI adapters are internal testing infrastructure, not customer integrations. Market API-backed agents and MCP tools. Do not advertise Codex/Claude/OpenCode CLI profiles as product capabilities or imply bundled provider API connectors that have not been implemented.
