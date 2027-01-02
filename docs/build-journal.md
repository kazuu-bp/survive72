# Survive72 Build Journal

Development log for the **AWS Amplify Your Ideas** competition (`#social-good`). No secrets or personal information are recorded here.

---

## 2026-12-29

### [decision] Project Concept, Persona, and Repository Initialized
- **What happened**: Decided to build **Survive72**, a playable 72-hour household disaster survival rehearsal game (`#social-good`) focused on a realistic mid-winter major earthquake scenario for a family with a 4-year-old and a 1-year-old living in a detached house (shelter-in-place focus). Created dedicated public MIT repository `kazuu-bp/survive72`.
- **Decision / Rationale**: Rejected generic checklists, multi-widget family portals, and quiz games because they fail to differentiate on *Technical Innovation & Originality*. Turning real household survival constraints into a deterministic 6-turn resource simulation—where winning generates a real RLS-protected buddy-share link and printable offline card—connects gameplay directly to real-world disaster resilience.
- **Related commit**: Initial setup (pending commit)

### [architecture] Zero-PII Local Shelter Lookup via Amazon Bedrock AgentCore Web Search
- **What happened**: Decided to enrich the survival rehearsal and emergency card with real local shelters and municipal disaster info using **Amazon Bedrock AgentCore Web Search** (5,000 free queries/month), while raising a critical privacy question: should a public hackathon app store home street addresses?
- **Decision / Rationale**: Adopted a **3-layer Zero-PII architecture**: (1) accept only coarse postal code / municipality inputs and strip/reject street-level patterns on the client before sending anything to AWS (preventing PII even in CloudWatch Logs), (2) cache anonymized public area shelter results in Postgres with a TTL to cut latency and cost to near \$0, and (3) merge any sensitive family notes (phone numbers, street address, allergies) exclusively in-browser memory when printing the offline refrigerator card (zero bytes sent to server).
- **Related commit**: Initial setup (pending commit)

### [evidence] Installed AWS CLI v2.44.9, Node.js v24.24.0, and Official `aws-amplify` Skill (v3)
- **What happened**: Installed AWS CLI `aws-cli/2.44.9` and Node.js `v24.24.0`, then ran `aws agent-toolkit add-skill --skill-name aws-amplify` and verified with `aws agent-toolkit list-installed-skills`.
- **Output summary**: `Installed aws-amplify (v3) to Gemini CLI — ~/.agents/skills/.` (`~/.agents/skills/aws-amplify/SKILL.md`). Verified Docker daemon (`29.10.0`) is running locally for `aws amplifygen3 local run` and `local db lint`.
- **Decision / Rationale**: Read official Amplify Gen 3 references (`integration-aws.md`, `integration-custom.md`, `backend-auth-grants-rls.md`, `backend-auth-policies.md`, `core-git.md`) before drafting the schema and architecture so migrations, RLS policies, and Git-connected CI/CD strictly follow Gen 3 best practices.

### [architecture] Finalized Step 2 Spec: 3 Screens, 4 RLS Tables, AgentCore Web Search (`InvokeWebSearch`)
- **What happened**: Designed `docs/spec.md` and `docs/non-functional.md` for **Survive72** (detached house, 4yo + 1yo, mid-winter earthquake, 6-turn deterministic survival engine, Zero-PII area shelter lookup, RLS buddy-share RPC, and browser-local printable refrigerator card).
- **Key Amplify Gen 3 design choices**:
  - Kept `public.household_plans` strictly owner-only (no `anon` grant) and exposed buddy sharing exclusively through a minimal `SECURITY DEFINER` RPC `public.get_buddy_plan(p_token uuid)` (`set search_path = ''`) returning only public shelter & buddy role columns.
  - Selected **AgentCore Web Search API (`InvokeWebSearch`, `web-search.v1`)** — 5,000 free queries/month, Tokyo region supported, no Gateway needed — paired with Bedrock Nova Lite (`maxTokens: 1024`), Postgres 7-day area caching, and server-side rate limiting.
  - Adopted Pattern A CI/CD: GitHub Actions for CI + Amplify Gen 3 Git integration for preview/production CD.

