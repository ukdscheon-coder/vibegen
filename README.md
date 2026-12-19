# VibeGen

Vibe-code complete web apps in one sentence using your own Claude API account, preview generated HTML in an isolated sandbox, iterate with version history & 1-click AI Auto-Fix, and download clean standalone code.

## Dec 2026 Models & Vibe Coding Features

- **Latest Claude Models (Dec 2026):**
  - `claude-sonnet-5-5` (default — best balance of speed & coding quality)
  - `claude-opus-5-5` (flagship agentic coding & complex apps)
  - `claude-haiku-5-5` (fastest, lowest-cost rapid prototyping)
  - `claude-fable-5-2` (hardest reasoning & architecture tasks)
- **Vibe Coding Skill Packs:** Toggle engineering & UI/UX presets (SaaS/Dashboard, Interactive Game/Canvas, Mobile-First PWA, Landing + Conversion, Data Visualizer, Accessibility & Polish) to inject proven patterns into generation.
- **Iterative Workflow & Version History:** Refine the active app without starting over, and step backward/forward across snapshots with Undo/Redo.
- **Live Runtime Error Capture & 1-Click AI Auto-Fix:** Errors inside the sandboxed preview are forwarded via `postMessage` to the builder so you can fix them in one click.
- **Responsive Preview & Streaming:** Switch between Desktop, Tablet (768px), and Mobile (390px) viewports with real-time SSE streaming progress.

## Current access and costs

The builder requires no VibeGen subscription. Anthropic charges API usage separately, including iterations and debugging. Pro checkout is temporarily unavailable because the previously linked payment page did not match the advertised subscription or feature entitlement.

## API key handling & Preview Isolation

The browser stores the key in `localStorage`. Generation sends it over HTTPS to this site's `/api/generate` proxy, which forwards it to Anthropic. The proxy does not intentionally persist the key.

Generated previews run inside an opaque-origin sandbox (`sandbox="allow-scripts allow-forms allow-modals"`, without `allow-same-origin`) so previewed apps cannot read the parent page's API key storage. A lightweight in-memory `localStorage`/`sessionStorage` shim is injected into the preview frame so storage-using apps run smoothly without `SecurityError`; downloading the HTML exports clean standalone code that uses native browser `localStorage`.

## Deployment

Existing Cloudflare Pages project: `vibegen`. Run the existing Pages deployment workflow and preserve existing environment variables. Never place secret API keys in the public site.

## Restore paid checkout

Before restoring Pro purchase buttons, verify the actual recurring price, product description, cancellation/support process, and server-side paid access using a test transaction. A payment link alone does not grant hosted AI access.

Support and issue reports: https://github.com/ukdscheon-coder/vibegen/issues
