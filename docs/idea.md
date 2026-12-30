# Survive72 — Concept & Idea Specification

> Japanese version: [docs/idea.ja.md](./idea.ja.md)

## 1. App Name & One-Sentence Description
- **App Name**: **Survive72**
- **One-Sentence Description**:
  A playable 72-hour winter earthquake survival rehearsal game for families with a 4-year-old and a 1-year-old living in a detached house—powered by AWS Amplify Gen 3, Amazon Bedrock Converse tool use, and AgentCore Web Search to look up real local shelters from a coarse postal/district area (Zero-PII), and converting your winning loadout into an RLS-protected buddy plan and refrigerator-ready offline emergency card.

## 2. Category Tag
- **Category**: Social good — Climate & Disaster Resilience for Underserved Households
- **Tag**: `#social-good`

## 3. Target Scene & Primary Persona
- **Target Scene**:
  On a weekend afternoon in the living room, a parent and their 4-year-old open Survive72 on a phone or tablet and play through: "If a major earthquake struck tonight in mid-winter and cut power and water, could our family make it through 72 hours inside this house?"
- **Primary Persona (Fixed in MVP; Customizable in MVP2+)**:
  **Working parents raising a 4-year-old and a 1-year-old** in a detached house, facing power, water, and gas outages after a major mid-winter earthquake.
  - Because parents of infants and toddlers face steep barriers at group shelters (privacy, hygiene, nighttime crying, nursing/diaper changes), **shelter-in-place** becomes their realistic default whenever the home remains structurally safe—making them an underserved household segment in generic preparedness guidance.
  - **Realistic constraints of a detached house**:
    - Weaker thermal insulation than multi-unit apartments: without heating, indoor temperatures can plunge to **0–4°C overnight**, requiring single-room thermal concentration (indoor tent, sleeping bags, foil blankets).
    - **A family car (with remaining fuel)** can serve as emergency power or temporary warmth, introducing real trade-offs around fuel depletion, carbon monoxide risk (especially in snow), and economy-class syndrome.
    - Walking to emergency water stations or designated shelters means carrying a 1-year-old while guiding a 4-year-old past dark residential streets and concrete block walls.
  - **Scope Note**: The MVP keeps this focused persona fixed (Detached House, Mid-Winter, 2 Adults, 4yo & 1yo, Family Car: Yes). Editing household composition (ages, housing type, season, pets, or caregivers) is planned for **MVP2+**.

## 4. Current Reality & Quantitative Backing (External Data)
- **Current Gaps**:
  - Conventional disaster checklists feel dry and abstract, so families—especially those with young children—rarely rehearse them together.
  - Generic checklists overlook **rapid winter cooling in detached homes, infant diaper/formula/warming needs, 4-year-old fear of darkness and aftershocks, rapid depletion of portable toilets without flush water, and real neighborhood shelters and water stations**.
- **External Survey Evidence**:
  1. **84% have never created or tested a household disaster plan** — *United Way Worldwide & Verizon, 2026 National Disaster Preparedness Consumer Survey* (n=3,700). While **60%** (**65%** among millennial parents) worry about a natural disaster within 12 months, only **15%** feel very prepared, and **68%** of past disaster survivors wish they had prepared differently.
  2. **73% expect to rely on neighbors/family vs. 12% who have actually planned ahead** — In the same survey, **73%** believe they can count on family or neighbors in an emergency, whereas *FEMA's National Household Survey* finds only **12%** have completed an emergency plan with neighbors.
  3. **Shelter-in-place awareness gap for families with infants and toddlers** — Top concerns about group shelters are privacy (**47.1%**), hygiene (**42.7%** overall / **48.7%** women), and disturbing others (**38.4%** overall / **42.9%** women), yet only about 30% recognize the term "shelter-in-place" (2025 Japan disaster preparedness survey). Winter earthquakes (e.g., the Noto Peninsula earthquake) have repeatedly exposed shortages of infant supplies (diapers, formula, wipes), portable toilets, and heating among households sheltering at home (Cabinet Office of Japan / CDC infant emergency guidance).

## 5. Privacy-by-Design: Zero-PII Local Lookup (Bedrock Tool-Use + AgentCore Web Search)
- **Privacy Problem**: A home street address is highly sensitive PII and must never be persisted or sent to LLMs or CloudWatch Logs in a public hackathon app.
- **3-Layer Zero-PII Architecture**:
  1. **Coarse Area Input Only**: Accepts only a postal code (preferred) or municipality/district level (e.g., `182-0026`, `Chofu, Tokyo`, `98109`). Client-side detection flags and strips street-number/unit patterns before requests leave the browser, and server-side validation enforces defense in depth.
  2. **In-App Bedrock Tool-Use Loop + AgentCore Web Search (`InvokeWebSearch`)**:
     - A Next.js API route runs a lightweight **Amazon Bedrock Converse tool-use loop** (Amazon Nova Lite, explicit `maxTokens: 1024`, capped at **max 3 iterations / up to 4 search queries**) that calls **AgentCore Web Search API (`InvokeWebSearch`, `web-search.v1`, first 5,000 queries/month free)**—refining queries across postal code → municipality, designated shelters, water stations, and January low temperatures **without needing AgentCore Runtime** (no ARM64 container, ECR, or microVM overhead).
     - **MVP vs. MVP2+**: In MVP, lookup results stay in browser session state (no shared per-postal-code DB cache table; server-side rate limiting + built-in offline presets keep costs near \$0). Shared per-postal-code DB persistence (`area_shelter_cache`) is deferred to **MVP2+**.
     - **Acceptable Use Compliance**: Raw search text extracts are discarded after structuring, and **mandatory official source titles and clickable URLs** are always retained and displayed to the user.
  3. **Zero-Server Printable Card**: When generating the refrigerator-ready printable card, optional personal memos (contact phone numbers, street reminder, allergy notes) are merged exclusively in browser memory and never transmitted to AWS (0 bytes sent to server).

