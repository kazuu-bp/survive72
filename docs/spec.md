# Survive72 — Functional & Technical Specification

## 1. Tech Stack & Architecture
- **Frontend & SSR Compute**: Next.js 16 (App Router, TypeScript, Tailwind CSS v4) hosted on **AWS Amplify Gen 3** (Basic plan, \$0/month).
- **Backend (Amplify Gen 3 Managed)**: PostgreSQL 17 + Better Auth + PostgREST Data API + Row Level Security (RLS), defined via `amplify.jsonc` and SQL files in `migrations/`.
- **AI & Grounded Web Search (Server-Side Only, No AgentCore Runtime Needed)**:
  - **Amazon Bedrock Converse Tool-Use Loop (Amazon Nova Lite)** inside `app/api/area-lookup/route.ts` — explicit `maxTokens: 1024`, capped at **max 3 iterations / up to 4 search queries**, letting the model refine search keywords (postal code → municipality, designated evacuation shelters, water stations, January low temp) **without AgentCore Runtime** (no ARM64 container, ECR, or microVM overhead). Optional **AgentCore Harness** migration is deferred to **MVP2+**.
  - **Amazon Bedrock AgentCore Web Search API (`InvokeWebSearch`, `web-search.v1`)** — first 5,000 queries/month FREE (\$0.00), Tokyo (`ap-northeast-1`) supported, zero data egress, returns ranked results with source URLs (displayed as mandatory citations per Acceptable Use; raw extracts are discarded after structuring).
  - **Local / Offline Fallback**: When running under `aws amplifygen3 local run` or CI without AWS credentials, `/api/area-lookup` serves deterministic sample area data so all tests run offline at \$0.
- **CI/CD (Pattern A)**:
  - **GitHub Actions CI** (`.github/workflows/ci.yml`): runs `npm ci`, TypeScript typecheck, ESLint, Vitest unit tests, and `next build` on every PR and push.
  - **Amplify Gen 3 Git Integration**: connected to `kazuu-bp/survive72` (`main` → `production`, non-`main` branches → `preview`).

---

## 2. Screens & Wireframes (3 Core Screens + 1 Shared Public View)

UI supports **English (default for global judges) and Japanese (1-click EN/JA toggle)** throughout, with responsive mobile-first layout, **minimal on-screen text** (no long paragraphs or duplicate descriptions—prefer icons, short labels, numeric badges, and 1-line cues, collapsing secondary details/citations by default), and status-linked color cues (neutral calm state when safe, amber warning, red danger).

### Screen 1: Setup & Loadout Builder (`/`)
```text
+-------------------------------------------------------------------+
| Survive72 [EN/JA]            [Guest Mode]   [Sign In / My Plan]   |
+-------------------------------------------------------------------+
| HERO: "Can your family survive 72 winter hours after a quake?"    |
| [ Quick Start: Try Guest Challenge (4yo & 1yo, Winter Quake) -> ] |
+-------------------------------------------------------------------+
| 1. AREA & LOCAL SHELTERS (Zero-PII: Postal Code or City ONLY)     |
|   [ 182-0026 / 98109 ]  [ Lookup Local Shelters ]                 |
|   ! No street numbers (auto-stripped before leaving browser)      |
|   -> Chofu Daiichi Elem. School (~12 min walk) [source link]      |
|   -> Winter night low: ~1°C | Heat-loss risk: HIGH                |
+-------------------------------------------------------------------+
| 2. HOUSEHOLD PROFILE (Fixed in MVP — Customizable in MVP2+)       |
|   [Detached House] [Winter 1°C] [2 Adults] [4yo] [1yo] [Car: Yes] |
+-------------------------------------------------------------------+
| 3. SUPPLY & STRATEGY DECK (Toggle what you ACTUALLY have at home) |
|   [x] Drinking Water 12L   [ ] Portable Toilets (40x)             |
|   [x] Diapers 10pcs        [ ] Cassette Stove + 6 Gas Canisters   |
|   [x] 10,000mAh PowerBank  [ ] Thermal Blankets + 1-Room Tent     |
|   [ ] Toddler Snacks/Books [ ] Neighbor Buddy Agreement           |
|   [ Start 72-Hour Survival Challenge -> ]                         |
+-------------------------------------------------------------------+
```