### [decision] Finalized Pre-Implementation Spec: Concise Low-Text UI, 3-Table MVP, Bedrock Tool-Use Loop & Basic Plan Pause Notes
- **What happened**: Separated `docs/idea.md` (English) and `docs/idea.ja.md` (Japanese), finalized MVP vs. MVP2+ scope, and updated `spec(.ja).md` and `non-functional(.ja).md` ahead of handing off implementation to a new session.
- **Decisions / Rationale**:
  - **Concise, low-text UI**: Explicitly required minimal on-screen copy (icons, short labels, numeric badges, 1-line cues; collapse secondary details/citations by default) to avoid text-heavy screens on mobile and during Gate 1 judging.
  - **In-app Bedrock Converse Tool-Use loop (`maxTokens: 1024`, max 3 iterations / 4 `InvokeWebSearch` queries)** inside `app/api/area-lookup/route.ts` instead of AgentCore Runtime for MVP (avoids ARM64 container, ECR, endpoint, and vCPU/GB-hour overhead). AgentCore Harness remains an optional MVP2+ upgrade.
  - **Lean MVP scope (3 Postgres tables + 1 RPC)**: Fixed household profile (Detached House, Mid-Winter, 2 Adults, 4yo & 1yo, Family Car: Yes); deferred both editable household composition and shared per-postal-code shelter DB caching (`area_shelter_cache`) to **MVP2+**. MVP relies on browser session state + server-side rate limiting (`api_rate_limits`) + built-in offline presets.
  - **Amplify Basic plan pause vs sleep clarification**: Periodic Data API reads are **not** a contest rule—they are an operational safeguard (every 3–5 days, avoiding <5 min polling to protect 100 BCU-hours/month) against Basic's 7-day idle `PAUSED` state (unlike the 5-minute sleep, which auto-wakes in seconds, a 7-day pause requires `aws amplifygen3 backend resume`).

### [evidence] Installed Node.js v24.24.0, AWS CLI v2.44.10, and Vendored `aws-amplify` Skill (v3) in Repository
- **What happened**: Configured the cloud build VM with Node.js `v24.24.0` (npm `11.21.3`) via nvm (linked at `/opt/nvm/current`), installed AWS CLI `aws-cli/2.44.10` user-locally (linked at `/opt/nvm/current/bin/aws`), installed the official Amplify skill via `aws agent-toolkit add-skill --skill-name aws-amplify --agent gemini-cli --region us-east-1`, verified with `aws agent-toolkit list-installed-skills`, and copied the complete skill directory into `.agents/skills/aws-amplify/` inside the repository.
- **Output summary**: `Installed aws-amplify (v3) to Gemini CLI — ~/.agents/skills/.` (`version: 3` confirmed in `.agents/skills/aws-amplify/SKILL.md`). Confirmed `aws amplifygen3` subcommands (`local`, `create`, `deploy`, `integration`, etc.) are available and Docker daemon (`docker ps`) is running for local backend development and DB linting.
- **Decision / Rationale**: Vendoring `.agents/skills/aws-amplify/` alongside `.agents/skills/build-journal/` ensures reproducible skill-guided Amplify Gen 3 development across environments and sessions.

### [architecture] Implemented Full Survive72 MVP (Next.js 16, 3-Table Postgres 17 RLS + RPC, Bedrock/AgentCore Area Lookup)
- **What happened**: Built the complete MVP on branch `feat/mvp`:
  - **Amplify Gen 3 & DB**: `amplify.jsonc` (strict JSONC, no trailing commas) and `migrations/20261229223128_create_survive72_core_tables_and_buddy_rpc.sql` creating `public.household_plans` (owner-only, zero `anon` grant), `public.simulation_runs` (owner rows + expiring `anon` guest rows), `public.api_rate_limits` (RLS enabled, zero client grants), and `public.get_buddy_plan(p_token uuid)` (`SECURITY DEFINER`, `set search_path = ''`, minimal public buddy columns only).
  - **AI & Web Search API (`src/app/api/area-lookup/route.ts`)**: Server-side Bedrock Converse tool-use loop (`maxTokens: 1024`, capped at max 3 iterations / 4 `InvokeWebSearch` queries) calling `bedrock-agentcore` `InvokeWebSearchCommand` (`web-search.v1`) with daily hashed-IP rate limiting and fast offline preset fallback (gated on explicit AWS credentials to prevent IMDS hangs in local Docker/CI).
  - **3-Layer Zero-PII & Bilingual UI**: Client + server sanitization (`src/lib/piiGuard.ts`), concise low-text EN (default) / JA UI across `/`, `/play`, `/plan`, `/share/[token]`, status-linked survival gauges, and `@media print` 1-page refrigerator card whose memos stay strictly in browser React state.
  - **Onboarding & CI**: Added idempotent `scripts/setup-dev-env.sh`, `AGENTS.md`, `.github/workflows/ci.yml`, `scripts/verify-rls.mjs`, `tests/e2e/guest-flow.spec.ts`, and updated `README.md`.

