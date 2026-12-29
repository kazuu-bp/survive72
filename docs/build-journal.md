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