### Screen 2: 72-Hour Playable Survival Rehearsal (`/play`)
```text
+-------------------------------------------------------------------+
| HOUR 24 / 72 (Turn 2 of 6 — Night 1, 2°C)   [Reset] [Edit Deck]   |
+-------------------------------------------------------------------+
| SURVIVAL GAUGES (4 physical pillars: Neutral / Amber / Red)         |
|  Warmth      [######....] 58  (72 -> 58, -14)                     |
|  Water/Food  [#######...] 72  Sanitation [##........] 18!         |
|  Power       [######....] 62                                      |
+-------------------------------------------------------------------+
| EVENT CARD: "Water pipes shut off; 1yo needs diaper change & 4yo  |
| needs the toilet in the dark."                                    |
|                                                                   |
| Choose your family's response:                                    |
|  (A) Use portable toilets + odor-seal bags                        |
|      Tip: Seal odor bags tightly and store waste outdoors.        |
|  (B) Improvise with trash bags & newspaper  (Sanitation -52)      |
|  (C) Evacuate to shelter for portable toilets (Sanitation -20,    |
|                                                Warmth -25)        |
+-------------------------------------------------------------------+
| OUTCOME / FAILURE DIAGNOSIS (when any gauge hits 0 or Hour 72)    |
|  [!] FAILED AT HOUR 36: Sanitation depleted!                      |
|  Root cause: Detached home water shutoff -> 18 toilet uses/day    |
|  + 7 diapers/day exceeded your starter deck.                      |
|  [ Fix Missing Items & Retry -> ]  (highlights exact cards!)      |
|  OR upon 72h SURVIVED (RANK S):                                   |
|  [ Turn Winning Deck into Real Plan & Printable Card -> ]         |
+-------------------------------------------------------------------+
```

### Screen 3: Real Plan, RLS Buddy Share & Zero-Server Printable Card (`/plan` + `/share/[token]`)
```text
+-------------------------------------------------------------------+
| YOUR 72-HOUR WINNING PLAN (RANK S) [Auto-saved]  [Save / Sign In] |
+-------------------------------------------------------------------+
| 1. REAL-WORLD SHOPPING GAP (Starter -> Winning Loadout diff)      |
|   + Portable Toilets (40 pack)   + Extra Diapers (25+) + Bags     |
|   + Cassette Stove & 6 Canisters + Foil Blankets / Sleeping Bags  |
+-------------------------------------------------------------------+
| 2. NEIGHBOR BUDDY SHARE LINK (Postgres RLS Protected)             |
|   Fixed preset role selector (5 presets; no free-text notes).     |
|   Shared publicly via token ONLY: Area, Meeting Shelter,          |
|   Water Station, Buddy Role, Checklist.                           |
|   NEVER exposed: Stock quantities, checklists state, email.       |
|   [ Preview Shared View (Demo) ] (native <dialog>, no sign-in!)   |
|   [ Generate / Copy Share Link ]  [ Revoke Link ]                 |
+-------------------------------------------------------------------+
| 3. ZERO-SERVER PRINTABLE REFRIGERATOR CARD (Browser-Only!)        |
|   Badge: [ 0 bytes sent to server — merged locally in browser ]   |
|   Optional local-only fields: Family reunion spot / Street memo / Phone / Allergies |
|   [ Print / Save PDF Refrigerator Card ]                          |
+-------------------------------------------------------------------+
```

---