### [aha] Automated Tests Caught Two Real Edge Cases Before Deployment
- **What happened**:
  1. Unit testing `src/lib/piiGuard.ts` caught that Japanese phone number `090-1234-5678` matched the JP postal regex (`\d{3}-?\d{4}`) before `PHONE_RE` ran, leaving `090-1234` in the sanitized string. Fixed by stripping emails and phone numbers **before** extracting postal/ZIP codes.
  2. `scripts/setup-dev-env.sh` re-downloaded AWS CLI under `set -o pipefail` because `aws amplifygen3` exits non-zero when printing its subcommand list (`Valid choices:`). Fixed by capturing output with `|| true` before grepping.
  3. Next.js 16 ESLint (`react-hooks/set-state-in-effect`) flagged synchronous state sync in `/play` and `Survive72Provider`. Resolved by deriving `activeSim` directly and moving storage/session hydration into async callbacks.

### [evidence] Local Docker RLS Lint, 2-User RLS Suite, Playwright E2E, and Amplify Adapter Build All Passed
- **Unit & static checks**: `npm run typecheck` (0 errors), `npm run lint` (0 errors/warnings), `npm run test` (16/16 Vitest tests passed, including exhaustive DFS proving 0% Starter Deck survival across all reachable choice permutations and Full Deck Rank S).
- **Local Amplify Gen 3 (`1.2.1`) & Postgres 17**: Applied 1 migration cleanly; `aws amplifygen3 local db lint --level info --fail-on error` exited `0` (only the intentional `no_api_grant` warning / `rls_enabled_no_policy` info on `public.api_rate_limits`); `relrowsecurity = t` on all 3 `public` tables; CORS preflight returned `access-control-allow-origin: http://localhost:3000`.
- **Automated RLS (`npm run test:rls`)**: All 8/8 assertions passed (User A owner CRUD, User B isolation + `WRITE_CONFLICT` on spoofed `owner_id`, `anon` `42501` on `household_plans`, `get_buddy_plan` exposes zero private columns, revoke immediately hides row, `api_rate_limits` denies `anon`/`authenticated` `42501` while allowing `service_role`, `simulation_runs` guest/owner isolation). All temporary test users deleted afterwards.
- **Playwright E2E (`npm run test:e2e`)**: 2/2 passed (12.8s) — Guest flow (EN/JA toggle → PII strip → Starter Hour 36 failure → Fix → Rank S → **0 network requests** fired while filling local printable card fields) and Auth + RLS Buddy Share/Revoke flow (private notes absent in unauthenticated context; revoked link shows unavailable). Temporary E2E test user and guest rows deleted.
- **Production Adapter Build**: `npm run build` and `npx @aws-amplifygen3/adapter-nextjs` completed cleanly for Next.js `16.5.3`, generating `.amplify/deployment-manifest.json` (gitignored).

---

## 2026-12-30

### [evidence] First Cloud `preview` Deployment (`ap-northeast-1`), Cloud `db lint`, and Cloud 8/8 RLS Check Passed
- **What happened**: Deployed `feat/mvp` to AWS Amplify Gen 3 `preview` using short-lived `aws login` credentials in Tokyo (`ap-northeast-1`) with `aws amplifygen3 deploy --logs`.
- **Output summary**:
  - App `survive72` and its managed PostgreSQL 17 backend were provisioned (`source-upload` branch), migration `20261229223128_create_survive72_core_tables_and_buddy_rpc` applied cleanly in 23s, Next.js `16.5.3` built via `@aws-amplifygen3/adapter-nextjs` in 19s, and deployment `v6i0c6wnku` succeeded in **56s total** (`https://preview-7mot--survive72.amplify.app`, backend `/health` HTTP 200, site HTTP 200).
  - `aws amplifygen3 db lint --env preview --level info --fail-on error` exited `0` (only the 2 intentional `public.api_rate_limits` findings: `no_api_grant` warning and `rls_enabled_no_policy` info).
  - `npm run test:rls` against the deployed `preview` Data API passed **8/8 assertions** (`household_plans` owner isolation & `anon` `42501`, `get_buddy_plan` public-only RPC + revocation, `api_rate_limits` `42501` for clients / allowed for `service_role`, `simulation_runs` guest/owner isolation).

### [aha] Cloud `verify-rls.mjs` Cleanup Hint & macOS Node 22.12+ Setup Ergonomics
- **What happened**:
  1. When running `scripts/verify-rls.mjs` against the deployed `preview` endpoint, the cleanup reminder printed `aws amplifygen3 local backend user delete ...`, which fails when no `amplify.local.json` exists. Updated `scripts/verify-rls.mjs` to inspect `AMPLIFY_BACKEND_URL`'s hostname and print `local backend user delete` for loopback hosts vs `backend user delete --env <AMPLIFY_ENV|preview>` for deployed endpoints.
  2. `scripts/setup-dev-env.sh` exited early on macOS when Node `v22.22.3` was installed without `nvm`. Updated it to warn (with `fnm`/`mise`/`volta` hints) and continue on Node `>= 22.12.0` since `@aws-amplifygen3/backend-client-js` supports Node 22.12+ locally and Amplify Gen 3 cloud builds run Node 24 automatically.

