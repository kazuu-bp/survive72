# AGENTS.md — Survive72 Developer & AI Agent Guide

Instructions for AI coding agents and contributors working in **Survive72** (AWS Amplify Gen 3, Next.js 16, PostgreSQL 17 + RLS, Amazon Bedrock Converse tool use, and AgentCore Web Search `InvokeWebSearch`).

## 1. First Step — Environment Setup

Before running builds, migrations, or local stacks, verify prerequisites (`node -v` >= 24, `aws --version` >= 2.44 with `amplifygen3`, and `aws-amplify` v3 skill). If any prerequisite or `node_modules/` is missing, run:

```bash
chmod +x scripts/setup-dev-env.sh
./scripts/setup-dev-env.sh
```

Options:
- `./scripts/setup-dev-env.sh --skip-npm` — verify/install tools only (skip `npm ci`).
- `./scripts/setup-dev-env.sh --force-npm` — reinstall dependencies cleanly via `npm ci`.

The script is idempotent, requires no AWS credentials or `sudo`, and makes zero cloud mutations. If Docker is not running, warn the user before attempting `aws amplifygen3 local run` or `local db lint`.

## 2. Vendored Skills (Read Before Acting)

Always consult the repository's vendored skills:
- [`.agents/skills/aws-amplify/SKILL.md`](./.agents/skills/aws-amplify/SKILL.md) (**v3**) — Official Amplify Gen 3 guidance (`amplify.jsonc`, `migrations/`, RLS policies, `local run`, `local db lint`, Next.js adapter).
- [`.agents/skills/build-journal/SKILL.md`](./.agents/skills/build-journal/SKILL.md) — Append dated `[evidence]`, `[decision]`, `[problem]`, `[aha]`, `[architecture]`, `[cost]`, and `[tip]` entries to `docs/build-journal.md`. Never record secrets or PII.

## 3. Source-of-Truth Specifications

- Functional & technical spec: [`docs/spec.md`](./docs/spec.md) (JP: [`docs/spec.ja.md`](./docs/spec.ja.md))
- Non-functional requirements: [`docs/non-functional.md`](./docs/non-functional.md) (JP: [`docs/non-functional.ja.md`](./docs/non-functional.ja.md))
- Concept & user stories: [`docs/idea.md`](./docs/idea.md) (JP: [`docs/idea.ja.md`](./docs/idea.ja.md))

## 4. Non-Negotiable Rules

1. **Amplify Gen 3 (`amplify.jsonc` & `migrations/`)**:
   - Keep `amplify.jsonc` strictly valid JSONC with **no trailing commas**.
   - Schema changes must be **new** files generated with `aws amplifygen3 local migration create --description "..."`. Never edit an applied migration (`checksum_mismatch`).
   - Owner columns are `text` (`default auth.uid()`), never `uuid`. RLS policies wrap `(select auth.uid())`.
   - Never commit `.secrets/`, `amplify.local.json`, `.amplify/`, or `.env*.local`.
2. **Security & RLS**:
   - Enable RLS on 100% of `public` tables with explicit grants. Never disable RLS or add `USING (true)` on private data.
   - `public.household_plans` has **no `anon` grant**; public buddy sharing goes strictly through `public.get_buddy_plan(p_token uuid)` (`SECURITY DEFINER`, `set search_path = ''`, minimal non-PII columns).
   - `public.api_rate_limits` has **no `anon` or `authenticated` grants** (server-side `service_role` only).
   - Browser code uses only `AMPLIFY_BACKEND_PUBLISHABLE_KEY`; `service_role` (`src/lib/backendAdmin.ts`) stays server-side only.
3. **Zero-PII Privacy**:
   - Never accept, log, or persist street-level addresses, phone numbers, or child medical memos on AWS.
   - Client + server sanitize area inputs via `src/lib/piiGuard.ts`.
   - Printable refrigerator card memos stay strictly in browser memory (0 bytes sent to server).
4. **Cost Guardrails & Approvals**:
   - Keep Amplify on **Basic (\$0/month)** during judging; cap Bedrock tool-use (`maxTokens: 1024`, max 3 iterations / 4 `InvokeWebSearch` queries).
   - **Require explicit user approval** before `aws amplifygen3 deploy -e production`, pushing/merging to `main`, creating IAM roles or billable AWS resources, or deleting apps/data.
   - Do not expose secrets or tokens in code, logs, PRs, or `docs/build-journal.md`.

## 5. Verification Commands

```bash
# Static checks & unit tests (simulation physics + Zero-PII guard)
npm run typecheck
npm run lint
npm run test

# Local Amplify Gen 3 backend (requires Docker) + RLS lint
aws amplifygen3 local run
aws amplifygen3 local db lint --level info --fail-on error

# Automated 2-user + anon + service_role RLS check (delete printed test users afterwards)
AMPLIFY_BACKEND_URL="$(jq -r '.local.endpoint' amplify.local.json)" \
  AMPLIFY_BACKEND_PUBLISHABLE_KEY="hpk_v1.local" \
  CHECK_LOGIN_PASSWORD="$(openssl rand -base64 18)" \
  npm run test:rls

# End-to-end Playwright suite (guest failure -> fix -> Rank S -> 0-byte print card + RLS buddy share)
BASE_URL="http://localhost:3000" npm run test:e2e

# Production Next.js + Amplify Gen 3 adapter build check
npm run build
npx @aws-amplifygen3/adapter-nextjs
```

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