## 3. Deterministic 72-Hour Simulation Engine (`src/lib/simulation.ts`)
- **6 Turns × 12 Hours = 72 Hours**:
  - Turn 1 (0–12h): Immediate Quake & First Dusk — power & water cut, aftershocks, dinner/feeding.
  - Turn 2 (12–24h): First Freezing Night (Detached House 1–3°C) — cold floor/walls, 1yo waking/crying.
  - Turn 3 (24–36h): Sanitation & Diaper Crunch — flush toilets unusable, odor/hygiene crisis.
  - Turn 4 (36–48h): Water Truck & Local Shelter Run — walking with 4yo + 1yo vs Neighbor Buddy help.
  - Turn 5 (48–60h): Second Freezing Night & Power/Car Dilemma — battery drain, car charging vs CO/fuel/DVT warnings.
  - Turn 6 (60–72h): Relief Window & Family Stretch — checking aid updates with Neighbor Buddy & reassuring kids until lifelines/aid stabilize.
- **Deterministic Rules (100% pure TypeScript, unit-tested)**:
  - Each of the 4 physical gauges (`warmth`, `water`, `sanitation`, `power`) starts at `100` (0–100 scale) and changes deterministically based on:
    1. Household baseline drain per 12h (e.g., detached house winter night drains Warmth `-28` without insulation vs `-10` with 1-room tent/foil blankets + gas heater; 2 adults + 4yo + 1yo drain Sanitation `-30` per turn without portable toilets/extra diapers vs `-10` with stocked kit).
    2. Player's selected tactical choice on the Turn Event card.
    3. Local area modifiers (winter low temperature & shelter walking minutes fetched via AgentCore Web Search).
  - **Game Over**: Any gauge reaches `<= 0` → immediately records exact failure hour, failed gauge, and root-cause explanation + exact recommended deck cards to fix it.
  - **Victory (Hour 72 reached)**: Ranks `S` (min gauge ≥ 50), `A` (min gauge ≥ 25), `B` (all > 0).
  - **Guaranteed Demo Arc**:
    - Default **Starter Deck** (realistic typical home: 12L water, 10 diapers, small powerbank, flashlight) reliably fails around **Hour 24–36** (Sanitation or Warmth).
    - Adding the recommended missing cards + Neighbor Buddy reliably clears **72h at RANK S**!
- **Official Government Disaster Scenarios (`src/lib/disasterScenarios.ts` & `src/lib/timelineEvents.ts`)**:
  - Auto-inferred from area/postal code and strictly filtered by country (JP addresses can select **Nankai Trough 2025** only; US addresses can select only the 3 US scenarios): **Nankai Trough 2025** (Cabinet Office Mar 31, 2025 max-class estimate with regional tsunami height/arrival bands), **Cascadia Subduction Zone M8.7–9.2** (FEMA Region X / USGS, "2 Weeks Ready"), **San Andreas Fault M7.8** (USGS ShakeOut), and **New Madrid Seismic Zone M7.7** (FEMA / MAE Center 8-State).
  - 7 quick-select presets: Chofu (`182-0026`), Osaka (`530-0001`), Shizuoka (`420-0853`), Sapporo (`060-0001`), Seattle (`98109`), Los Angeles (`90012`), and Memphis (`38103`).
  - Each scenario drives its own location-aware (Home vs. Shelter) 37-beat 1–2h timeline, deterministic gauge hazard modifiers, collapsible official figures & government citations, failure context notes, and post-72h supply scaling guidance on Victory / `/plan` / printable card.

---

## 4. Database Schema, Auth Verification & Row Level Security (3 Tables in `public` for MVP)

All migrations live in `migrations/`, explicitly enable RLS, grant only required roles, wrap `auth.uid()` as `(select auth.uid())`, and pass `aws amplifygen3 local db lint --level info --fail-on error`.