### [problem] Japanese Postal Code Lookups Missed Official Municipal Disaster Pages
- **What happened**: Real-world postal code searches (e.g., Chofu `182-0011` / `182-0012` / `182-0013` / `182-0017`) frequently failed to surface official municipal shelter lists, emergency water stations, and hazard maps.
- **Root causes found**:
  1. Raw postal codes were sent straight to Bedrock/AgentCore, even though Japanese municipal pages list municipality and town names (`調布市`, `深大寺北町`), never postal codes.
  2. `src/lib/piiGuard.ts` replaced Katakana prolonged mark `ー` globally with `-`, corrupting terms like `給水ステーション` and `ハザードマップ`, and `areaLookupAgent.ts` ran LLM queries through the 64-char `sanitizeAreaInput` guard (stripping `1月` and truncating queries).
  3. English-only prompts encouraged English queries against Japanese `.lg.jp` sites, 380-char snippet truncation cut off shelter tables before facility entries appeared, and results were neither ranked toward official domains nor rescued when spam directories dominated.

### [architecture] Deterministic Postal Resolution, Focused Snippets & Official-Source Ranking
- **Changes implemented**:
  - Updated `src/lib/piiGuard.ts` to normalize `ー` only when adjacent to digits and added `sanitizeSearchQuery` (strips emails/phones/street-lot patterns while preserving Katakana `ー`, `1月`, and up to 200 chars).
  - Added `src/lib/postalResolver.ts` (zero extra deps, 2s timeout, in-memory TTL cache, disabled in offline/test envs unless injected): resolves JP postal codes via `jp-postal-code-api` -> `zipcloud` fallback (and US ZIPs via Zippopotam), derives town roots (`深大寺北町` -> `深大寺`), supplies a 47-prefecture JMA January low baseline, and maps prefectural disaster portals (`東京都防災マップ`, etc.).
  - Upgraded `src/lib/areaPresets.ts` with verified official Chofu/Tokyo URLs (`p013113`, `p013116`, `p013107`, `p013022`, `p013021`, `map.bosai.metro.tokyo.lg.jp`), Jindaiji presets (`182-0011`–`182-0017`), and `resolvedPostal`-aware fallback while keeping `182-0026` as `Chofu Daiichi Elem. School` for E2E compatibility.
  - Upgraded `src/lib/areaLookupAgent.ts` while preserving all cost guardrails (`maxTokens: 1024`, max 3 tool rounds, max 4 `InvokeWebSearch` calls): Japanese prompts excluding postal codes from disaster queries, `maxResults: 8`, concurrent tool execution, official-domain scoring (`isOfficialDomain` / `scoreSearchResult`), multi-window `extractFocusedSnippet` (900 chars capturing text before town matches), JP official-source rescue search within budget, placeholder rejection (`不明` / `N/A`), and up to 6 verbatim official citations.
  - Added hover `title` attributes to truncated labels in `src/app/page.tsx` and expanded Vitest suites (`piiGuard`, `postalResolver`, `areaLookupAgent`).
  - Added zero-API-key, Zero-PII Google Maps search links (`src/lib/mapsLink.ts`, `buildGoogleMapsSearchUrl`) for evacuation shelters and emergency water stations on `/`, `/plan` (`no-print` so printed cards stay clean), and `/share/[token]` with unit tests (`mapsLink.test.ts`).

