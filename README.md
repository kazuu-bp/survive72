# Survive72

**A playable 72-hour winter earthquake survival rehearsal game** for families with a 4-year-old and a 1-year-old living in a detached house — built on **AWS Amplify Gen 3** (`#AWSAmplifyCompetition`, `#social-good`).

> Enter a coarse postal code or city (Zero-PII), experience how a typical starter kit fails around Hour 24–36, fix the blind spots, clear 72 hours at **RANK S**, and turn your winning deck into an **RLS-protected neighbor buddy link** plus a **browser-only printable refrigerator card** (0 bytes sent to the server).

## Architecture

- **Frontend & SSR**: Next.js 16 (App Router, TypeScript, Tailwind CSS v4) configured for **AWS Amplify Gen 3** (`amplify.jsonc`, `@aws-amplifygen3/adapter-nextjs`).
- **Managed Backend (Amplify Gen 3)**: PostgreSQL 17 + Better Auth + PostgREST Data API + strict Row Level Security (`migrations/`):
  - `public.household_plans` — owner-only (`authenticated`), **zero `anon` grant**.
  - `public.simulation_runs` — owner rows + expiring guest session rows (`is_guest = true`).
  - `public.api_rate_limits` — server-side daily quota counter (**zero client grants**).
  - `public.get_buddy_plan(p_token uuid)` — minimal `SECURITY DEFINER` RPC (`set search_path = ''`) returning only public shelter, water station, buddy role, and checklist columns when sharing is enabled.
- **Grounded Area Lookup (`/api/area-lookup`)**:
  - In-app **Amazon Bedrock Converse API** tool-use loop (Amazon Nova Lite, `maxTokens: 1024`, capped at max 3 iterations / 4 queries) — no AgentCore Runtime needed.
  - **Amazon Bedrock AgentCore Web Search API** (`InvokeWebSearch`, `web-search.v1`, free tier: 5,000 queries/month). Raw extracts are discarded after structuring; official citation links are preserved.
  - **Deterministic Offline Fallback**: works at \$0 without AWS credentials using built-in presets (Chofu, Osaka, Seattle, Sapporo).
- **3-Layer Zero-PII Privacy**:
  1. Client + server street/unit/phone/email stripping (`src/lib/piiGuard.ts`).
  2. Coarse postal/municipality-only queries with hashed-IP daily rate limiting (`src/lib/rateLimiter.ts`).
  3. Zero-Server printable refrigerator card synthesized strictly in browser memory (`window.print()`).

## Quick Setup (Tools & Dependencies)

Prerequisites: **Node.js 24+**, **AWS CLI v2.44+**, **`aws-amplify` v3 skill**, and **Docker** (for local Postgres/Auth emulator).

```bash
./scripts/setup-dev-env.sh
```

The setup script is idempotent, requires no AWS credentials or `sudo`, and verifies/installs Node 24, AWS CLI v2.44+, the `aws-amplify` v3 skill (vendored at `.agents/skills/aws-amplify/`), and npm dependencies.

## Local Development & Verification

```bash
# Typecheck, ESLint, and Vitest unit tests (simulation balance + PII guard)
npm run typecheck
npm run lint
npm run test

# Start Amplify Gen 3 local Docker backend + Next.js dev server
aws amplifygen3 local run

# Lint PostgreSQL schema & RLS policies
aws amplifygen3 local db lint --level info --fail-on error

# Run automated 2-user + anon + service_role RLS verification
AMPLIFY_BACKEND_URL="$(jq -r '.local.endpoint' amplify.local.json)" \
  AMPLIFY_BACKEND_PUBLISHABLE_KEY="hpk_v1.local" \
  CHECK_LOGIN_PASSWORD="$(openssl rand -base64 18)" \
  npm run test:rls

# Run Playwright E2E suite (guest flow + 0-byte card + RLS buddy share/revoke)
BASE_URL="http://localhost:3000" npm run test:e2e

# Production Next.js & Amplify Gen 3 adapter build check
npm run build
npx @aws-amplifygen3/adapter-nextjs
```

## Documentation & Agent Governance

- [`AGENTS.md`](./AGENTS.md) — onboarding & safety/approval rules for AI agents.
- [`docs/spec.md`](./docs/spec.md) / [`docs/spec.ja.md`](./docs/spec.ja.md) — functional & technical specification.
- [`docs/non-functional.md`](./docs/non-functional.md) / [`docs/non-functional.ja.md`](./docs/non-functional.ja.md) — security, privacy, cost, and availability requirements.
- [`docs/build-journal.md`](./docs/build-journal.md) — chronological development evidence log.

## License

[MIT](./LICENSE)