| Table | Purpose | Roles & RLS Policy |
| :--- | :--- | :--- |
| `public.household_plans` | Signed-in user's auto-synced, structurally Zero-PII household plan (`area_label`, `postal_area`, `meeting_shelter`, `shelter_source_url`, `water_guess`, `household_profile`, `household_stock`, `scenario_id`, `area_snapshot`, `deficit_checked`, `supplemental_checked`, CHECK-constrained `buddy_role_id`, `share_token uuid unique`, `buddy_role`, `is_share_enabled`). Free-text `private_notes` UI is removed and always written as `""`. | `authenticated` ONLY (`owner_id = (select auth.uid())` for SELECT/INSERT/UPDATE/DELETE). `anon` has **NO** grant on this table. |
| `public.simulation_runs` | History of rehearsal runs (starter failure vs upgraded 72h pass) for signed-in users (`owner_id`) and guest sessions (`is_guest = true`, auto-expiring `expires_at`) | `authenticated`: own rows only (`owner_id = (select auth.uid())`). `anon`: INSERT guest rows (`is_guest = true and owner_id is null`) & SELECT only by `guest_session_id` (or recent demo summary). |
| `public.api_rate_limits` | Server-side rate limit counters for `/api/area-lookup` (keyed by hashed client IP + date) | **No grants to `anon` or `authenticated`**. Accessed server-side only (prevents Bedrock/AgentCore billing abuse). |

> **MVP2+ Table (`public.area_shelter_cache`)**: Shared per-postal-code shelter DB persistence is deferred to **MVP2+** to keep MVP lean and strictly compliant with Web Search Acceptable Use (when added in MVP2+, store only minimal structured metadata + mandatory official citation URLs, discarding raw search extracts).

### Structurally Zero-PII Cloud Auto-Sync & Re-Login Restore (`src/lib/planSync.ts`)
- Free-text personal notes (`#private-notes-input`) are eliminated; neighbor roles are constrained to 5 fixed bilingual presets (`BUDDY_ROLE_PRESETS` + DB `CHECK` constraint).
- Client sanitization strips PII from `postalArea`/`queryKey`, accepts only `http:`/`https:` citation URLs, clamps numeric ranges, and allowlists checklist keys before writing.
- On sign-in, `Survive72Provider` loads the user's latest plan once (auto-restoring existing structured data; suppressing auto-save if load fails so cloud data is never overwritten) and serializes updates with an 800ms debounce.
- On `/plan`, the Save button (`#save-plan-btn`) is disabled whenever a signed-in user has no unsaved changes relative to the last synced fingerprint (re-enabling immediately on edits or sync errors for retry), and the status badge displays `Unsaved` / `Auto-saved`.
- Printable refrigerator card memos (reunion spot, home memo, phone, allergies) remain strictly in browser React state (**0 bytes sent to server** even when signed in).

### Email Verification, Password Reset & Account Deletion (`amplify.jsonc` + `/auth/*` + `/api/account/delete`)
- `amplify.jsonc` sets `"requireEmailVerification": true` using Amplify Gen 3's built-in email sender (\$0, English auth emails, 100 emails/day limit; captured by Mailpit locally).
- `AuthModal` uses native `<dialog closedby="any">` (with Safari light-dismiss fallback) and supports `signin`, `signup`, `verify_pending` (60s resend cooldown; avoids calling `signIn.email` immediately after unverified signup so `callbackURL` is preserved), and `forgot` password reset modes, plus `over_request_rate_limit` (`retryAfter`) messaging.
- Dedicated App Router pages handle confirmation (`/auth/verified`) and token-based reset (`/auth/reset-password`, `<Suspense>`-wrapped).
- `AccountModal` (opened from the header account button) lets signed-in users permanently delete their account via `POST /api/account/delete`: enforces same-origin CSRF checks, verifies the caller via server-side `createServerAuth`, re-authenticates the current password against `/auth/sign-in/email`, deletes the user with server-only `createServerAdmin().deleteUser` (`ON DELETE CASCADE` removes `household_plans`, `simulation_runs`, and active share links), clears session cookies, and resets client state.

