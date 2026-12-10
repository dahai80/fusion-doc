---
doc_id: fusion-doc/changelog
product: fusion-doc
class: platform
entry: service
doc_type: changelog
title: {zh: Fusion-Doc 变更日志, en: Fusion-Doc Changelog}
audience: engineer
status: draft
version: 1.0.27
updated: 2026-12-10
owner: "@dahai"
source_of_truth:
  - CHANGELOG.md
---

# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versioning follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.27] — 2026-12-10

### Added — content-draft structuring API (issue #103, PR #104)
- New `POST /api/structure` — `{ text, locale }` → `{ pages: [{ title, body, layout? }] }` — so the fusion-site office chat draft-then-finalize flow renders page cards without client-side splitting (document-structuring domain logic now lives server-side)
- Deterministic tolerant parser (`server/services/structure.js`, no LLM): splits on `## Page N: title` headings (1-4 hashes, optional bold, CJK `第 N 页` variants), tolerates prose before the first heading and missing titles, extracts optional `footer:`/`numbering:` (CJK aliases) layout hints per page; single-page fallback uses the first short line as title
- Authenticated like the rest of the API; 413 `DRAFT_TOO_LONG` above 200k chars
- README: `/api/structure` row added; stale office-export row corrected (xlsx/pptx went live in v1.0.26); 6 new unit tests (108 behavioral total)

## [1.0.26] — 2026-12-09

### Added — xlsx/pptx export routed through office-api (issue #32 follow-up, PR #102)
- `officeExport` dispatches docx/xlsx/pptx through office-api `/v1/{fmt}/write` (xlsx write, pptx markdown mode); the export `pendingError` branch is gone — pptx import stays pending by design
- Integrations client gains `writeXlsx`/`writePptxMarkdown` on a shared integrity-checked `writeBinary` helper (X-Office-Doc-SHA256 verification)
- Bug fix: `OfficePanel` export used a raw `fetch` with no `Authorization` header (every GUI export returned 401) — routed through `apiBlob` with a POST opts form
- Capability map flips `export` to live; stale degraded copy in OfficePanel and file.js updated