### [decision] Elevated Disaster Realism with 4 Official JP/US Government Scenarios
- **What happened**: Integrated the user-compiled official government summaries covering the **Nankai Trough Megaquake (Cabinet Office of Japan, Mar 31, 2025 max-class estimate)** and the **3 US major earthquake scenarios** (**Cascadia Subduction Zone M8.7–9.2**, **San Andreas Fault M7.8 ShakeOut**, and **New Madrid Seismic Zone M7.7**).
- **Decisions / Architecture**:
  - Kept the concise, low-text 6-turn (72h) experience with 1–2h timeline beats while adding auto-detected + manually switchable official scenarios (`src/lib/disasterScenarios.ts`), regional Nankai tsunami bands (`pacific_extreme`, `pacific_major`, `bay_inland`, `distant_national`), and scenario-specific turn hazard modifiers (`src/lib/simulation.ts`, mild-winter adjustment for `winterLowC >= 8`).
  - Expanded quick-select presets to 7 representative areas (`182-0026` Chofu, `530-0001` Osaka, `420-0853` Shizuoka, `060-0001` Sapporo, `98109` Seattle, `90012` Los Angeles, `38103` Memphis) and added prefectural bousai portals (`22`, `24`, `30`, `36`, `39`) + US state January winter lows without altering DB schema or `ResolvedPostalArea` contract.
  - Added collapsible `<details>` official figures & government citations on `/`, scenario-specific 37-beat timelines (tsunami alerts only for subduction zones, none for inland faults), official context notes on failure/victory cards in `/play`, and post-72h scaling cues (`3–7d+` / `2 Weeks Ready`) on `/plan` and the printable refrigerator card (still 0 bytes sent to server).
  - Refactored `/play` to replace the 3×5 per-choice mini-gauge forecast grids with a single shared animated gauge component (`src/components/SurvivalGauges.tsx`) using persistent 2-layer bars (`transition-[width,background-color] duration-300 ease-out`) and a radio-select + confirm flow (`#confirm-choice-btn`) so choosing or hovering any option dynamically animates projected drops/gains in one place (including locked options as "if equipped").
  - **Related commit**: `1622d5b` (PR #4 `feat/disaster-scenarios-and-shared-gauge`)

### [aha] Fixed Apparent Gauge Recovery During Beats & Added Home vs. Shelter Branching
- **What happened**:
  1. Right after confirming a choice on `/play`, clearing the preview (`after = null`) while passing `displayGauges` caused the solid front bar to spring back up from the previewed end-of-turn value to the first interpolated beat before slowly dropping again — visually reading as a brief recovery.
  2. Evacuating to `{shelter}` on Turn 1 or Turn 2 previously left subsequent turns showing detached-home shelter-in-place prompts.
- **Decision / Resolution**:
  - Exported pure `computeGaugeBarGeometry` in `src/components/SurvivalGauges.tsx` and passed `transitionTarget={transition ? transition.nextState.gauges : null}` so during drop beats `frontWidth` stays anchored at the previewed end value while the amber/red loss band (`backWidth`) drains monotonically from `start -> target`.
  - Added `location: "home" | "shelter"` tracking (`nextLocation` on choices, `SHELTER_TURN_SCENARIOS` for Turns 2–5, bilingual `shelterTurn` copy, `#play-location-badge`, and move/return chips) so evacuating to a shelter branches subsequent choices and allows returning home on Turn 2 or Turn 5. Updated exhaustive DFS across BOTH branches (0% Starter survival) and verified monotonic bar geometry via unit tests.
  - **Related commit**: `cc09166` (PR #4 `feat/disaster-scenarios-and-shared-gauge`)

### [decision] PR #4 Product Brushup: 4 Physical Gauges, Guest RLS Demo, Localization & UX Polish
- **What happened**: Executed the review brushup plan on PR #4 without mutating cloud production resources or PR description text.
- **Key changes**:
  - **4-gauge physics & contradiction fixes (`src/lib/simulation.ts`, `src/lib/disasterScenarios.ts`, `src/components/SurvivalGauges.tsx`)**: Removed `calm` gauge in favor of the 4 physical pillars (`warmth`, `water`, `sanitation`, `power`), shifting toddler reactions to event copy, `kids_comfort` resource-waste reduction, and outcome family status notes. Added explicit numeric delta display (`val → target (Δ)`) and multi-gauge `Depleted` badges across choice cards and confirm CTA. Fixed T1-C copy/load (power bank USB warmer/lights), T3-C sanitation advantage vs T3-B, T5-B CO/fuel/DVT warnings, T5-C power inversion, and T6-B food/water inversion. Added practical 1-line safety memos to Choice A (zero penalty).
  - **Guest RLS Buddy Demo (`src/components/BuddyDemoModal.tsx`, `src/app/plan/page.tsx`)**: Added a native `<dialog>` read-only preview accessible to unauthenticated judges demonstrating the exact public-only fields of `get_buddy_plan()` alongside redacted private notes, account IDs, and 0-byte local fridge card memos.
  - **Localization, citations & lookup resilience (`src/lib/i18n.ts`, `src/lib/areaPresets.ts`, `src/lib/postalResolver.ts`, `src/lib/areaLookupAgent.ts`, `src/app/api/area-lookup/route.ts`, `src/app/page.tsx`)**: Eliminated mixed EN/JA citation titles, raw URLs in fridge card / share view, English default leaks (`buddyRole`, `~min`), and generic facility outputs (`isGenericFacilityLabel`). Added instant preset switching with abortable background refresh, `queryDraft` input sync, `postalNotFound` notice, wrapping shelter/water names, focused family profile note, auto-advance toggle clarity, Result -> `/plan` item impact tips, and compact `<Footer />` with disclaimer, Zero-PII summary, GitHub, and MIT license links.
  - **Related commit**: Pending commit on PR #4 (`feat/disaster-scenarios-and-shared-gauge`)

### 2026-12-31 — Country-Scoped Disaster Scenarios & Location-Aware Shelter Consistency (`decision`)
- **What happened**: Refined PR #4 based on review feedback: (1) Japanese addresses previously allowed manually switching to US earthquake scenarios (and vice versa), and non-preset US cities could fall back to Tokyo Bay / Nankai Trough; (2) after choosing to evacuate to a shelter on `/play`, 1–2h timeline beats, phase headers, and failure cause text still referenced home-only situations (e.g., `戸建ての床が急冷`, `家庭内の水洗トイレ`, `Unheated house`, indoor/car heater CO warnings).
- **Decision / Resolution**:
  - Added `AreaCountry = "JP" | "US"` and optional `country` on `AreaLookupResult`, grouped scenario IDs into `JP_DISASTER_SCENARIO_IDS` (`["nankai_trough"]`) and `US_DISASTER_SCENARIO_IDS` (`["cascadia_csz", "san_andreas_shakeout", "new_madrid_nmsz"]`), expanded US city/state/country inference in `inferAreaDisasterProfile` (short-circuiting resolved JP postal codes and checking Washington, D.C. before Washington state), enforced country clamping in `getEffectiveScenarioId` and `Survive72Provider`, and filtered the setup selector buttons to `allowedScenarioIds` with a region label (`Japan` / `US`).
  - Added `"shelter"` to `TimelineCategory`, added `SHELTER_TIMELINE_OVERRIDES` for Turns 1–5 across all 4 scenarios, updated `getTurnTimelineBeats(turnIndex, scenarioId, location)` to pass `next.location` immediately upon confirming a move, updated `#play-location-badge` to reflect `displayLocation` during transitions, added `shelterPhase` and `shelterCause` in EN/JA i18n, and clarified `shelterTurn[2].choiceC` / `shelterTurn[5].prompt`.
  - No secrets, tokens, or PII added. No DB schema changes.
  - **Related commit**: Pending commit on PR #4 (`feat/disaster-scenarios-and-shared-gauge`)

### 2026-12-31 — Wording & UX Review Pass (10 Comments) (`decision`)
- **What happened**: Applied 10 review comments from the standalone copy review HTML: removed `gameBadge`, removed `deckCountLabel` / `X/Y` counters from `/` and `/play`, removed `kids_comfort` (`子どもの安心セット`) from the deck (now 7 cards), grounded `profileFocusNote` in overlapping constraints instead of unsupported mortality claims, shortened `shelterTurn[2].prompt`, moved numeric scores inline with gauge labels in `SurvivalGauges`, and replaced `Zero-PII` / `0B` / `送信 0B` jargon with plain browser-only non-transmission wording across EN and JA.
- **Decision / Resolution**:
  - Re-mapped Home & Shelter Turn 6 Choice A to `neighbor_buddy` (verified all 13 valid preset × scenario pairs clear at RANK S `min >= 50`, Starter Deck DFS remains 0% survival, and Chofu shelter run stays below home in warmth/power).
  - Wrapped `effectiveWinningDeck` on `/plan` with `normalizeDeckIds(...)` so legacy `sessionStorage` runs containing `kids_comfort` remain safe.
  - Switched victory `familyNote` from `homeWithComfort` / `homeWithoutComfort` to `homeStrong` / `homeTight` driven by `rank === "S"`.
  - **Related commit**: Pending commit on PR #4 (`feat/disaster-scenarios-and-shared-gauge`)

### 2026-12-31 — Auto-Advance Pacing, Footer Cleanup & Browser-Only Reunion Spot (`decision`)
- **What happened**: Applied 3 follow-up UX refinements requested during PR #4 review: (1) auto-advance previously ran at `160ms` per beat (too fast to read headlines), (2) the setup supplies deck footer still rendered a checked count fraction (`3/7`), and (3) the printable refrigerator card needed an input for the family reunion spot when separated.
- **Decision / Resolution**:
  - Exported `AUTO_ADVANCE_BEAT_MS = 1500` in `src/lib/timelineEvents.ts`, wired it into `src/app/play/page.tsx`, and updated EN/JA `fastForwardHint` strings.
  - Removed `{currentDeckIds.length}/{DECK_CARDS.length}` from the supplies deck footer on `src/app/page.tsx`.
  - Added browser-only `localMeetingPlace` state (`0` bytes sent to server, excluded from `savePlan`, Postgres, and Buddy Share) in `src/app/plan/page.tsx` with a balanced `sm:grid-cols-2` 2×2 input grid and `break-words` wrapping on the printable card.
  - Updated `src/lib/__tests__/timelineEvents.test.ts`, `tests/e2e/guest-flow.spec.ts`, `docs/spec.md`, and `docs/spec.ja.md`.
  - **Related commit**: Pending commit on PR #4 (`feat/disaster-scenarios-and-shared-gauge`)

### 2026-12-31 — Search Loading Overlay, Clear Rate-Limit Sign-In Guidance & Preset Selection (`decision`)
- **What happened**: Addressed 3 setup-screen UX issues from PR #4 review: (1) area search gave weak visual feedback on the shelter/scenario boxes while running, (2) rate-limit notices were terse one-liners that did not clearly explain limits or offer sign-in, and (3) unconfirmed areas showed "offline estimate" / "概算検索" fallback text instead of asking the user to pick a preset.
- **Decision / Resolution**:
  - **Loading state (`src/app/globals.css`, `src/app/page.tsx`)**: Added an accessible native indeterminate `<progress class="loading-spinner">` ring (respecting `prefers-reduced-motion` and `forced-colors`, with `mask-image` fallback for browsers without `background-clip: border-area`, following Modern Web Guidance). During foreground search, `#area-summary` and `#scenario-selector-box` transition to `opacity-45 grayscale` with `aria-busy` and `inert`, and `#area-loading-overlay` displays the spinner and status text; background refreshes and `#area-lookup-btn` show spinning `Loader2` icons.
  - **Explicit rate-limit guidance (`src/app/page.tsx`, `src/lib/i18n.ts`)**: Replaced the single-line quota text with `#rate-limit-notice` (`role="alert"`) detailing `guest` (10/device, 30 global/day with `#rate-limit-signin-btn` opening `openAuthModal`), `user` (30/day, UTC 00:00 / JST 09:00 reset), and `global` limits, plus a preset hint. Derived `effectiveRateLimitNotice` during render so signing in immediately clears guest notices without `setState-in-effect`.
  - **No forced offline estimates (`src/lib/types.ts`, `src/lib/areaPresets.ts`, `src/lib/areaLookupAgent.ts`, `src/app/api/area-lookup/route.ts`, `src/components/Survive72Provider.tsx`)**: Added `isEstimate?: boolean` on `AreaLookupResult` (set on generic fallback branches and live results whose shelter fell back to generic text), stripped "offline estimate"/"オフライン推定"/"coarse area lookup"/"概算検索" labels, returned `needsPresetSelection: true` without `area` for unconfirmed lookups (and rate-limited non-preset lookups), filtered stale cached estimates on `sessionStorage` hydration, and rendered `#preset-select-notice` with highlighted `#preset-area-group` buttons.
  - Added unit tests in `src/lib/__tests__/disasterScenarios.test.ts`, `src/lib/__tests__/areaLookupAgent.test.ts`, and `src/app/api/area-lookup/route.test.ts`; updated `docs/spec.md` and `docs/spec.ja.md`.
  - No secrets, tokens, or PII added. No DB schema changes.
  - **Related commit**: Pending commit on PR #4 (`feat/disaster-scenarios-and-shared-gauge`)

### 2027-01-01 — Issue #5: Intro Screen, 8-Item Stock Input UX, Exact Deficit Logic & Copy Cleanup (`decision`)
- **What happened**: Implemented Issue #5 to improve onboarding, make home preparedness input realistic without revealing target hints upfront, unify shortage calculation around `current < target`, tie battery capacity & lighting choices into the 72h game, and replace awkward Japanese wording (`近隣バディ`, `買い出し`, `買い足し`) and orphan line wraps.
- **Decision / Resolution**:
  - **Intro screen & Header navigation (`src/app/page.tsx`, `src/components/Header.tsx`)**: Added `#view-intro` explaining why 72h is a practical starting benchmark (noting 3+ days may be needed in some disasters), JP/US major scenarios (Nankai Trough, Cascadia, etc.), 3-step flow, and concrete outcomes with zero duration claims; 3-step nav appears only after starting (or deep-linking `/?fix=` / `/?step=setup`), and clicking the logo returns to Intro.
  - **Step A / B / C stock selection (`src/app/page.tsx`, `src/components/Survive72Provider.tsx`, `src/lib/types.ts`)**: Separated Step A water guess (`1L/2L/3L`) from Step C water stock (`0L`–`36L`), added editable Step B household steppers (`adults 1–4`, `children 0–4`, `hasInfant` disabled when `children = 0`, `hasMeds`, `hasCar`), and rebuilt Step C as an 8-item symmetric `2×4` grid with zero target hints, meal-count emergency food, everyday-stock diapers (no wipes label), and independent battery capacity vs. lighting checkbox.
  - **Quantity-aware simulation & exact deficits (`src/lib/simulation.ts`, `src/app/play/page.tsx`, `src/app/plan/page.tsx`)**: Replaced ID-exclusion `computeShoppingGap` with strict `computeStockDeficits` (`current < target`) across all 8 items (including partial stock and battery-only vs. light-only cases). Wired `hasLight` into Night 1 & Last Night power drains, `batteryCap` into Day 2–3 charging/info drains, `waterLiters` / `toiletUses` remaining counters, and `hasCar` into Turn 4 choices, car-tips panel, and fridge card safety notices. Added Step A water guess reveal, exact deficits, and indoor-tent cassette-stove CO/ventilation safety warnings on both game outcomes and the printable fridge card (still 0 bytes sent to server).
  - **Supplemental checklist, natural Japanese copy & typography (`src/lib/i18n.ts`, `src/lib/timelineEvents.ts`, `src/components/Footer.tsx`, `src/components/BuddyDemoModal.tsx`, `src/app/share/[token]/page.tsx`)**: Added the 5-item supplemental checklist on `/plan`, removed all Japanese `バディ` / `近隣バディ` / `買い出し` / `買い足し` / `おしりふき` strings from UI copy, and added `text-balance` / `text-pretty` to eliminate orphan wraps. No DB schema changes (`migrations/` and `amplify.jsonc` untouched).
  - **Related commit**: Pending commit on branch `feat/issue-5-intro-stock-ux`

### 2027-01-02 — Structurally Zero-PII Auto-Sync & Email Verification Flow (`architecture`)
- **What happened**: Implemented structured Zero-PII automatic cloud persistence (`public.household_plans` additive migration + `src/lib/planSync.ts` + serial debounced sync in `Survive72Provider`) and Amplify Gen 3 built-in email verification and password reset (`requireEmailVerification: true`, native `<dialog closedby="any">` `AuthModal`, `/auth/verified`, `/auth/reset-password`).
- **Decision / Resolution**:
  - **Non-destructive migration**: Created `migrations/20270102044534_add_structured_zero_pii_plan_state.sql` adding `water_guess`, `household_profile`, `household_stock`, `scenario_id`, `area_snapshot`, `deficit_checked`, `supplemental_checked`, and CHECK-constrained `buddy_role_id` with constant defaults. Left `public.get_buddy_plan(p_token uuid)` unchanged so share links still expose strictly the original 10 public columns.
  - **Zero-PII by construction**: Removed free-text `#private-notes-input` and replaced `#buddy-role-input` with `#buddy-role-select` (5 fixed bilingual `BUDDY_ROLE_PRESETS`); writes always set `private_notes: ""`. Added strict `postalArea`/`queryKey` PII stripping, `http:`/`https:`-only URL filtering, numeric clamping, checklist key allowlists, and legacy empty-`jsonb` restore fallbacks. Browser-only fridge card memos stay strictly in local React state (0 bytes sent to server even while signed in).
  - **Race-free auto-sync**: Loaded latest cloud plan once per login (suppressing auto-save if initial load fails so existing data is never overwritten) and serialized mutations through an 800ms debounced `while`-loop queue inside `Survive72Provider`.
  - **Email verification & password reset**: Enabled `"requireEmailVerification": true` in `amplify.jsonc` (built-in \$0 email sender, English emails, 100/day cap; Mailpit locally). Upgraded `AuthModal` to native `<dialog closedby="any">` with Safari fallback, 4 modes (`signin`, `signup`, `verify_pending`, `forgot`), password toggle, 60s resend cooldown, `over_request_rate_limit` (`retryAfter`) messaging, and avoidance of immediate `signIn.email` after unverified signup so `callbackURL` stays pointed at `/auth/verified`.
  - **Verification evidence**: `npm run typecheck` (0 errors), `npm run lint` (0 errors/0 warnings), `npm run test` (10 files / 82 tests passed), `aws amplifygen3 local run` (2 migrations applied, Mailpit running, CORS preflight HTTP 200 OK), `aws amplifygen3 local db lint --level info --fail-on error` (exit 0; only intentional `public.api_rate_limits` warning/info), `npm run test:rls` (PASS 0–8 passed; test users deleted), `npm run test:e2e` (2/2 passed in 40.3s; updated Test 2 to use `#step-nav` SPA nav and wait for initial load + `PATCH`/`POST` completion; 0 test users remaining), `npm run build` + `npx @aws-amplifygen3/adapter-nextjs` (built `/auth/verified` and `/auth/reset-password`, `.amplify` generated), and `aws amplifygen3 local stop` completed cleanly.
  - No secrets, tokens, or PII recorded. Local verification only (no cloud deploy or `main` merge).
  - **Related commit**: Pending commit on branch `feat/zero-pii-cloud-sync-and-email-verification`