### Privacy-Safe Buddy Share RPC (`public.get_buddy_plan`)
- Instead of opening `public.household_plans` to `anon`, we keep the minimal `SECURITY DEFINER` function `public.get_buddy_plan(p_token uuid)` with `set search_path = ''` unchanged so it returns **ONLY** the original 10 public columns (`area_label`, `meeting_shelter`, `shelter_source_url`, `shelter_source_title`, `water_station`, `winter_low_c`, `walk_minutes`, `buddy_role`, `shared_checklist`, `updated_at`) where `share_token = p_token and is_share_enabled = true`.
- `private_notes`, `owner_id`, `id`, `share_token`, and all 8 new structured sync columns (`water_guess`, `household_profile`, `household_stock`, `scenario_id`, `area_snapshot`, `deficit_checked`, `supplemental_checked`, `buddy_role_id`) remain mathematically unreachable via share links.

---

## 5. Zero-PII Guard & `/api/area-lookup` Flow
1. **Client-side Guard (`src/lib/piiGuard.ts`)**: Detects street numbers / building numbers / apartment unit patterns (JP & US formats like `1-2-3`, `3丁目5番`, `123 Main St`, `Apt 4B`), blocks or strips to coarse postal code / municipality, and displays a concise privacy cue.
2. **Server-side Guard (`app/api/area-lookup/route.ts`)**: Re-validates & strips PII before any logging or external call (defense in depth).
3. **Rate Limit**: Enforces daily caps in `api_rate_limits` (unauthenticated guest total 30/day via `guest:all`, per hashed guest IP 10/day via `guest:ip:<hash>`, authenticated user 30/day via hashed `user:<hash>`, overall 100/day via `global:all`). Session state is verified server-side via `createServerAuth`.
4. **In-App Bedrock Tool-Use Loop + AgentCore Web Search**:
   - Runs a lightweight **Amazon Bedrock Converse API** tool-use loop (`amazon.nova-lite` inference profile, explicit `maxTokens: 1024`, capped at **max 3 iterations / up to 4 queries**) inside the Next.js server route—**no AgentCore Runtime needed**.
   - Exposes `bedrock-agentcore` **`InvokeWebSearch`** (`web-search.v1`, 5,000 free queries/month) as a tool so Nova Lite can refine keywords across postal code → municipality, designated evacuation shelters, emergency water stations, and January low temperatures.
   - Discards raw search text extracts after extraction and returns minimal structured JSON (`area_label`, shelters, water stations, winter low temp) plus **mandatory clickable official citation URLs** (kept in browser session state in MVP; shared DB caching deferred to MVP2+).
5. **Graceful Offline/Local Fallback & Preset Selection**: If AWS credentials are absent (local Docker emulator or CI) or the rate limit is hit, curated built-in presets return deterministic shelter data (`sourceMode: "preset" | "agentcore"`). When concrete shelters cannot be confirmed for a non-preset query, `/api/area-lookup` returns `needsPresetSelection: true` without guessed facilities so the UI prompts picking a preset instead of displaying generic estimates, and rate-limited responses render explicit quota/sign-in/reset guidance (`guest`, `user`, or `global`).

---

## 6. Scope Breakdown: MVP vs. MVP2+
- **MVP (Hackathon Submission)**:
  - Fixed household profile (Detached House, Mid-Winter, 2 Adults, 4yo & 1yo, Family Car: Yes).
  - Concise, low-text UI (icons, short labels, numeric badges, 1-line cues; secondary details collapsed by default).
  - On-demand area lookup via in-app Bedrock Converse tool-use loop (max 3 iterations / 4 queries) + AgentCore `InvokeWebSearch` (no AgentCore Runtime, no shared area cache table yet; browser session state + offline presets).
  - 3 Postgres tables with strict RLS + `public.get_buddy_plan` RPC, 6-turn deterministic survival simulation, Zero-Server printable refrigerator card, and bilingual EN/JA toggle.
- **MVP2+ (Post-Hackathon Roadmap)**:
  - Editable household composition (children's ages, housing type, season, pets, caregivers).
  - Persistent per-postal-code shelter DB cache (`public.area_shelter_cache`, Acceptable Use compliant) to avoid repeat searches.
  - Optional migration to **AgentCore Harness** for richer multi-step preparedness reasoning if needed.