### Fixed — issue #98 UI follow-ups (PRs #99, #100, #101)
- Readable setup/login title, button and focus states (PR #99)
- Readable sign-in errors, leave setup gate after first admin, layered auth backdrop (PR #100)
- Theme-aware editor toolbar/sidebar selected states and title placeholder: new `--accent-fg` token (`#4338ca` light / `#a5b4fc` dark), `surface-fg-2` token exposed; contrast ratios measured in headless Chrome (PR #101)

## [1.0.25] — 2026-11-30

### Changed — UI spec tier B alignment: in-app dialogs + palette tokens (issue #96)
- Native `alert`/`confirm`/`prompt` removed everywhere — new `AppDialog` component (confirm/prompt/alert, Enter/Escape keys, dark-mode safe) mounted once in `AppLayout`, driven by `showDialog`/`closeDialog` in the UI store; call sites updated: template title prompt, admin restore confirm, editor image/link prompts, AI slash-command custom instruction prompt and error alert (S21)
- Page h1s: `font-bold` → `font-semibold` (S18)
- Palette tokens introduced — `client/src/theme/tokens.js` (hex built at runtime from integers so no literal reaches the built bundle) and `server/utils/color-tokens.js`; hex literals replaced in GraphPage D3 attributes, branding theme defaults, tag seed color, export HTML template CSS and the tags DDL default (S16)
- `check_ui_spec.py --tier B` rerun: 0 findings (was 36); lint clean; 103 behavioral tests pass

## [1.0.24] — 2026-11-29

### Changed — office-api v0.1.36 legs wired: docx import + docx export (issue #92, RFC office#64 H2); ai-client vendor refresh (issue #93)
- docx import now delegates to office-api `POST /v1/docx/parse` (headings/paragraphs/tables blocks → escaped HTML page); the 422 "docx parse pending" fail-fast is deleted
- docx export now delegates to office-api `POST /v1/docx/write` (markdown → .docx, SHA-256 integrity verified) on both routes: `/api/office/export/:id` and `/api/export/:format/docx`; the v1.0.23 422 capability error is replaced by the real engine
- capability map updated (`docx_import`/`docx_export` live); OfficePanel hint banner now keys on `docx_export`; xlsx/pptx export, preview, create, pptx import still fail-fast pending upstream (pptx: fusion-office#32)
- `officeApi.parseDocx()` / `officeApi.writeDocx()` integration clients added (same retry + status-carrying error contract as parseXlsx/fillDocx)
- Vendored `@fusion-office/ai-client` refreshed to fusion-office `37a64b57` (adds execution-selection.js); registry swap blocked on npm publish (E404, filed fusion-office#75)
- 7 new/updated delegation tests (99 total)

## [1.0.23] — 2026-11-28

### Changed — office consolidation P1: ai-client chat transport + office-api-only format engine (issue #90, RFC office#64 H3/H2)
- AI Chat Panel transport migrated to the shared `@fusion-office/ai-client` (vendored at `client/src/vendor/ai-client`, pinned to fusion-office `4c42484d`, v0.1.0 MIT, unmodified + PROVENANCE.txt) — package is still unpublished, swap to a real dependency when fusion-office#65 ships it): browser streams straight to fusion-gateway `:11432` via `chatStreamEvents`; dev rides the Vite `/__fusion_gateway` proxy, gateway `/shell/` mounts use same-origin automatically
- Build env for the browser transport is derived by `scripts/setup.sh` into `client/.env` (`VITE_FUSION_GATEWAY_URL` / `VITE_FUSION_GATEWAY_KEY` from `FUSION_GATEWAY_URL` / `FUSION_CLIENT_KEY`)
- Rollout-tap outcomes adopted: every chat turn reports a schema-v1 outcome (`task_success` / `error`) to office-api `/v1/outcomes` — fusion-doc agentic steps land in the same tap jsonl as the office apps
- `/api/ai/chat` proxy route deleted (sole consumer was the chat panel); identity usage reporting no longer sees chat tokens (embeddings/RAG still report; gateway metrics + tap outcomes replace the chat leg)
- Legacy office-format remnants deleted (office-api is the single format engine): `/api/export/:format/docx` pandoc/libreoffice serialization → 422 capability error (same convention as `/api/office/*`); file-upload text extraction via pandoc/libreoffice removed (returns when office-api ships the docx/pptx parse legs, fusion-office#65/#32); PDF export unchanged (not OOXML)
- New tests: ai-client transport contract (SSE text events, gateway error mapping, outcome schema v1 + redaction) and office-api delegation boundaries (8 new, 99 total)

## [1.0.22] — 2026-11-25

### Changed — single knowledge layer: RAG management UI removed, QA delegated to fusion-rag (issue #84)
- RAG management tab (reindex-all + chunk browse) removed from the management panel — fusion-rag (:11436) is the single knowledge layer per the Fusion Agentic Office plan §9.3; only the fusion-rag shell module remains as RAG admin entry
- In-document QA (`/api/rag/query`) now delegates retrieval + answer generation to fusion-rag `POST /kb/bases/{kbId}/ask` (kb_ask equivalent); configure `FUSION_RAG_KB_ID` (required) and `FUSION_RAG_API_KEY` (when fusion-rag auth is enabled) — unconfigured or unreachable KB fails visibly (503/502), no silent fallback to the embedded engine
- Verified via fusion-rag audit log (`caller=ask`); embedded rag-hybrid engine stays for workflow `rag.search` steps and non-UI `/api/rag/*` endpoints (full retirement tracked separately)
- Collections browsing, editor, export, AI chat/copilot unchanged
- 3 new unit tests for the askKb integration (91 total)

## [1.0.21] — 2026-11-25

## [1.0.21] — 2026-11-25

### Changed — office integration: officecli → fusion-office office-api (issue #82)
- The `officecli` binary never existed in the workspace; office endpoints now consume the fusion-office office-api HTTP service (`:11492`, `FUSION_OFFICE_API_URL`), mirroring the OfficeClient shape proven in ai-envipermit
- **Functional**: xlsx upload/import renders each sheet as an HTML table (`/v1/xlsx/parse`, merged cells pre-flattened); docx template merge via `/v1/docx/fill` with SHA-256 integrity verification and unfilled-placeholder reporting
- **Visible degradation (422 + actionable message)**: docx/pptx import, docx/xlsx/pptx export, preview, create — upstream endpoints not shipped yet (pptx: fusion-office#32; `/v1/docx/snapshot` deferred to fusion-office v0.2)
- `/api/office/status` reports `backend: "office-api"` + capability map; `/api/office/command` endpoint removed with the CLI surface
- Fixed latent multipart parsing crash in `/api/office/upload-import` (`Buffer.split` does not exist — latin1 boundary split)
- New `office-api` integration client with retry/backoff; 7 new unit tests (88 total)

## [1.0.20] — 2026-11-16

### Changed — CI retrofit (issue #77, PR #78)
- Concurrency group `ci-<ref>` + cancel-in-progress: superseded runs (push -f / force-updated PRs) no longer spend runners
- setup-node npm cache (root + client lockfiles) on all 5 jobs; steady-state wall clock ~1.9min → ~1.5min including one-time cache write
- Sharding and tiered gating assessed and rejected: 81 tests run in ~2s, full pipeline under 2 minutes

## [1.0.19] — 2026-11-13

### Fixed — AI chat: insert assistant output into the document (PR #76)
- "Insert into document" button on assistant messages in the AI chat panel: converts markdown (tables incl. 5x3, fenced code blocks, paragraphs, inline bold/italic/code) to editor HTML and inserts at document end
- Live Tiptap editor registered from `EditorPage` (window handle, cleared on unmount); success/failure surfaced inline on the message
- Markdown is HTML-escaped before conversion — no XSS surface from model output

## [1.0.18] — 2026-11-07

### Docs — docs-system v1.1 contract adoption (PR #75)
- `docs/` tree adopts the Fusion docs-system v1.1 contract (platform x service): product page, guides (shell embedding), troubleshooting, and cross-repo audit links fixed (removed broken relative link to the workspace audit report)
- 17 files, +1805/-10; no code changes

## [1.0.17] — 2026-11-05

### Added — collections backend + management UI (issue #73, PR #74)
- **Migration `020_collections`**: `collections` + `collection_pages` (FK `ON DELETE CASCADE` both sides, `tenant_id` backfilled per migration 018 pattern); same DDL in initial schema for fresh DBs
- **`/api/collections` routes** (`server/controllers/collection.js`): tenant-scoped CRUD + single-page membership add/remove; owner-or-admin mutation guard; transactional membership replace; 500-member cap
- **Client**: Collections tab in `/manage` — list + create + delete with member counts
- Live-verified: full CRUD E2E + cascade delete (0 leftover membership rows)

## [1.0.16] — 2026-11-05

### Added — web surface: management page (issue #71, PR #72)
- **New `/manage` page + sidebar entry** landing the previously unreachable REST surfaces in the UI, 5 tabs:
  - **RAG**: reindex-all trigger + per-page chunk browse (`/api/rag/reindex-all`, `/api/rag/chunks/:pageId`; admin-gated routes surface 403 in UI)
  - **Export**: markdown / html / pdf per page via authenticated blob download (`/api/export/:format/:id`) — only Office export was reachable before
  - **Tags**: list + create (`/api/tags`)
  - **Comments**: moderation list + delete (`/api/comments`)
  - **Activity**: feed (`/api/activity`)
- `apiBlob()` in `lib/api.js`: binary download sharing auth/base/401/timeout handling with `api()`
- Collections skipped: no server-side route exists — follow-up issue #73 tracks the backend

## [1.0.15] — 2026-11-02

### Fixed — long-context: copilot selection cap, boundary truncation, page rolling summary (issue #69, PR #70)
- **Selection hard cap (P1)**: all 5 copilot routes reject selections > 8000 chars (`413 SELECTION_TOO_LONG` + actionable message); `buildContext` defense-in-depth slice — a 50k select-all can no longer reach the LLM (blown context window, gateway timeouts, unbounded tenant token spend)
- **Boundary-aware truncation (P2)**: cut at paragraph/newline/sentence/comma/space boundaries instead of blind `slice()` — CJK and Latin never cut mid-sentence when a boundary exists in the budget window; common HTML entities decoded in stripped text; char budgets documented in token terms (CJK ≈ 1 token/char)
- **Page rolling summary (P3)**: migration `019_page_summary` (`pages.summary`, `pages.summary_source_len`); on save of pages ≥ 6000 plain chars an async LLM summary (≤400 chars, fire-and-forget, in-flight dedupe, stale at >20% length drift) is stored on the page; `buildContext` for long pages carries **summary + TOC (h1–h3) + 800-char head** instead of the blind first-2000 slice
- **Client**: `apiStream` surfaces backend error messages (was bare `API 413`); `AIBubbleMenu` inline error display; `AISlashCommand` alerts instead of silent failure
- **Tests**: 9 new unit tests (suite 81) — CJK/Latin boundaries, TOC extraction, long-doc summary path, selection cap, staleness ratio

## [1.0.14] — 2026-10-30

### Changed — config Phase 3: legacy key names to canonical (issue #67, PR #68)
- **`FUSION_MLX_API_KEY` → `FUSION_CLIENT_KEY`** across `server/config.js`, `server/integrations/fusion-mlx.js`, `scripts/setup.sh`, `patches/maxkb/fusion-mlx-integration.py`, README/README_CN/SECURITY — no alias chain kept in this repo (alias compatibility is fusion-core's job, config-conventions §6)
- **`FUSION_GATEWAY_ADMIN_KEY` → `FUSION_ADMIN_KEY`** across `server/config.js`, `server/integrations/fusion-gateway.js`, `server/services/shell-register.js`, README/README_CN — canonical client-side name per fusion-core `admin_key()`; the old name remains in check-env's `legacy_prefix`, so keeping it would have failed the `0 [legacy]` warns acceptance. **Breaking env rename** — deployments must set the new names (values unchanged, names only)
- Workspace gate `python scripts/check-env.py` (incl. `--strict`): 0 `[legacy]` warns for fusion-doc (was 6 files / 13 lines) — clears the 2027-01-01 auto-escalation to error

### Added — start.sh register-then-start self-check (Phase 3.3, issue #67)
- `do_start` verifies the `fusion-doc` entry in `architecture/port-registry.yaml` (path overridable via `FUSION_REGISTRY`) after the port-in-use check: unregistered port → refuse to start; `FUSION_SKIP_REGISTRY_CHECK=1` → bypass with warning; missing registry file → warn and continue (standalone deploy)
- 2 new CI-safe unit tests (`tests/unit/test-start-registry.js`, refusal paths; suite 72)

## [1.0.13] — 2026-10-28

### Fixed — process title (issue #64)
- `process.title = 'fusion-doc'` at the top of `server/index.js`: `ps` now shows the service name instead of a bare `node`, matching the other fusion-* daemons. `start.sh` manages the process via pidfile + child-pid cross-check (no pkill-by-name) and its `is_running` pattern already matched `*fusion-doc*`, so stop/status/restart are unaffected in both autorestart and plain-nohup modes

### Verified — config conventions allowlist (issue #65)
- Workspace gate `python scripts/check-env.py`: 0 non-baseline findings for this repo (no ERROR / BASELINE-WARN lines). The 6 remaining `[legacy]` WARN lines reference `FUSION_MLX_API_KEY` / `FUSION_GATEWAY_ADMIN_KEY` — the Phase 2.2 alias-chain names, migration-period by design; closed as verified-no-change-required

## [1.0.12] — 2026-10-27

### Changed — shell host sync via vendored @fusion/web-sdk (issue #62, PR #63)
- **Vendored SDK**: `client/src/vendor/fusion-web-sdk.js` — ESM build of `@fusion/web-sdk` v0.1.2 from `dahai80/fusion-web-shell` tag v0.1.2 — replaces the hand-rolled postMessage bridge (PR #59). Heartbeat ping/pong, origin/source validation and request/response correlation are now SDK-internal
- **Theme**: `sdk.theme.subscribe()` is the source of truth (module-integration-notes §2); `theme.get()` one-off seed read. The SDK's background host pull covers the host's mount-time push being lost to `about:blank` (fusion-web-shell#77), so the hand-rolled initial pull is gone. First paint stays neutral; the first subscribe callback corrects it
- **Language**: host `lang` events flow through `sdk.i18n.subscribe()` (same channel as shell tab titles, fusion-web-shell#74) instead of a direct event listener
- `client/src/lib/shell-bridge.js` shrinks to wiring only; standalone mode unchanged (`initShellSync` still gated on `isEmbedded`, Settings controls keep driving the stores outside the shell)
- Verified with a same-origin iframe harness: theme pull + subscribe apply, lang apply, ping answered `pong`

## [1.0.11] — 2026-10-27

### Changed — dependency major upgrades (issue #55)
- **react-router-dom 6.28 → 7.18.4** (PR #56): `<BrowserRouter>` API compatible; client routes unchanged
- **@tiptap/* 2.x → 3.32.0** (PR #57): major bump across the editor stack (starter-kit, extensions, suggestion); dropped unused collab/yjs/lowlight deps; distinct `PluginKey` per Suggestion instance (slash commands, bilinks) — v3 crashes on shared keys; smoke fixups: `PUT /api/pages` 500 (authz `getPage` received `app` where `db` expected, 4 call sites in `server/controllers/page.js`) and client double `/api` prefix in 4 components. Eliminates all 43 moderate advisories in the tiptap 2.x / react-router 6.x chains; `npm audit --audit-level=high` clean

### Added — shell host theme/language sync (issue #58, PR #59)
- **`client/src/lib/shell-bridge.js`**: when embedded in fusion-web-shell, consumes host bridge events — `theme` → `useUIStore.setTheme`, `lang` → `useLangStore.setLang` — and answers heartbeat `ping` with `pong` (host SDK liveness detection now marks fusion-doc alive)
- **`client/src/stores/langStore.js`**: `zh`/`en` language store (persisted to `fusion-doc-lang`) + `t(zh, en)` helper + `useT()` hook; all user-visible strings across 19 components translated; Settings page gains real theme/language controls (standalone mode; embedded mode follows the host)
- **HomePage fix**: Fusion-MLX status read nonexistent `health.mlx` — now `health.checks.mlx.ok` (showed "disconnected" unconditionally)

### Fixed — deep links break client assets (issue #60, PR #61)
- **SPA fallback `<base>` injection**: the build uses relative base `./` (one bundle serves root + `/shell/` mount), so direct load / refresh of a nested route (`/page/<uuid>`) resolved `./assets` against `/page/` and MIME-crashed. The server now injects `<base href="/">` for nested paths and `<base href="/shell/<manifest-id>/">` for shell-proxy callers (detected via the gateway-injected Bearer service key, timing-safe compare). 5 new unit tests (suite 70/70)

## [1.0.10] — 2026-10-26

### Fixed — CI green again + dependency security (issue #53)
- **Client high-severity advisories cleared** (main had been red since 2026-10-24: the CI `audit` job's client `npm audit --audit-level=high --omit=dev` gate failed on advisories published after the v1.0.9 lockfile was cut). `npm audit fix` in `client/` (semver-compatible, lockfile-only): markdown-it 14.3.2 → 14.3.3 (quadratic-time DoS: GHSA-r7fv-28h4-cvq7 / GHSA-vfgh-jcmw-g37q / GHSA-gfr2-rv44-r23c / GHSA-253c-mchw-3w2r), prosemirror-view → 1.42.8 (XSS in paste handling: GHSA-c8x8-7fp4-3x9w). Client audit now exits 0 at the high gate; 43 moderate remain in the tiptap 2.x / react-router 6.x chains (no non-breaking fix, below the gate)
- **De-flaked config fail-closed test**: `tests/unit/test-identity-tenant.js` probe set `FUSION_DOC_LOCAL_AUTH = ''` (falsy), so the `.env` loader — which fills only unset variables — could leak a developer-local `.env`'s `FUSION_DOC_LOCAL_AUTH=1` into the spawned probe and skip the expected `process.exit(1)`. Probe now sets `'0'`, blocking the fill and evaluating false under `=== '1'`

## [1.0.9] — 2026-10-24

### Added — Union Web shell remote module registration (issue #51, PRD R-6)
- **Manifest self-registration**: on startup the server reads `client/manifest.json` (PRD §5.1 schema, id `fusion-doc`, category `infra`, devices `desktop`/`mobile-readonly`) and POSTs it to `fusion-gateway` `POST /api/v1/shell/manifests` (idempotent upsert, admin-key auth), then heartbeats on an interval. Fire-and-forget — gateway unreachable never blocks boot; only the `primary` instance role registers. Client: `server/integrations/fusion-gateway.js`, orchestration: `server/services/shell-register.js`
- **Shell service credential**: `FUSION_DOC_SHELL_API_KEY` env or auto-generated + persisted to `data/shell-api-key.json` (0600). The gateway `/shell/fusion-doc/` proxy strips the caller's session and injects this credential upstream (`middleware/auth.js` accepts it via `timingSafeEqual` as a `shell`-tenant `operator` principal; admin endpoints still require admin). Tenant/role configurable via `FUSION_DOC_SHELL_TENANT`/`FUSION_DOC_SHELL_ROLE`
- **Embedded dual-mode UI**: `?embedded=1` or mounting under `/shell/fusion-doc/` switches the client to embedded mode — sidebar/status-bar chrome hidden (R-8 ③), local login/setup gates skipped (session belongs to the shell host, R-8 ④), API base rebased to the shell proxy path, no token attached, no local logout redirect on 401. Router `basename` aligns to the mount path
- **Relative build base**: `base: './'` in `client/vite.config.js` — one bundle serves both root deployment and the `/shell/fusion-doc/` sub-path
- **Dev port migration**: client dev server moved `5173` (reserved port, forbidden for business use) → `11477`, registered in `architecture/port-registry.yaml` as `fusion-doc-web-dev`; Union Web dev HMR via `FUSION_DEV_MODULES=fusion-doc:11477`
- **Docs**: README (EN/CN) Union Web integration section
- **Tests**: `tests/unit/test-shell-register.js` — 10 cases (service-key env priority / generation + config write-back / re-read stability, registration body assembly with package.json version authority, manifest contains no secrets, auth middleware shell-credential acceptance in both identity and local-auth modes, wrong/short credential fall-through, branch inert without config)

> Note: the issue requested "Module Federation remoteEntry.js" dual-mode build, but the PRD (§5.2 "零构建耦合，无 Federation 配置") mandates the iframe mechanism with zero build coupling — implemented per PRD. See PR description for the conflict resolution.

## [1.0.8] — 2026-09-06

### Fixed — Seed plaintext password hardening (issue #48)
- **`verifyPassword` rejects non-hash storage**: the legacy HMAC-SHA256 fallback branch parsed any stored value with `split(':')`, so a plaintext seed (e.g. `admin123`, no colon) produced `salt=undefined` and threw / mis-evaluated. Now stored values must be either `scrypt:`-prefixed or a valid `salt:hash` pair (≥2 non-empty segments); everything else returns `false` with a warning. Plaintext seeds can no longer log in and no longer risk an uncaught throw
- **Login auto-upgrade now runs in JSON-store mode**: the plaintext→scrypt transparent upgrade was guarded by `&& this.db`, so legacy/seed hashes in JSON-file mode were never migrated. Removed the guard; JSON mode persists the upgraded hash back via `writeJSON('users', id, …)`. SQLite and JSON stores both upgrade now
- **Deleted local plaintext seed user files**: 9 runtime residue files under `data/db/json/users/` (untracked, `data/` gitignored) carried plaintext passwords (`admin123`/`test123`/etc.). Removed as defensive cleanup; no seed-creation code path exists, so first-run users are created through the existing `POST /api/auth/setup` flow (forces password ≥8 chars, local-auth gated)
- **Tests**: `tests/unit/test-auth-hardening.js` — 5 cases (scrypt round-trip, plaintext rejection, legacy HMAC compatibility, JSON-mode auto-upgrade persistence, plaintext seed login denial)

## [1.0.7] — 2026-09-03

### Added — Fusion-Identity tenant integration (issue #45)
- **Retired local JWT issuer + user registry**: `fusion-identity` (sibling service, `:11470`) is now the sole JWT issuer and tenant registry for the Fusion ecosystem. fusion-doc consumes rather than self-issuing
- **Auth middleware calls `/api/v1/auth/verify`**: `server/middleware/auth.js` verifies every Bearer token against fusion-identity (fail-closed — no default-tenant degradation). Local HS256 issuer + `users` table kept only behind explicit `FUSION_DOC_LOCAL_AUTH=1` (off by default)
- **Tenant-scoped context**: `X-Tenant-Id` header required on all non-public routes; JWT `tid` must match the header (`AUTH_TENANT_MISMATCH` on mismatch). `req.user.tid` injected into request context
- **Tenant-isolated data plane**: migration `018_tenant_isolation` adds `tenant_id` column to `workspaces`/`pages`/`books`/`chapters` (+ indexes); all list queries and create writes filter/bind by `tenant_id` from context. Cross-tenant access returns `404` (no existence leakage). Role mapped to 4 unified roles (`tenant_admin`/`operator`/`member`/`viewer`); admin gate accepts `tenant_admin`
- **WebSocket collab tenant gate**: `/ws/collab/:pageId` upgrade rejected without a verified `tid` (route already 410-closed as unreleased; gate hardens the future-enabled path)
- **AI token usage reporting**: chat/embeddings/RAG/copilot report token usage fire-and-forget to `POST /api/v1/tenants/{tid}/usage` (never blocks AI responses; skipped in local-auth mode)
- **Tests**: `tests/unit/test-identity-tenant.js` — 14 cases covering cross-tenant denial, missing `X-Tenant-Id` (`AUTH_TENANT_REQUIRED`), tid mismatch, fail-closed on verify error, role mapping, local-auth fallback, config fail-closed

### Fixed — Unified admin gate accepts `tenant_admin` (issue #45)
- **Scattered admin checks excluded `tenant_admin`**: `system`/`graph`/`rag-enhanced`/`user`/`metadata`/`comment`/`file` controllers had local `role === 'admin'` / `role !== 'admin'` gates that rejected the unified `tenant_admin` role, breaking tenant-admin access to backup/restore, user listing, comment/file ownership bypass, and graph/RAG page-visibility. Unified all admin gates to accept `tenant_admin` (shared `require-admin` middleware or inline `admin || tenant_admin`)
- **Graph/RAG page visibility now tenant-scoped**: `accessiblePageFilter`/`accessiblePageIdsFor` returned all pages for admin without `tenant_id` filtering; now scoped to the request tenant (red line 3 — data isolation)

### Fixed — Containerized delivery (issue #41)
- **Dockerfile build stage adds client deps**: `deploy/Dockerfile` build stage only installed root deps, missing `client/` vite (devDependencies), so `npm run build` could not build the client. Changed to install root + client deps stepwise before building
- **Native compile toolchain**: `node:20-slim` (linux/arm64) has no `better-sqlite3` prebuilt binary, requires `python3 make g++` source compile. Toolchain installed only in the build stage; runtime stage copies the compiled `node_modules` (no toolchain, slim image)
- **`node_modules` slimming**: removed native build intermediates (`obj/`/`obj.target/`/`sqlite3.a`/`test_extension.node`/`*.gyp`) + install-time tools (`prebuild-install`/`node-gyp`); runtime keeps only `better_sqlite3.node` (~2MB) + runtime deps
- **Added `.dockerignore`**: prevents `COPY . .` from copying `node_modules`/`data/`/`.env`/`.git`/`.venv`/stale build output into image layers (prevents secret leakage + shrinks build context)
- **`FUSION_MLX_URL` container addressing**: container reaches host MLX via `http://host.docker.internal:11434` (+ `--add-host=host.docker.internal:host-gateway`), noted in README

## [1.0.6-rc.1] — 2026-08-31

> Release Candidate. Fixes three architecture ceilings blocking enterprise commercial use: multi-instance horizontal scaling / large-scale knowledge base / bare exposure (no built-in TLS). Final validation window before GA.

### Added — Architecture ceilings continued
- **Built-in TLS (bare exposure)**: native Node `tls`/`https` implements built-in HTTPS (zero external deps), no longer hard-depends on a reverse proxy.
  - Three-state config: set both `FUSION_DOC_TLS_CERT`+`FUSION_DOC_TLS_KEY` to enable HTTPS; both empty -> HTTP; setting only one fails visibly on startup (`process.exit(1)`), never silently degrades
  - `FUSION_DOC_TLS_REDIRECT=1` (default) enables `:11448` (`FUSION_DOC_HTTP_PORT`) HTTP->HTTPS 301 redirect; `FUSION_DOC_TLS_CA` optional mTLS client-cert validation
  - Enforces `minVersion=TLSv1.2`, `honorCipherOrder=true`, HSTS header; missing/unreadable cert/key files reject startup
- **Multi-instance horizontal scaling (same-machine multi-process)**: SQLite WAL multi-process concurrency model, resolves single-instance write bottleneck.
  - `busy_timeout=10000` set before `journal_mode=WAL`; `BEGIN IMMEDIATE` acquires write lock to serialize write transactions
  - Migration lock `_acquireMigrateLock` + `busy_retry` (60 retries, Atomics.wait 200ms); on concurrent multi-process startup only one runs migrations, the rest queue on BUSY; `SAVEPOINT` per-migration rollback, no half schema left
  - `FUSION_DOC_ROLE=primary|replica` role gating: primary owns single-instance duties (E8 sweep + auto backup), replica only serves requests, prevents duplicate execution/thundering herd across processes; defaults to primary (single-instance backward compatible)
- **Large-scale knowledge base (sqlite-vec ANN)**: `vec0` virtual table approximate nearest-neighbor search, resolves vector linear-scan scale ceiling.
  - `rag_chunks.id` is TEXT, `vec0` accepts only integer rowid -> two-table bridge `rag_chunks_vec` (vec0 auto-increment rowid) + `rag_vec_map` (`vec_rowid<->chunk_id`)
  - `worker_threads` offloads vector scan; `AI_EMBEDDING_DIM` (default 384 = bge-small-en-v1.5) controls dimension; `KNN_OVERSAMPLE=4` ensures full results after permission filtering
  - Extension load failure (no `vec0.so/.dylib`) degrades back to linear scan, zero regression, does not block startup

### Changed
- `sqlite-vec@0.1.9` + `better-sqlite3@12.11.1` added to dependencies (sqlite-vec resolves platform `vec0.{so,dylib,dll}` via optionalDependencies, loaded via `db.loadExtension`)
- `scripts/setup.sh` `.env` template adds TLS / role / dimension / backup-cycle config entries (commented by default)
- `README.md` adds three architecture-fix sections (built-in TLS / multi-instance horizontal scaling / large-scale knowledge base)

### Tests
- Added 14 behavioral tests (36 all green): TLS three-state + half-config fail visibly (5), vec degradation + KNN logic + two-table mapping (4), migration-lock idempotency + SAVEPOINT rollback + busy_retry + role gating (5)

## [1.0.5] — 2026-08-07

### Added — Commercial-grade security hardening
- **Password hash upgrade**: scrypt slow hash (N=2^15, r=8, p=1), replaces HMAC-SHA256 which is easy to offline-crack; existing legacy hashes auto-upgrade transparently on login
- **Rate-limit middleware wiring**: `/api/auth/*` 10/min, other API 120/min, prevents auth brute-force and abuse
- **Production JWT fail-fast**: `NODE_ENV=production` missing `JWT_SECRET` rejects startup (exit 1)
- **Default bind 127.0.0.1**: production defaults to localhost-only listen; explicit `FUSION_DOC_HOST=0.0.0.0` required to expose (with warning)
- **Data backup mechanism**: online hot backup (WAL-consistent snapshot) + `POST /api/system/backup`, `GET /api/system/backups` (admin) + `scripts/backup.sh` (cron scheduled, retention cleanup)
- **CI security audit gate**: `npm audit --audit-level=high --omit=dev` added to CI; high/critical vuln fails
- **Security docs**: `SECURITY.md` vulnerability disclosure process + production deployment checklist + reverse-proxy TLS example
- **Changelog**: `CHANGELOG.md`

### Fixed
- Version reporting unified: banner / `/api/health` / `/api/branding` / `X-Fusion-Doc` header now read `package.json`, eliminating hardcoded `1.0.0` (PR #32)

## [1.0.4] — 2026-08-07

### Changed
- `FUSION_MLX_URL` default back to 11432 (via fusion-gateway unified networking plan B; env can override back to direct 11434) (#28/#30)
- Root-dir background detach start script `start.sh` (fusion-studio UpstreamServiceManager auto-launch) (#31)

## [1.0.3] — 2026-08-06

### Changed
- `FUSION_MLX_URL` default 11432->11434 (plan A direct connect) (#25/#26)
- `FUSION_MLX_API_KEY` de-literalized + fail-visible guard at call time (§2.2)

## [1.0.2] — 2026-08-05

## [1.0.1] — 2026-08-04

### Added
- Security hardening + port migration (#6) + License -> Apache-2.0