## 6. Value Proposition Story & AISAS
- **Value Proposition**:
  Parents of a 4-year-old and a 1-year-old in a detached house previously put off boring checklists without knowing which supplies break first during a mid-winter quake or which local shelters and water stations apply to their area. With **Survive72**, entering just a postal code fetches real local disaster facilities via Bedrock tool-use and AgentCore Web Search and loads them into a playable 72-hour survival deck. Families discover blind spots firsthand—like **running out of portable toilets and diaper bags at Hour 24** or **freezing temperatures hitting the 1-year-old at Hour 36**—then convert their winning loadout into a **shopping gap list, an RLS-protected neighbor buddy share link, and a browser-only printable offline card**.
- **AISAS**:
  - **Attention**: Winter quake news or cold-snap alerts trigger the thought: "If power went out tonight, could we keep our 4yo and 1yo safe in this house for 72 hours?"
  - **Interest / Search**: Searching for "detached house shelter-in-place 72 hours" or "earthquake rehearsal game with kids."
  - **Action**: Launch Guest Mode immediately (no login), look up local shelters by postal code, experience an initial starter-deck failure, fix the weak links, reach 72-hour survival (`RANK S`), and optionally sign in to save the plan.
  - **Share**: Send the **RLS-protected buddy share link** (exposing only area, meeting shelter, and cooperative role—never private family notes) to a neighbor or grandparent, and print the 1-page refrigerator card.

## 7. Core Game Loop & Deterministic Simulation Axes
- **5 Survival Gauges (6 Turns × 12 Hours = 72 Hours)**:
  1. **Warmth (Indoor Temp & Body Heat)**: Rapid overnight cooling (0–3°C) in a detached house. Mitigated by 1-room tenting, sleeping bags, foil blankets, cassette gas heater, and hot-water bottles.
  2. **Water & Feeding (Drinks, Formula & Meals)**: Hydration, formula prep, and toddler meals for 2 adults + 4yo + 1yo. Cassette stove & gas canisters preserve hot water and warm food.
  3. **Sanitation (Toilets, Diapers & Hygiene)**: Portable toilets (adults + 4yo), diapers, wipes, and odor-seal bags when flush toilets fail.
  4. **Power & Info (Lighting, Charging & Comms)**: Smartphone battery, LED lanterns, and radio (Wh). Detached houses may use car charging with explicit fuel and CO ventilation trade-offs.
  5. **Kids Calm (Emotional Safety & Rest)**: 4-year-old darkness/aftershock anxiety and 1-year-old nighttime crying. Restored with warm meals, soft lighting, picture books, and snacks.

## 8. User Stories (Directly Mapped to the <3-Min Demo Video)
1. **Act 1 — Zero-PII Local Lookup & Guest First Failure**:
   As a first-time parent of a 4yo and 1yo, I want to enter only my postal code (no street address, no sign-in) so Survive72 fetches real local shelters and winter temperatures, and play the realistic starter deck until it **fails around Hour 24–36** from portable toilet depletion or winter cold—revealing blind spots a static checklist hides.
2. **Act 2 — Loadout Upgrade & 72-Hour Survival**:
   As a player, I want to read the failure diagnosis, add the missing supply cards (portable toilets, extra diapers/bags, cassette stove + canisters, thermal blankets/tent, toddler snacks/books, and neighbor buddy agreement), retry, and reach **72-hour survival (`RANK S`)** so my family knows exactly which additions matter most.
3. **Act 3 — Real Plan, RLS Buddy Share & Zero-Server Printable Card**:
   As a signed-in household owner, I want to save my winning plan to Postgres, share an **RLS-protected neighbor buddy link** that hides all private notes, and print a **browser-local refrigerator card** (0 bytes of personal memos sent to the server).

## 9. Out of Scope (MVP)
- Persisting street addresses, full names, phone numbers, or child medical notes on AWS
- Editing household composition (ages, housing type, season, pets, caregivers) — deferred to **MVP2+**
- Persisting shared per-postal-code shelter lookup results in Postgres (`area_shelter_cache`) — deferred to **MVP2+**
- AgentCore Runtime containers or managed Harness loops — deferred as optional **MVP2+** enhancements (in-app Bedrock tool-use handles MVP multi-query refinement)
- Bulk scraping or pre-populating postal codes (strictly on-demand per user query per Acceptable Use)
- Live earthquake early warnings, push notifications, nationwide hazard-map GIS meshes, real-time neighbor chat, or 3D maps/social feeds
